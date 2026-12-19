const db = require("../config/db");
const { AppError } = require("../utils/errors");

const Group = {
    // Créer ou modifier un groupe et, si la liste est fournie, remplacer ses membres (transaction)
    save: async (id, { nom, id_chef, etudiants }) => {
        return db.withTransaction(async (conn) => {
            let groupId = id;

            if (id) {
                const [result] = await conn.query(
                    "UPDATE groupe SET nom = ?, id_chef = ? WHERE id_groupe = ?", [nom, id_chef, id]);
                if (result.affectedRows === 0) throw new AppError("Groupe introuvable.", 404);
            } else {
                const [result] = await conn.query("INSERT INTO groupe (nom, id_chef) VALUES (?, ?)", [nom, id_chef]);
                groupId = result.insertId;
            }

            // etudiants === null : membres inchangés ; [] : groupe vidé
            if (etudiants !== null) {
                if (etudiants.length) {
                    await conn.query(
                        "DELETE FROM etudiant_groupe WHERE id_groupe = ? AND id_etudiant NOT IN (?)", [groupId, etudiants]);
                    await conn.query(
                        "INSERT IGNORE INTO etudiant_groupe (id_etudiant, id_groupe) VALUES ?",
                        [etudiants.map(idEtudiant => [idEtudiant, groupId])]);
                } else {
                    await conn.query("DELETE FROM etudiant_groupe WHERE id_groupe = ?", [groupId]);
                }
            }

            return groupId;
        });
    },

    // Supprimer un groupe : refusé s'il a encore des séances ; ses inscriptions sont retirées
    delete: async (id) => {
        return db.withTransaction(async (conn) => {
            const [[{ n }]] = await conn.query("SELECT COUNT(*) AS n FROM emploi_seance WHERE id_groupe = ?", [id]);
            if (Number(n) > 0) {
                throw new AppError(`Suppression impossible : ce groupe a encore ${n} séance(s) dans l'emploi du temps.`, 409);
            }
            await conn.query("DELETE FROM etudiant_groupe WHERE id_groupe = ?", [id]);
            const [result] = await conn.query("DELETE FROM groupe WHERE id_groupe = ?", [id]);
            return result;
        });
    },

    getAll: async () => {
        const [rows] = await db.query("SELECT id_groupe, nom, id_chef FROM groupe ORDER BY nom");
        return rows;
    },

    // Identifiants, parmi ceux donnés, qui n'existent pas
    findMissingStudents: async (ids) => {
        if (!ids.length) return [];
        const [rows] = await db.query("SELECT id_etudiant FROM etudiant WHERE id_etudiant IN (?)", [ids]);
        const found = new Set(rows.map(r => Number(r.id_etudiant)));
        return ids.filter(id => !found.has(id));
    },

    getStudentsWithoutGroup: async () => {
        const [rows] = await db.query(`
            SELECT e.id_etudiant, e.nom, e.matricule
            FROM etudiant e
            LEFT JOIN etudiant_groupe eg ON e.id_etudiant = eg.id_etudiant
            WHERE eg.id_groupe IS NULL`);
        return rows;
    },

    getStudentsWithGroup: async () => {
        const [rows] = await db.query(`
            SELECT e.id_etudiant, e.nom, e.matricule, eg.id_groupe
            FROM etudiant e
            INNER JOIN etudiant_groupe eg ON e.id_etudiant = eg.id_etudiant`);
        return rows;
    }
};

module.exports = Group;
