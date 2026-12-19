#!/usr/bin/env node
/**
 * Crée (ou met à jour) un compte administrateur.
 * Usage : npm run create-admin -- "Nom" email@exemple.com "MotDePasse"
 */
const bcrypt = require('bcryptjs');
const db = require('../config/db');

async function main() {
    const [nom, email, password] = process.argv.slice(2);

    if (!nom || !email || !password) {
        console.error('Usage : npm run create-admin -- "Nom" email@exemple.com "MotDePasse"');
        process.exit(1);
    }
    if (password.length < 8) {
        console.error('Le mot de passe doit contenir au moins 8 caractères.');
        process.exit(1);
    }

    const hash = await bcrypt.hash(password, 10);
    const normalizedEmail = email.trim().toLowerCase();
    const [rows] = await db.query('SELECT id_admin FROM administrateur WHERE email = ?', [normalizedEmail]);

    if (rows.length > 0) {
        await db.query('UPDATE administrateur SET nom = ?, mot_de_passe = ? WHERE id_admin = ?', [nom, hash, rows[0].id_admin]);
        console.log(`Administrateur ${normalizedEmail} mis à jour.`);
    } else {
        await db.query('INSERT INTO administrateur (nom, email, mot_de_passe) VALUES (?, ?, ?)', [nom, normalizedEmail, hash]);
        console.log(`Administrateur ${normalizedEmail} créé.`);
    }
}

main()
    .catch((err) => {
        console.error('Erreur :', err.message);
        process.exitCode = 1;
    })
    .finally(() => db.end());
