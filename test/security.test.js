// Tests de sécurité de l'API (sans base de données) : node --test test/
process.env.JWT_SECRET = process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : 'test_secret_test_secret_test_secret_1234';
process.env.NODE_ENV = 'test';

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const app = require('../app');
const db = require('../config/db');

let server;
let base;

const tokenFor = (role, id = 1) => jwt.sign({ id, role, nom: 'Test' }, process.env.JWT_SECRET, { expiresIn: '5m' });
const call = (path, { method = 'GET', token, body } = {}) => fetch(base + path, {
    method,
    headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
    },
    body: body ? JSON.stringify(body) : undefined
});

before(async () => {
    await new Promise((resolve) => { server = app.listen(0, resolve); });
    base = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await db.end().catch(() => {});
});

const adminOnly = [
    ['GET', '/admins/all'],
    ['POST', '/admins/add'],
    ['DELETE', '/admins/delete/1'],
    ['GET', '/students/all'],
    ['POST', '/students/add'],
    ['GET', '/profs/all'],
    ['DELETE', '/profs/delete/1'],
    ['POST', '/groupes/add'],
    ['GET', '/matieres/all'],
    ['GET', '/salles/all'],
    ['GET', '/periodes/all'],
    ['POST', '/semaines/add'],
    ['POST', '/tableaux/add'],
    ['GET', '/api/seance/seance-data'],
    ['GET', '/api/emploi/professeurs']
];

test('les routes administrateur refusent les requêtes sans token (401)', async () => {
    for (const [method, path] of adminOnly) {
        const res = await call(path, { method });
        assert.equal(res.status, 401, `${method} ${path}`);
    }
});

test('les routes administrateur refusent un étudiant ou un professeur (403)', async () => {
    for (const role of ['etudiant', 'professeur']) {
        const token = tokenFor(role);
        for (const [method, path] of adminOnly) {
            const res = await call(path, { method, token });
            assert.equal(res.status, 403, `${role} ${method} ${path}`);
        }
    }
});

test('un token signé avec un autre secret est refusé', async () => {
    const forged = jwt.sign({ id: 1, role: 'administrateur' }, 'fallback_secret');
    const res = await call('/admins/all', { token: forged });
    assert.equal(res.status, 401);
});

test('les routes de lecture demandent une connexion', async () => {
    for (const path of ['/groupes/all', '/semaines/active', '/tableaux/all', '/api/emploi/data', '/api/progression/dashboard']) {
        const res = await call(path);
        assert.equal(res.status, 401, path);
    }
});

test("un étudiant ne peut pas lire les groupes d'un autre étudiant", async () => {
    const res = await call('/students/groups/2', { token: tokenFor('etudiant', 1) });
    assert.equal(res.status, 403);
});

test("un professeur ne peut pas lire l'emploi du temps d'un autre professeur", async () => {
    const res = await call('/api/emploi/data?id_professeur=2', { token: tokenFor('professeur', 1) });
    assert.equal(res.status, 403);
});

test("un étudiant ne peut pas se faire passer pour le chef de classe", async () => {
    const res = await call('/api/seances-evaluation/semaine/99', { token: tokenFor('etudiant', 1) });
    assert.equal(res.status, 403);
});

test('la connexion valide les champs', async () => {
    const res = await call('/auth/login', { method: 'POST', body: {} });
    assert.equal(res.status, 400);
});

test('la réinitialisation refuse un email invalide et un mot de passe trop court', async () => {
    let res = await call('/password/forgot-password', { method: 'POST', body: { email: 'pas-un-email' } });
    assert.equal(res.status, 400);
    res = await call('/password/reset-password', {
        method: 'POST',
        body: { email: 'a@b.fr', otp: '123456', newPassword: 'court', confirmPassword: 'court' }
    });
    assert.equal(res.status, 400);
});

test('le frontend est servi et la racine redirige vers la connexion', async () => {
    const res = await fetch(base + '/', { redirect: 'manual' });
    assert.equal(res.status, 302);
    assert.equal(res.headers.get('location'), '/Login/index.html');
    const page = await fetch(base + '/Login/index.html');
    assert.equal(page.status, 200);
    assert.match(page.headers.get('content-security-policy') || '', /default-src 'self'/);
});

test('une route API inconnue renvoie 404 en JSON', async () => {
    const res = await call('/api/inexistant');
    assert.equal(res.status, 404);
    assert.equal((await res.json()).success, false);
});

test('la configuration de production refuse root, un mot de passe vide et CORS *', () => {
    const { checkConfig, durationSeconds } = require('../utils/configCheck');
    const bad = checkConfig({ NODE_ENV: 'production', DB_USER: 'root', DB_PASSWORD: '', CORS_ORIGIN: '*', JWT_EXPIRE: '7d' });
    assert.equal(bad.errors.length, 3);
    assert.ok(bad.warnings.some(w => w.includes('JWT_EXPIRE')));

    const good = checkConfig({
        NODE_ENV: 'production', DB_USER: 'pis3_app', DB_PASSWORD: 'x', CORS_ORIGIN: '',
        JWT_EXPIRE: '8h', EMAIL_USER: 'a', EMAIL_PASSWORD: 'b', TRUST_PROXY: '1'
    });
    assert.deepEqual(good, { errors: [], warnings: [] });

    // En développement : avertissements seulement, jamais de blocage
    assert.equal(checkConfig({ NODE_ENV: 'development', DB_USER: 'root' }).errors.length, 0);
    assert.equal(durationSeconds('8h'), 28800);
    assert.equal(durationSeconds('3600'), 3600);
    assert.equal(durationSeconds('abc'), null);
});
