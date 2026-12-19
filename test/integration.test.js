// Tests de la logique métier sur une base MySQL de TEST (jamais la vraie base).
//   TEST_DB_NAME=school_db_test npm run test:integration
// La base doit exister, avoir le schéma migré (npm run migrate-db), et son nom doit contenir "test".
const testDb = process.env.TEST_DB_NAME || '';
const { test, before, after } = require('node:test');

if (!/test/i.test(testDb)) {
    test('tests d’intégration ignorés (TEST_DB_NAME non défini ou sans « test »)', { skip: true }, () => {});
    return;
}

process.env.DB_NAME = testDb;
process.env.JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET : 'test_secret_test_secret_test_secret_1234';
process.env.NODE_ENV = 'test';

const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../app');
const db = require('../config/db');

let server, base, admin;
const ids = {};
const tag = `T${Date.now().toString(36)}`;

const call = async (path, { method = 'GET', token = admin, body } = {}) => {
    const res = await fetch(base + path, {
        method,
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: body ? JSON.stringify(body) : undefined
    });
    return { status: res.status, body: await res.json().catch(() => ({})) };
};
const one = async (sql, params) => (await db.query(sql, params))[0][0];

before(async () => {
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    base = `http://127.0.0.1:${server.address().port}`;
    admin = jwt.sign({ id: 999999, role: 'administrateur', nom: 'Test' }, process.env.JWT_SECRET, { expiresIn: '10m' });

    // Jeu de données propre au test
    const ins = async (sql, params) => (await db.query(sql, params))[0].insertId;
    ids.salle = await ins('INSERT INTO salle (nom_salle, capacite) VALUES (?, 30)', [`${tag}-S1`]);
    ids.salle2 = await ins('INSERT INTO salle (nom_salle, capacite) VALUES (?, 30)', [`${tag}-S2`]);
    ids.periode = await ins("INSERT INTO periode (nom, heure_debut, heure_fin) VALUES ('P', '07:00', '08:00')");
    ids.semaine = await ins("INSERT INTO semaines (numSemaine, date_debut, date_fin) VALUES (99, '2099-01-05', '2099-01-10')");
    ids.prof = await ins("INSERT INTO professeur (nom, email, mot_de_passe) VALUES (?, ?, 'x')", [`${tag}-Prof`, `${tag}@p.test`]);
    ids.prof2 = await ins("INSERT INTO professeur (nom, email, mot_de_passe) VALUES (?, ?, 'x')", [`${tag}-Prof2`, `${tag}2@p.test`]);
    ids.etu = await ins("INSERT INTO etudiant (matricule, nom, email, departement, niveau, mot_de_passe) VALUES (?, ?, ?, 'D', 'L1', 'x')", [`${tag}-M1`, `${tag}-E1`, `${tag}@e.test`]);
    ids.etu2 = await ins("INSERT INTO etudiant (matricule, nom, email, departement, niveau, mot_de_passe) VALUES (?, ?, ?, 'D', 'L1', 'x')", [`${tag}-M2`, `${tag}-E2`, `${tag}2@e.test`]);
    ids.groupe = await ins('INSERT INTO groupe (nom, id_chef) VALUES (?, ?)', [`${tag}-G`, ids.etu]);
    ids.groupe2 = await ins('INSERT INTO groupe (nom) VALUES (?)', [`${tag}-G2`]);
    await db.query('INSERT INTO etudiant_groupe (id_etudiant, id_groupe) VALUES (?, ?), (?, ?)', [ids.etu, ids.groupe, ids.etu2, ids.groupe]);
    ids.code = tag.slice(-6).toUpperCase();
    ids.matiere = await ins('INSERT INTO matiere (code, nom) VALUES (?, ?)', [ids.code, `${tag}-Mat`]);
    ids.mg = await ins('INSERT INTO matiere_groupe (matiere_id, groupe, credit, total_CM) VALUES (?, ?, 2, 10)', [ids.matiere, ids.groupe]);
});

after(async () => {
    // Nettoyage (l'ordre respecte les clés étrangères)
    await db.query('DELETE se FROM seance_evaluation se JOIN emploi_seance es ON es.id_seance = se.id_seance WHERE es.id_semaine = ?', [ids.semaine]);
    await db.query('DELETE FROM emploi_seance WHERE id_semaine = ?', [ids.semaine]);
    await db.query('DELETE FROM semaines WHERE id = ?', [ids.semaine]);
    await db.query('DELETE FROM matiere_groupe WHERE matiere_id = ?', [ids.matiere]);
    await db.query('DELETE FROM matiere WHERE id = ?', [ids.matiere]);
    await db.query('DELETE FROM etudiant_groupe WHERE id_groupe IN (?)', [[ids.groupe, ids.groupe2]]);
    await db.query('DELETE FROM groupe WHERE id_groupe IN (?)', [[ids.groupe, ids.groupe2]]);
    await db.query('DELETE FROM etudiant WHERE id_etudiant IN (?)', [[ids.etu, ids.etu2]]);
    await db.query("DELETE FROM professeur WHERE email LIKE ?", [`${tag}%`]);
    await db.query('DELETE FROM salle WHERE id_salle IN (?)', [[ids.salle, ids.salle2]]);
    await db.query('DELETE FROM periode WHERE id_periode = ?', [ids.periode]);
    await new Promise((resolve) => server.close(resolve));
    await db.end();
});

const seance = (over = {}) => ({
    id_groupe: ids.groupe, id_professeur: ids.prof, id_salle: ids.salle, id_periode: ids.periode,
    id_semaine: ids.semaine, code_matiere: ids.code, jour: 'Lundi', type_seance: 'CM', ...over
});

