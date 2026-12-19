/**
 * Logique unique d'ajout et de modification des séances (emploi_seance).
 * Utilisée par /tableaux (formulaire par noms) et /api/seance (formulaire par identifiants).
 */
const db = require('../config/db');
const { AppError } = require('../utils/errors');
const { JOURS, TYPES_SEANCE } = require('../utils/validation');

// Valide et normalise une séance exprimée par identifiants
function normalize(input) {
    const seance = {
        id_groupe: Number(input.id_groupe),
        id_professeur: Number(input.id_professeur),
        id_salle: Number(input.id_salle),
        id_periode: Number(input.id_periode),
        id_semaine: Number(input.id_semaine),
        code_matiere: typeof input.code_matiere === 'string' ? input.code_matiere.trim() : '',
        jour: input.jour,
        type_seance: String(input.type_seance || '').trim().toUpperCase()
    };

    for (const key of ['id_groupe', 'id_professeur', 'id_salle', 'id_periode', 'id_semaine']) {
        if (!Number.isInteger(seance[key]) || seance[key] <= 0) {
            throw new AppError("Veuillez remplir tous les champs.");
        }
    }
    if (!seance.code_matiere) throw new AppError("Veuillez choisir une matière.");
    if (!JOURS.includes(seance.jour)) throw new AppError("Jour invalide.");
    if (!TYPES_SEANCE.includes(seance.type_seance)) throw new AppError("Le type de séance doit être CM, TD ou TP.");
    return seance;
}

// Vérifie que les éléments existent
async function assertReferencesExist(conn, s) {
    const [[row]] = await conn.query(`
        SELECT
            (SELECT COUNT(*) FROM groupe WHERE id_groupe = ?) AS groupe,
            (SELECT COUNT(*) FROM professeur WHERE id_professeur = ?) AS professeur,
            (SELECT COUNT(*) FROM salle WHERE id_salle = ?) AS salle,
            (SELECT COUNT(*) FROM periode WHERE id_periode = ?) AS periode,
            (SELECT COUNT(*) FROM semaines WHERE id = ?) AS semaine,
            (SELECT COUNT(*) FROM matiere WHERE code = ?) AS matiere`,
        [s.id_groupe, s.id_professeur, s.id_salle, s.id_periode, s.id_semaine, s.code_matiere]);

    const missing = Object.entries(row).filter(([, n]) => Number(n) === 0).map(([name]) => name);
    if (missing.length) throw new AppError(`Élément introuvable : ${missing.join(', ')}.`);
}

// Vérifie qu'aucune autre séance n'occupe la salle, le professeur ou le groupe sur ce créneau
async function assertSlotFree(conn, s, excludeId = null) {
    const [rows] = await conn.query(`
        SELECT id_salle = ? AS salle, id_professeur = ? AS professeur, id_groupe = ? AS groupe
        FROM emploi_seance
        WHERE id_semaine = ? AND jour = ? AND id_periode = ?
          AND (id_salle = ? OR id_professeur = ? OR id_groupe = ?)
          AND id_seance <> ?
        FOR UPDATE`,
        [s.id_salle, s.id_professeur, s.id_groupe, s.id_semaine, s.jour, s.id_periode,
            s.id_salle, s.id_professeur, s.id_groupe, excludeId || 0]);

    if (rows.some(r => Number(r.salle))) throw new AppError("Cette salle est déjà occupée sur ce créneau.", 409);
    if (rows.some(r => Number(r.professeur))) throw new AppError("Ce professeur a déjà une séance sur ce créneau.", 409);
    if (rows.some(r => Number(r.groupe))) throw new AppError("Ce groupe a déjà une séance sur ce créneau.", 409);
}

const COLUMNS = ['id_groupe', 'id_professeur', 'code_matiere', 'id_salle', 'id_periode', 'jour', 'id_semaine', 'type_seance'];

async function create(input) {
    const s = normalize(input);
    return db.withTransaction(async (conn) => {
        await assertReferencesExist(conn, s);
        await assertSlotFree(conn, s);
        const [result] = await conn.query(
            `INSERT INTO emploi_seance (${COLUMNS.join(', ')}) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            COLUMNS.map(c => s[c]));
        return result.insertId;
    });
}

async function update(id, input) {
    const s = normalize(input);
    return db.withTransaction(async (conn) => {
        const [[existing]] = await conn.query('SELECT id_seance FROM emploi_seance WHERE id_seance = ? FOR UPDATE', [id]);
        if (!existing) throw new AppError("Séance introuvable.", 404);
        await assertReferencesExist(conn, s);
        await assertSlotFree(conn, s, id);
        await conn.query(
            `UPDATE emploi_seance SET ${COLUMNS.map(c => `${c} = ?`).join(', ')} WHERE id_seance = ?`,
            [...COLUMNS.map(c => s[c]), id]);
    });
}

// Convertit les noms (formulaire de la page Séances) en identifiants
async function resolveNames({ nom_groupe, nom_professeur, nom_matiere, nom_salle }) {
    const lookup = async (sql, value, label) => {
        const [rows] = await db.query(sql, [value]);
        if (rows.length === 0) throw new AppError(`${label} « ${value} » n'existe pas.`);
        if (rows.length > 1) throw new AppError(`Plusieurs éléments portent le nom « ${value} » (${label.toLowerCase()}). Renommez-les pour les distinguer.`);
        return Object.values(rows[0])[0];
    };
    return {
        id_groupe: await lookup('SELECT id_groupe FROM groupe WHERE nom = ? LIMIT 2', nom_groupe, 'Le groupe'),
        id_professeur: await lookup('SELECT id_professeur FROM professeur WHERE nom = ? LIMIT 2', nom_professeur, 'Le professeur'),
        code_matiere: await lookup('SELECT code FROM matiere WHERE nom = ? LIMIT 2', nom_matiere, 'La matière'),
        id_salle: await lookup('SELECT id_salle FROM salle WHERE nom_salle = ? LIMIT 2', nom_salle, 'La salle')
    };
}

module.exports = { create, update, resolveNames, normalize };
