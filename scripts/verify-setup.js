#!/usr/bin/env node

/**
 * Script de vérification de la configuration PIS3
 * Exécutez ceci pour vérifier que tout est corretement configuré
 */

console.log('\n🔍 Vérification de la Configuration PIS3...\n');

// Vérifier les fichiers essentiels
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');

const essentialFiles = [
    'app.js',
    'package.json',
    '.env',
    'config/db.js',
    'controllers/groupControllers.js',
    'models/groupModels.js',
    'routes/groupRoutes.js',
    'database/schema.sql'
];

let allFilesExist = true;

console.log('📋 Vérification des fichiers essentiels:');
essentialFiles.forEach(file => {
    const filePath = path.join(ROOT, file);
    const exists = fs.existsSync(filePath);
    const status = exists ? '✅' : '❌';
    console.log(`${status} ${file}`);
    if (!exists) allFilesExist = false;
});

// Vérifier les répertoires
const directories = [
    'config',
    'controllers',
    'models',
    'routes',
    'middleware',
    'views',
    'views/admin',
    'views/profs',
    'views/etudiants',
    'views/assets'
];

console.log('\n📁 Vérification des répertoires:');
directories.forEach(dir => {
    const dirPath = path.join(ROOT, dir);
    const exists = fs.existsSync(dirPath);
    const status = exists ? '✅' : '❌';
    console.log(`${status} ${dir}/`);
});

// Vérifier Node modules
console.log('\n📦 Vérification des dépendances:');
try {
    require('express');
    console.log('✅ Express installé');
} catch (err) {
    console.log('❌ Express non trouvé - Exécutez: npm install');
}

try {
    require('mysql2');
    console.log('✅ MySQL2 installé');
} catch (err) {
    console.log('❌ MySQL2 non trouvé - Exécutez: npm install');
}

try {
    require('dotenv');
    console.log('✅ Dotenv installé');
} catch (err) {
    console.log('❌ Dotenv non trouvé - Exécutez: npm install');
}

// Vérifier .env
console.log('\n⚙️  Vérification de .env:');
try {
    require('dotenv').config({ path: path.join(ROOT, '.env'), quiet: true });
    console.log('✅ Fichier .env chargé');
    const secret = process.env.JWT_SECRET || '';
    if (secret.length < 32) {
        console.log('❌ JWT_SECRET absent ou trop court (32 caractères minimum) : le serveur refusera de démarrer');
        allFilesExist = false;
    } else {
        console.log('✅ JWT_SECRET défini');
    }
    const { checkConfig } = require(path.join(ROOT, 'utils', 'configCheck'));
    const { errors, warnings } = checkConfig();
    errors.forEach(e => { console.log(`❌ ${e}`); allFilesExist = false; });
    warnings.forEach(w => console.log(`⚠️  ${w}`));
    if (!errors.length && !warnings.length) console.log('✅ Configuration prête pour la production');
    console.log(`   - PORT: ${process.env.PORT || '4000'}`);
    console.log(`   - DB_HOST: ${process.env.DB_HOST || 'localhost'}`);
    console.log(`   - DB_NAME: ${process.env.DB_NAME || 'school_db'}`);
} catch (err) {
    console.log('⚠️  Fichier .env introuvable - Créez-le à partir de .env.example');
}

console.log('\n' + '='.repeat(50));
if (allFilesExist) {
    console.log('✅ Tout semble être en ordre!');
    console.log('\n📝 Prochaines étapes:');
    console.log('   1. Exécutez: npm install');
    console.log('   2. Vérifiez votre .env (configuration MySQL)');
    console.log('   3. Démarrez le serveur: npm run dev');
} else {
    console.log('⚠️  Certains fichiers ou répertoires sont manquants!');
    console.log('\n   Veuillez vérifier que la migration est complète.');
}
console.log('='.repeat(50) + '\n');

process.exit(allFilesExist ? 0 : 1);
