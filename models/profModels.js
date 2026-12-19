const db = require("../config/db");
const { hashPassword, hasPassword } = require("../utils/password");
const { assertNotScheduled } = require("../services/usage");

// Remplace les matières (lignes matiere_groupe) affectées à un professeur
async function setMatieres(conn, id_professeur, matieres) {
    await conn.query("DELETE FROM professeur_matiere WHERE id_professeur = ?", [id_professeur]);
    if (matieres && matieres.length) {
        await conn.query(
            "INSERT IGNORE INTO professeur_matiere (id_professeur, id_matiere) VALUES ?",
            [matieres.map(id_matiere => [id_professeur, id_matiere])]);
    }
}

const Teacher = {
    create: async (data) => {
        const hashedPassword = await hashPassword(data.mot_de_passe);
        return db.withTransaction(async (conn) => {
            const [result] = await conn.query(
                "INSERT INTO professeur (nom, email, mot_de_passe) VALUES (?, ?, ?)",
                [data.nom, data.email, hashedPassword]);
            await setMatieres(conn, result.insertId, data.matieres);
            return result;
        });
    },

    // Professeurs avec leurs matières
    getAll: async () => {
        const [rows] = await db.query(`
            SELECT
                p.id_professeur,
                p.nom,
                p.email,
                GROUP_CONCAT(CONCAT(mat.nom, '(', mat.code, ')') SEPARATOR ', ') AS matieres
            FROM professeur p
            LEFT JOIN professeur_matiere pm ON p.id_professeur = pm.id_professeur
            LEFT JOIN matiere_groupe mg ON pm.id_matiere = mg.id
            LEFT JOIN matiere mat ON mg.matiere_id = mat.id
            GROUP BY p.id_professeur
            ORDER BY p.nom`);
        return rows;
    },

    // Refusé si le professeur a encore des séances
    delete: async (id) => {
        return db.withTransaction(async (conn) => {
            await assertNotScheduled(conn, "id_professeur", id, "ce professeur");
            await conn.query("DELETE FROM professeur_matiere WHERE id_professeur = ?", [id]);
            const [result] = await conn.query("DELETE FROM professeur WHERE id_professeur = ?", [id]);
            return result;
        });
    },

    // Le mot de passe n'est modifié que s'il est fourni
    update: async (id, data) => {
        const hashedPassword = hasPassword(data.mot_de_passe) ? await hashPassword(data.mot_de_passe) : null;
        return db.withTransaction(async (conn) => {
            const [result] = hashedPassword
                ? await conn.query("UPDATE professeur SET nom = ?, email = ?, mot_de_passe = ? WHERE id_professeur = ?",
                    [data.nom, data.email, hashedPassword, id])
                : await conn.query("UPDATE professeur SET nom = ?, email = ? WHERE id_professeur = ?",
                    [data.nom, data.email, id]);
            await setMatieres(conn, id, data.matieres);
            return result;
        });
    }
};

module.exports = Teacher;
