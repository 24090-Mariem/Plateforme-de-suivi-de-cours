#!/usr/bin/env node
/**
 * Migration de la base PIS3 vers InnoDB, avec clés étrangères et contraintes d'unicité.
 *
 *   npm run migrate-db                # vérifie, puis migre si les données sont propres
 *   npm run migrate-db -- --verifier  # vérifie seulement, ne modifie rien
 *   npm run migrate-db -- --nettoyer  # corrige automatiquement les données, puis migre
 *
 * FAITES UNE SAUVEGARDE AVANT :  mysqldump -u root -p school_db > sauvegarde.sql
 *
 * Le script peut être relancé : chaque étape vérifie d'abord si elle est déjà faite.
 *
 * Il modifie la structure des tables (ALTER) : si l'application utilise un compte
 * limité (DB_USER), donnez un compte administrateur avec MIGRATION_DB_USER / MIGRATION_DB_PASSWORD.
 */
const mysql = require('mysql2/promise');
const { connectionOptions } = require('../config/dbOptions');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const args = process.argv.slice(2);
const CHECK_ONLY = args.includes('--verifier');
const CLEAN = args.includes('--nettoyer');
const DB_NAME = process.env.DB_NAME || 'school_db';
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];

let db;
const q = async (sql, params) => (await db.query(sql, params))[0];
const count = async (sql) => Number((await q(sql))[0].n);

// ── Introspection ────────────────────────────────────────────────────────
const engineOf = async (table) => (await q(
    'SELECT ENGINE e FROM information_schema.TABLES WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ?', [DB_NAME, table]))[0]?.e;
const hasIndex = async (table, name) => (await q(
    'SELECT 1 FROM information_schema.STATISTICS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND INDEX_NAME = ? LIMIT 1',
    [DB_NAME, table, name])).length > 0;
const hasConstraint = async (table, name) => (await q(
    'SELECT 1 FROM information_schema.TABLE_CONSTRAINTS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND CONSTRAINT_NAME = ? LIMIT 1',
    [DB_NAME, table, name])).length > 0;
const columnType = async (table, column) => (await q(
    'SELECT COLUMN_TYPE t, IS_NULLABLE n FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = ? AND TABLE_NAME = ? AND COLUMN_NAME = ?',
    [DB_NAME, table, column]))[0];

// ── 1. Diagnostic ────────────────────────────────────────────────────────
// Problèmes bloquants : le script ne sait pas les corriger seul.
const BLOCKING = {
    "matiere_groupe.groupe contient autre chose qu'un identifiant de groupe":
        "SELECT COUNT(*) n FROM matiere_groupe WHERE groupe NOT REGEXP '^[0-9]+$'",
    'codes de matière en double (matiere.code)':
        'SELECT COUNT(*) n FROM (SELECT code FROM matiere GROUP BY code HAVING COUNT(*) > 1) x',
    'semaines avec la même date de début':
        'SELECT COUNT(*) n FROM (SELECT date_debut FROM semaines GROUP BY date_debut HAVING COUNT(*) > 1) x'
};

// Problèmes corrigés par --nettoyer
const ORPHAN_SEANCE = `
    es.id_groupe IS NULL OR es.id_professeur IS NULL OR es.id_salle IS NULL OR es.id_periode IS NULL
    OR es.code_matiere IS NULL OR es.jour IS NULL
    OR NOT EXISTS (SELECT 1 FROM groupe g WHERE g.id_groupe = es.id_groupe)
    OR NOT EXISTS (SELECT 1 FROM professeur p WHERE p.id_professeur = es.id_professeur)
    OR NOT EXISTS (SELECT 1 FROM salle s WHERE s.id_salle = es.id_salle)
    OR NOT EXISTS (SELECT 1 FROM periode pe WHERE pe.id_periode = es.id_periode)
    OR NOT EXISTS (SELECT 1 FROM matiere m WHERE m.code = es.code_matiere)
    OR NOT EXISTS (SELECT 1 FROM semaines sem WHERE sem.id = es.id_semaine)`;