test('ajout de séance puis refus des conflits (salle, professeur, groupe) sur les deux formulaires', async () => {
    const created = await call('/api/seance/seance', { method: 'POST', body: seance() });
    assert.equal(created.status, 201, JSON.stringify(created.body));
    ids.seance = created.body.id_seance;

    const salle = await call('/api/seance/seance', { method: 'POST', body: seance({ id_professeur: ids.prof2, id_groupe: ids.groupe2 }) });
    assert.equal(salle.status, 409);
    assert.match(salle.body.message, /salle/);

    const prof = await call('/api/seance/seance', { method: 'POST', body: seance({ id_salle: ids.salle2, id_groupe: ids.groupe2 }) });
    assert.equal(prof.status, 409);
    assert.match(prof.body.message, /professeur/);

    // Formulaire par noms (/tableaux) : même contrôle
    const byName = await call('/tableaux/add', {
        method: 'POST',
        body: { nom_groupe: `${tag}-G`, nom_professeur: `${tag}-Prof2`, nom_matiere: `${tag}-Mat`, nom_salle: `${tag}-S2`,
            id_periode: ids.periode, jour: 'Lundi', id_semaine: ids.semaine, type_seance: 'TD' }
    });
    assert.equal(byName.status, 409);
    assert.match(byName.body.message, /groupe/);
});

test('une séance invalide est refusée (400)', async () => {
    const res = await call('/api/seance/seance', { method: 'POST', body: seance({ jour: 'Dimanche', id_salle: ids.salle2 }) });
    assert.equal(res.status, 400);
});

test('la progression suit le statut : +1 effectuée, -1 en repassant à ratée, -1 à la suppression', async () => {
    const chef = jwt.sign({ id: ids.etu, role: 'etudiant' }, process.env.JWT_SECRET, { expiresIn: '10m' });
    await db.query('UPDATE semaines SET is_active = 0');
    await db.query('UPDATE semaines SET is_active = 1 WHERE id = ?', [ids.semaine]);
    const realise = async () => Number((await one('SELECT realise_CM n FROM matiere_groupe WHERE id = ?', [ids.mg])).n);

    let r = await call('/api/seances-evaluation/evaluer', { method: 'POST', token: chef, body: { id_seance: ids.seance, status: 'effectuee' } });
    assert.equal(r.status, 200, JSON.stringify(r.body));
    assert.equal(await realise(), 1);

    r = await call('/api/seances-evaluation/evaluer', { method: 'POST', token: chef, body: { id_seance: ids.seance, status: 'effectuee' } });
    assert.equal(await realise(), 1, 'pas de double comptage');

    r = await call('/api/seances-evaluation/evaluer', { method: 'POST', token: chef, body: { id_seance: ids.seance, status: 'ratee' } });
    assert.equal(r.status, 200);
    assert.equal(await realise(), 0, 'décrémenté en passant à ratée');

    await call('/api/seances-evaluation/evaluer', { method: 'POST', token: chef, body: { id_seance: ids.seance, status: 'effectuee' } });
    assert.equal(await realise(), 1);
    const del = await call(`/tableaux/delete/${ids.seance}`, { method: 'DELETE' });
    assert.equal(del.status, 200);
    assert.equal(await realise(), 0, 'décrémenté à la suppression de la séance');
});

test('impossible de supprimer une salle, un professeur ou un groupe encore utilisés (409)', async () => {
    const created = await call('/api/seance/seance', { method: 'POST', body: seance({ jour: 'Mardi' }) });
    assert.equal(created.status, 201);
    assert.equal((await call(`/salles/delete/${ids.salle}`, { method: 'DELETE' })).status, 409);
    assert.equal((await call(`/profs/delete/${ids.prof}`, { method: 'DELETE' })).status, 409);
    assert.equal((await call(`/groupes/delete/${ids.groupe}`, { method: 'DELETE' })).status, 409);
    assert.equal((await call(`/periodes/delete/${ids.periode}`, { method: 'DELETE' })).status, 409);
});

test('un groupe enregistré avec une liste vide perd tous ses membres', async () => {
    const res = await call(`/groupes/update/${ids.groupe2}`, { method: 'PUT', body: { nom: `${tag}-G2`, etudiants: [ids.etu2] } });
    assert.equal(res.status, 200, JSON.stringify(res.body));
    assert.equal(Number((await one('SELECT COUNT(*) n FROM etudiant_groupe WHERE id_groupe = ?', [ids.groupe2])).n), 1);

    await call(`/groupes/update/${ids.groupe2}`, { method: 'PUT', body: { nom: `${tag}-G2`, etudiants: [] } });
    assert.equal(Number((await one('SELECT COUNT(*) n FROM etudiant_groupe WHERE id_groupe = ?', [ids.groupe2])).n), 0);
});

test('mot de passe trop court et email invalide refusés à la création de comptes', async () => {
    const shortPwd = await call('/profs/add', { method: 'POST', body: { nom: `${tag}-P3`, email: `${tag}3@p.test`, mot_de_passe: '123' } });
    assert.equal(shortPwd.status, 400);
    const badEmail = await call('/admins/add', { method: 'POST', body: { nom: 'X', email: 'pas-un-email', mot_de_passe: 'motdepasse123' } });
    assert.equal(badEmail.status, 400);
    const ok = await call('/profs/add', { method: 'POST', body: { nom: `${tag}-P3`, email: `${tag}3@p.test`, mot_de_passe: 'motdepasse123' } });
    assert.equal(ok.status, 201);
    const dup = await call('/profs/add', { method: 'POST', body: { nom: `${tag}-P4`, email: `${tag}3@p.test`, mot_de_passe: 'motdepasse123' } });
    assert.equal(dup.status, 409);
    assert.match(dup.body.message, /email/i);
});
