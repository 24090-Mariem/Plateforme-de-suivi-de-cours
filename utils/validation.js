const { AppError } = require('./errors');

const MIN_PASSWORD_LENGTH = 8;
const JOURS = ['Lundi', 'Mardi', 'Mercredi', 'Jeudi', 'Vendredi', 'Samedi'];
const TYPES_SEANCE = ['CM', 'TD', 'TP'];

const isValidEmail = (value) =>
    typeof value === 'string' && value.length <= 150 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());

// Mot de passe : obligatoire à la création, facultatif à la modification (vide = inchangé)
function checkPassword(password, { required }) {
    const empty = password === undefined || password === null || String(password).trim() === '';
    if (empty) {
        if (required) throw new AppError("Le mot de passe est obligatoire.");
        return;
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH || password.length > 128) {
        throw new AppError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères.`);
    }
}

function checkEmail(email) {
    if (!isValidEmail(email)) throw new AppError("Adresse email invalide.");
}

// Liste d'identifiants entiers positifs (ex. étudiants d'un groupe)
function toIdList(value, label) {
    if (value === undefined || value === null) return null;
    if (!Array.isArray(value)) throw new AppError(`${label} : liste attendue.`);
    const ids = value.map(Number);
    if (ids.some(id => !Number.isInteger(id) || id <= 0)) throw new AppError(`${label} : identifiant invalide.`);
    return [...new Set(ids)];
}

module.exports = { MIN_PASSWORD_LENGTH, JOURS, TYPES_SEANCE, isValidEmail, checkPassword, checkEmail, toIdList };