const CLEANABLE = {
    'séances qui pointent vers un élément supprimé (groupe, professeur, salle, période, matière, semaine)':
        `SELECT COUNT(*) n FROM emploi_seance es WHERE ${ORPHAN_SEANCE}`,
    'séances sans type valide (CM, TD, TP) → mises en CM':
        "SELECT COUNT(*) n FROM emploi_seance WHERE type_seance IS NULL OR type_seance COLLATE utf8mb4_bin NOT IN ('CM','TD','TP')",
    'séances avec un jour mal écrit (ex. « lundi ») → corrigé':
        `SELECT COUNT(*) n FROM emploi_seance WHERE jour COLLATE utf8mb4_bin NOT IN (${JOURS.map(j => `'${j}'`).join(',')})`,
    'créneaux en conflit (même salle, professeur ou groupe au même moment)':
        `SELECT COUNT(*) n FROM (
            SELECT 1 FROM emploi_seance GROUP BY id_semaine, jour, id_periode, id_salle HAVING COUNT(*) > 1
            UNION ALL SELECT 1 FROM emploi_seance GROUP BY id_semaine, jour, id_periode, id_professeur HAVING COUNT(*) > 1
            UNION ALL SELECT 1 FROM emploi_seance GROUP BY id_semaine, jour, id_periode, id_groupe HAVING COUNT(*) > 1) x`,
    'inscriptions à un groupe ou d’un étudiant supprimé (etudiant_groupe)':
        `SELECT COUNT(*) n FROM etudiant_groupe eg
         WHERE NOT EXISTS (SELECT 1 FROM etudiant e WHERE e.id_etudiant = eg.id_etudiant)
            OR NOT EXISTS (SELECT 1 FROM groupe g WHERE g.id_groupe = eg.id_groupe)`,
    'chefs de classe supprimés (groupe.id_chef) → vidé':
        `SELECT COUNT(*) n FROM groupe g WHERE g.id_chef IS NOT NULL
         AND NOT EXISTS (SELECT 1 FROM etudiant e WHERE e.id_etudiant = g.id_chef)`,
    'matières de groupe orphelines (matiere_groupe)':
        `SELECT COUNT(*) n FROM matiere_groupe mg
         WHERE NOT EXISTS (SELECT 1 FROM matiere m WHERE m.id = mg.matiere_id)
            OR (mg.groupe REGEXP '^[0-9]+$' AND NOT EXISTS (SELECT 1 FROM groupe g WHERE g.id_groupe = mg.groupe))`,
    'affectations professeur/matière orphelines ou en double':
        `SELECT (SELECT COUNT(*) FROM professeur_matiere pm
                 WHERE NOT EXISTS (SELECT 1 FROM professeur p WHERE p.id_professeur = pm.id_professeur)
                    OR NOT EXISTS (SELECT 1 FROM matiere_groupe mg WHERE mg.id = pm.id_matiere))
              + (SELECT COUNT(*) FROM (SELECT 1 FROM professeur_matiere GROUP BY id_professeur, id_matiere HAVING COUNT(*) > 1) x) n`,
    'évaluations de séances supprimées':
        `SELECT COUNT(*) n FROM seance_evaluation se
         WHERE NOT EXISTS (SELECT 1 FROM emploi_seance es WHERE es.id_seance = se.id_seance)
            OR NOT EXISTS (SELECT 1 FROM groupe g WHERE g.id_groupe = se.id_groupe)`
};

async function diagnose() {
    const blocking = [];
    const cleanable = [];
    for (const [label, sql] of Object.entries(BLOCKING)) {
        const n = await count(sql);
        if (n > 0) blocking.push(`${n} × ${label}`);
    }
    for (const [label, sql] of Object.entries(CLEANABLE)) {
        const n = await count(sql);
        if (n > 0) cleanable.push(`${n} × ${label}`);
    }
    return { blocking, cleanable };
}

