const db = require("../config/db");

// Tables des utilisateurs. Les noms viennent de cette liste fixe, jamais de l'utilisateur.
const ROLES = [
    { role: "professeur", table: "professeur", idField: "id_professeur" },
    { role: "etudiant", table: "etudiant", idField: "id_etudiant" },
    { role: "administrateur", table: "administrateur", idField: "id_admin" }
];

const getRoleConfig = (role) => ROLES.find(r => r.role === role) || null;

// Cherche un compte par email dans les trois tables
async function findUserByEmail(email) {
    for (const config of ROLES) {
        const [rows] = await db.query(`SELECT * FROM ${config.table} WHERE email = ? LIMIT 1`, [email]);
        if (rows.length > 0) {
            return { user: rows[0], config };
        }
    }
    return null;
}

const normalizeEmail = (value) => (typeof value === "string" ? value.trim().toLowerCase() : "");
const isValidEmail = (value) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) && value.length <= 150;

module.exports = { ROLES, getRoleConfig, findUserByEmail, normalizeEmail, isValidEmail };
