/**
 * Crée (ou met à jour) l'utilisateur MySQL dédié à l'application.
 *
 * L'application ne doit pas se connecter en root : ce compte n'a que les droits
 * SELECT / INSERT / UPDATE / DELETE sur la base de l'application.
 *
 * Usage :
 *   npm run create-db-user                 → affiche les commandes SQL à exécuter, ne change rien
 *   npm run create-db-user -- --appliquer  → crée l'utilisateur et écrit DB_USER / DB_PASSWORD dans .env
 *
 * Connexion administrateur : MYSQL_ADMIN_USER (défaut root) et MYSQL_ADMIN_PASSWORD (défaut vide).
 * Options : APP_DB_USER (défaut pis3_app), APP_DB_HOST (défaut localhost).
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });
const mysql = require('mysql2/promise');
const { connectionOptions } = require('../config/dbOptions');

const ENV_FILE = path.join(__dirname, '..', '.env');
const DB_NAME = process.env.DB_NAME || 'school_db';
const APP_USER = process.env.APP_DB_USER || 'pis3_app';
const APP_HOST = process.env.APP_DB_HOST || 'localhost';
const APPLY = process.argv.includes('--appliquer');

const IDENTIFIER = /^[A-Za-z0-9_]+$/;
const HOST = /^[A-Za-z0-9_.%-]+$/;

function setEnvValue(content, key, value) {
    const line = `${key}=${value}`;
    const regex = new RegExp(`^${key}=.*$`, 'm');
    return regex.test(content) ? content.replace(regex, line) : `${content.trimEnd()}\n${line}\n`;
}

async function main() {
    if (!IDENTIFIER.test(DB_NAME) || !IDENTIFIER.test(APP_USER) || !HOST.test(APP_HOST)) {
        throw new Error('DB_NAME, APP_DB_USER ou APP_DB_HOST contient des caractères non autorisés.');
    }

    const grants = 'SELECT, INSERT, UPDATE, DELETE';
    const account = `'${APP_USER}'@'${APP_HOST}'`;

    if (!APPLY) {
        console.log(`Commandes qui seront exécutées (le mot de passe sera généré) :\n`);
        console.log(`  CREATE USER IF NOT EXISTS ${account} IDENTIFIED BY '<mot de passe>';`);
        console.log(`  ALTER USER ${account} IDENTIFIED BY '<mot de passe>';`);
        console.log(`  GRANT ${grants} ON \`${DB_NAME}\`.* TO ${account};`);
        console.log(`\nPuis DB_USER=${APP_USER} et DB_PASSWORD=<mot de passe> sont écrits dans .env.`);
        console.log(`Relancez avec --appliquer pour le faire.`);
        return;
    }

    const password = crypto.randomBytes(24).toString('base64url');
    const conn = await mysql.createConnection(connectionOptions({
        user: process.env.MYSQL_ADMIN_USER || 'root',
        password: process.env.MYSQL_ADMIN_PASSWORD || '',
    }));

    try {
        await conn.query(`CREATE USER IF NOT EXISTS ${account} IDENTIFIED BY ?`, [password]);
        await conn.query(`ALTER USER ${account} IDENTIFIED BY ?`, [password]);
        await conn.query(`GRANT ${grants} ON \`${DB_NAME}\`.* TO ${account}`);
    } finally {
        await conn.end();
    }

    // Vérifie que le nouveau compte fonctionne avant de toucher au .env
    const check = await mysql.createConnection(connectionOptions({
        user: APP_USER,
        password,
        database: DB_NAME,
    }));
    await check.query('SELECT 1');
    await check.end();

    let env = fs.existsSync(ENV_FILE) ? fs.readFileSync(ENV_FILE, 'utf8') : '';
    env = setEnvValue(env, 'DB_USER', APP_USER);
    env = setEnvValue(env, 'DB_PASSWORD', password);
    fs.writeFileSync(ENV_FILE, env);

    console.log(`✔ Utilisateur ${account} prêt (droits : ${grants} sur ${DB_NAME}).`);
    console.log(`✔ DB_USER et DB_PASSWORD mis à jour dans .env (mot de passe non affiché).`);
    console.log(`  Pour les migrations, utilisez un compte administrateur :`);
    console.log(`  MIGRATION_DB_USER=root MIGRATION_DB_PASSWORD=... npm run migrate-db`);
}

main().catch((err) => {
    console.error('✖', err.message);
    process.exit(1);
});