// ── 2. Passage en InnoDB (sans perte de données) ─────────────────────────
const TABLES = ['administrateur', 'etudiant', 'professeur', 'groupe', 'etudiant_groupe', 'matiere', 'matiere_groupe',
    'professeur_matiere', 'salle', 'periode', 'semaines', 'emploi_seance', 'seance_evaluation', 'password_resets'];

async function convertEngines() {
    for (const table of TABLES) {
        const engine = await engineOf(table);
        if (engine && engine !== 'InnoDB') {
            await q(`ALTER TABLE \`${table}\` ENGINE=InnoDB`);
            console.log(`   ✔ ${table} : ${engine} → InnoDB`);
        }
    }
    const evaluator = await columnType('seance_evaluation', 'evaluee_par');
    if (evaluator && evaluator.n === 'NO') {
        await q('ALTER TABLE seance_evaluation MODIFY evaluee_par INT NULL');
        console.log("   ✔ seance_evaluation.evaluee_par peut être vide (si l'étudiant est supprimé)");
    }
}

// ── 3. Nettoyage (dans une transaction) ──────────────────────────────────
async function cleanData() {
    await db.beginTransaction();
    try {
        const deleted = [];

        // Séances orphelines
        const orphans = await q(`SELECT id_seance FROM emploi_seance es WHERE ${ORPHAN_SEANCE}`);
        if (orphans.length) {
            const ids = orphans.map(r => r.id_seance);
            await q('DELETE FROM seance_evaluation WHERE id_seance IN (?)', [ids]);
            await q('DELETE FROM emploi_seance WHERE id_seance IN (?)', [ids]);
            deleted.push(`séances orphelines supprimées : ${ids.join(', ')}`);
        }

        // Type et jour
        const typeFix = await q(`UPDATE emploi_seance SET type_seance = 'CM'
            WHERE type_seance IS NULL OR UPPER(type_seance) NOT IN ('CM','TD','TP')`);
        await q('UPDATE emploi_seance SET type_seance = UPPER(type_seance)');
        if (typeFix.affectedRows) deleted.push(`${typeFix.affectedRows} séance(s) sans type mises en CM`);
        const dayFix = await q(`UPDATE emploi_seance SET jour = CONCAT(UPPER(LEFT(jour, 1)), LOWER(SUBSTRING(jour, 2)))
            WHERE jour COLLATE utf8mb4_bin NOT IN (${JOURS.map(j => `'${j}'`).join(',')})`);
        if (dayFix.affectedRows) deleted.push(`${dayFix.affectedRows} jour(s) corrigé(s)`);

        // Conflits : on garde, par créneau, la séance déjà évaluée, sinon la plus ancienne
        for (const column of ['id_salle', 'id_professeur', 'id_groupe']) {
            const rows = await q(`
                SELECT es.id_seance, CONCAT_WS('|', es.id_semaine, es.jour, es.id_periode, es.${column}) slot,
                       (se.id IS NOT NULL) evaluated
                FROM emploi_seance es
                LEFT JOIN seance_evaluation se ON se.id_seance = es.id_seance
                WHERE (es.id_semaine, es.jour, es.id_periode, es.${column}) IN (
                    SELECT id_semaine, jour, id_periode, ${column} FROM emploi_seance
                    GROUP BY id_semaine, jour, id_periode, ${column} HAVING COUNT(*) > 1)
                ORDER BY slot, evaluated DESC, es.id_seance`);
            const keep = new Set();
            const remove = [];
            for (const r of rows) {
                if (keep.has(r.slot)) remove.push(r.id_seance);
                else keep.add(r.slot);
            }
            if (remove.length) {
                await q('DELETE FROM seance_evaluation WHERE id_seance IN (?)', [remove]);
                await q('DELETE FROM emploi_seance WHERE id_seance IN (?)', [remove]);
                deleted.push(`séances en conflit (${column.replace('id_', '')}) supprimées : ${remove.join(', ')}`);
            }
        }

        // Liens orphelins
        const r1 = await q(`DELETE eg FROM etudiant_groupe eg
            LEFT JOIN etudiant e ON e.id_etudiant = eg.id_etudiant
            LEFT JOIN groupe g ON g.id_groupe = eg.id_groupe
            WHERE e.id_etudiant IS NULL OR g.id_groupe IS NULL`);
        if (r1.affectedRows) deleted.push(`${r1.affectedRows} inscription(s) orpheline(s) supprimée(s)`);

        const r2 = await q(`UPDATE groupe g LEFT JOIN etudiant e ON e.id_etudiant = g.id_chef
            SET g.id_chef = NULL WHERE g.id_chef IS NOT NULL AND e.id_etudiant IS NULL`);
        if (r2.affectedRows) deleted.push(`${r2.affectedRows} chef(s) de classe inexistant(s) retiré(s)`);

        const r3 = await q(`DELETE pm FROM professeur_matiere pm
            LEFT JOIN professeur p ON p.id_professeur = pm.id_professeur
            LEFT JOIN matiere_groupe mg ON mg.id = pm.id_matiere
            WHERE p.id_professeur IS NULL OR mg.id IS NULL`);
        const r4 = await q(`DELETE pm FROM professeur_matiere pm
            JOIN professeur_matiere keep ON keep.id_professeur = pm.id_professeur
             AND keep.id_matiere = pm.id_matiere AND keep.id_pm < pm.id_pm`);
        if (r3.affectedRows + r4.affectedRows) deleted.push(`${r3.affectedRows + r4.affectedRows} affectation(s) professeur/matière supprimée(s)`);

        const r5 = await q(`DELETE pm FROM professeur_matiere pm JOIN matiere_groupe mg ON mg.id = pm.id_matiere
            WHERE NOT EXISTS (SELECT 1 FROM matiere m WHERE m.id = mg.matiere_id)
               OR NOT EXISTS (SELECT 1 FROM groupe g WHERE g.id_groupe = mg.groupe)`);
        const r6 = await q(`DELETE mg FROM matiere_groupe mg
            WHERE NOT EXISTS (SELECT 1 FROM matiere m WHERE m.id = mg.matiere_id)
               OR NOT EXISTS (SELECT 1 FROM groupe g WHERE g.id_groupe = mg.groupe)`);
        if (r5.affectedRows + r6.affectedRows) deleted.push(`${r6.affectedRows} matière(s) de groupe orpheline(s) supprimée(s)`);

        const r7 = await q(`DELETE se FROM seance_evaluation se
            LEFT JOIN emploi_seance es ON es.id_seance = se.id_seance
            LEFT JOIN groupe g ON g.id_groupe = se.id_groupe
            WHERE es.id_seance IS NULL OR g.id_groupe IS NULL`);
        if (r7.affectedRows) deleted.push(`${r7.affectedRows} évaluation(s) orpheline(s) supprimée(s)`);

        const r8 = await q(`UPDATE seance_evaluation se LEFT JOIN etudiant e ON e.id_etudiant = se.evaluee_par
            SET se.evaluee_par = NULL WHERE se.evaluee_par IS NOT NULL AND e.id_etudiant IS NULL`);
        if (r8.affectedRows) deleted.push(`${r8.affectedRows} évaluation(s) d'un étudiant supprimé conservée(s) sans auteur`);

        await db.commit();
        deleted.forEach(d => console.log(`   ✔ ${d}`));
        if (!deleted.length) console.log('   (rien à nettoyer)');
    } catch (err) {
        await db.rollback();
        throw err;
    }
}

