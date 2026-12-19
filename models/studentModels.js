const db = require("../config/db");
const { hashPassword, hasPassword } = require("../utils/password");

const Student = {
    create: async (data) => {
        const hashedPassword = await hashPassword(data.mot_de_passe);
        return db.withTransaction(async (conn) => {
            const [result] = await conn.query(`
                INSERT INTO etudiant (matricule, nom, email, departement, niveau, mot_de_passe)
                VALUES (?, ?, ?, ?, ?, ?)`,
                [data.matricule, data.nom, data.email, data.departement, data.niveau, hashedPassword]);

            if (data.groupes && data.groupes.length) {
                await conn.query(
                    "INSERT INTO etudiant_groupe (id_etudiant, id_groupe) VALUES ?",
                    [data.groupes.map(id_groupe => [result.insertId, id_groupe])]);
            }
            return result;
        });
    },

    getAll: async () => {
        const [rows] = await db.query(`
            SELECT
                e.id_etudiant,
                e.matricule,
                e.nom,
                e.email,
                e.niveau,
                e.departement,
                GROUP_CONCAT(g.nom SEPARATOR ', ') AS groupe
            FROM etudiant e
            LEFT JOIN etudiant_groupe eg ON e.id_etudiant = eg.id_etudiant
            LEFT JOIN groupe g ON eg.id_groupe = g.id_groupe
            GROUP BY e.id_etudiant
            ORDER BY e.nom`);
        return rows;
    },

    // Retire l'étudiant de ses groupes et de son rôle de chef de classe, puis le supprime
    delete: async (id) => {
        return db.withTransaction(async (conn) => {
            await conn.query("DELETE FROM etudiant_groupe WHERE id_etudiant = ?", [id]);
            await conn.query("UPDATE groupe SET id_chef = NULL WHERE id_chef = ?", [id]);
            const [result] = await conn.query("DELETE FROM etudiant WHERE id_etudiant = ?", [id]);
            return result;
        });
    },

    // Le mot de passe n'est modifié que s'il est fourni
    update: async (id, data) => {
        const fields = [data.matricule, data.nom, data.email, data.departement, data.niveau];
        if (hasPassword(data.mot_de_passe)) {
            const [result] = await db.query(`
                UPDATE etudiant
                SET matricule = ?, nom = ?, email = ?, departement = ?, niveau = ?, mot_de_passe = ?
                WHERE id_etudiant = ?`,
                [...fields, await hashPassword(data.mot_de_passe), id]);
            return result;
        }
        const [result] = await db.query(`
            UPDATE etudiant
            SET matricule = ?, nom = ?, email = ?, departement = ?, niveau = ?
            WHERE id_etudiant = ?`,
            [...fields, id]);
        return result;
    },

    getGroups: async (id_etudiant) => {
        const [rows] = await db.query(`
            SELECT g.id_groupe, g.nom
            FROM groupe g
            JOIN etudiant_groupe eg ON g.id_groupe = eg.id_groupe
            WHERE eg.id_etudiant = ?
            ORDER BY g.nom`, [id_etudiant]);
        return rows;
    }
};

module.exports = Student;