// ── 4. Contraintes ───────────────────────────────────────────────────────
async function addIndex(table, name, definition) {
    if (await hasIndex(table, name)) return;
    await q(`ALTER TABLE \`${table}\` ADD ${definition}`);
    console.log(`   ✔ ${table} : ${name}`);
}

async function addForeignKey(table, name, definition) {
    if (await hasConstraint(table, name)) return;
    await q(`ALTER TABLE \`${table}\` ADD CONSTRAINT \`${name}\` FOREIGN KEY ${definition}`);
    console.log(`   ✔ ${table} : ${name}`);
}

async function addConstraints() {
    // Types de colonnes
    const mgGroupe = await columnType('matiere_groupe', 'groupe');
    if (mgGroupe && !mgGroupe.t.startsWith('int')) {
        await q('ALTER TABLE matiere_groupe MODIFY groupe INT NOT NULL');
        console.log('   ✔ matiere_groupe.groupe : texte → INT');
    }
    const esType = await columnType('emploi_seance', 'type_seance');
    if (esType && !esType.t.startsWith('enum')) {
        await q(`ALTER TABLE emploi_seance
            MODIFY id_groupe INT NOT NULL,
            MODIFY id_professeur INT NOT NULL,
            MODIFY code_matiere VARCHAR(20) NOT NULL,
            MODIFY id_salle INT NOT NULL,
            MODIFY id_periode INT NOT NULL,
            MODIFY jour VARCHAR(10) NOT NULL,
            MODIFY type_seance ENUM('CM','TD','TP') NOT NULL DEFAULT 'CM'`);
        console.log('   ✔ emploi_seance : colonnes obligatoires, type_seance limité à CM / TD / TP');
    }

    // Doublon de clé étrangère existant
    if (await hasConstraint('emploi_seance', 'fk_seance_semaines')) {
        await q('ALTER TABLE emploi_seance DROP FOREIGN KEY fk_seance_semaines');
        console.log('   ✔ emploi_seance : clé étrangère en double supprimée');
    }

    // Unicité
    await addIndex('matiere', 'uq_matiere_code', 'UNIQUE KEY uq_matiere_code (code)');
    await addIndex('professeur_matiere', 'uq_professeur_matiere', 'UNIQUE KEY uq_professeur_matiere (id_professeur, id_matiere)');
    if (await hasIndex('semaines', 'NunSemaine')) {
        await q('ALTER TABLE semaines DROP INDEX NunSemaine');
        console.log("   ✔ semaines : numéro de semaine plus unique (la semaine 1 peut revenir chaque année)");
    }
    await addIndex('semaines', 'uq_semaine_debut', 'UNIQUE KEY uq_semaine_debut (date_debut)');
    await addIndex('emploi_seance', 'uq_creneau_salle', 'UNIQUE KEY uq_creneau_salle (id_semaine, jour, id_periode, id_salle)');
    await addIndex('emploi_seance', 'uq_creneau_professeur', 'UNIQUE KEY uq_creneau_professeur (id_semaine, jour, id_periode, id_professeur)');
    await addIndex('emploi_seance', 'uq_creneau_groupe', 'UNIQUE KEY uq_creneau_groupe (id_semaine, jour, id_periode, id_groupe)');

    // Clés étrangères
    // CASCADE : la ligne dépendante n'a pas de sens seule. RESTRICT : on refuse de supprimer un élément encore utilisé.
    await addForeignKey('etudiant_groupe', 'fk_eg_etudiant', '(id_etudiant) REFERENCES etudiant (id_etudiant) ON DELETE CASCADE');
    await addForeignKey('etudiant_groupe', 'fk_eg_groupe', '(id_groupe) REFERENCES groupe (id_groupe) ON DELETE CASCADE');
    await addForeignKey('groupe', 'fk_groupe_chef', '(id_chef) REFERENCES etudiant (id_etudiant) ON DELETE SET NULL');
    await addForeignKey('matiere_groupe', 'fk_mg_matiere', '(matiere_id) REFERENCES matiere (id) ON DELETE CASCADE');
    await addForeignKey('matiere_groupe', 'fk_mg_groupe', '(groupe) REFERENCES groupe (id_groupe) ON DELETE CASCADE');
    await addForeignKey('professeur_matiere', 'fk_pm_professeur', '(id_professeur) REFERENCES professeur (id_professeur) ON DELETE CASCADE');
    await addForeignKey('professeur_matiere', 'fk_pm_matiere_groupe', '(id_matiere) REFERENCES matiere_groupe (id) ON DELETE CASCADE');
    await addForeignKey('emploi_seance', 'fk_es_groupe', '(id_groupe) REFERENCES groupe (id_groupe) ON DELETE RESTRICT');
    await addForeignKey('emploi_seance', 'fk_es_professeur', '(id_professeur) REFERENCES professeur (id_professeur) ON DELETE RESTRICT');
    await addForeignKey('emploi_seance', 'fk_es_salle', '(id_salle) REFERENCES salle (id_salle) ON DELETE RESTRICT');
    await addForeignKey('emploi_seance', 'fk_es_periode', '(id_periode) REFERENCES periode (id_periode) ON DELETE RESTRICT');
    await addForeignKey('emploi_seance', 'fk_es_matiere', '(code_matiere) REFERENCES matiere (code) ON DELETE RESTRICT ON UPDATE CASCADE');
    await addForeignKey('seance_evaluation', 'fk_se_seance', '(id_seance) REFERENCES emploi_seance (id_seance) ON DELETE CASCADE');
    await addForeignKey('seance_evaluation', 'fk_se_groupe', '(id_groupe) REFERENCES groupe (id_groupe) ON DELETE CASCADE');
    await addForeignKey('seance_evaluation', 'fk_se_etudiant', '(evaluee_par) REFERENCES etudiant (id_etudiant) ON DELETE SET NULL');
}

// ── Programme principal ──────────────────────────────────────────────────
async function main() {
    const admin = process.env.MIGRATION_DB_USER
        ? { user: process.env.MIGRATION_DB_USER, password: process.env.MIGRATION_DB_PASSWORD || '' }
        : {};
    db = await mysql.createConnection(connectionOptions({ ...admin, database: DB_NAME }));

    console.log(`\nBase : ${DB_NAME}\n\n1. Vérification des données`);
    const { blocking, cleanable } = await diagnose();
    blocking.forEach(b => console.log(`   ✖ ${b}`));
    cleanable.forEach(c => console.log(`   • ${c}`));
    if (!blocking.length && !cleanable.length) console.log('   ✔ données cohérentes');

    if (blocking.length) {
        console.log('\nÀ corriger à la main avant de migrer (rien n\'a été modifié).');
        process.exitCode = 1;
        return;
    }
    if (CHECK_ONLY) {
        console.log('\nMode --verifier : rien n\'a été modifié.');
        return;
    }
    if (cleanable.length && !CLEAN) {
        console.log('\nCorrigez ces données dans l\'application, ou relancez avec --nettoyer pour les corriger automatiquement.');
        console.log('Rien n\'a été modifié.');
        process.exitCode = 1;
        return;
    }

    console.log('\n2. Passage des tables en InnoDB');
    await convertEngines();

    console.log('\n3. Nettoyage des données');
    await cleanData();

    console.log('\n4. Contraintes et clés étrangères');
    await addConstraints();

    const after = await diagnose();
    if (after.blocking.length || after.cleanable.length) {
        throw new Error('des incohérences restent après la migration : ' + [...after.blocking, ...after.cleanable].join(' ; '));
    }
    console.log('\nMigration terminée.\n');
}

main()
    .catch((err) => {
        console.error('\nERREUR :', err.message);
        console.error('La migration s\'est arrêtée. Les étapes déjà faites restent valides ; corrigez puis relancez.');
        process.exitCode = 1;
    })
    .finally(() => db && db.end());
