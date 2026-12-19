const db = require("../config/db");
const SeanceEvaluation = require("./seanceEvaluationModel");
const { AppError } = require("../utils/errors");

// Lecture et suppression des séances. L'ajout et la modification passent par services/seanceService.js.
const EmploiSeance = {
    // Récupérer toutes les séances
    getAllWithNames: async (idSemaine = null) => {

        let sql = `
            SELECT 
                e.id_seance,
                g.nom AS nom_groupe,
                p.id_professeur,
                p.nom AS nom_professeur,
                m.nom AS nom_matiere,
                s.nom_salle AS nom_salle,
                e.id_periode,
                e.jour,
                e.id_semaine,
                e.type_seance
            FROM emploi_seance e
            LEFT JOIN groupe g ON e.id_groupe = g.id_groupe
            LEFT JOIN professeur p ON e.id_professeur = p.id_professeur
            LEFT JOIN matiere m ON e.code_matiere = m.code
            LEFT JOIN salle s ON e.id_salle = s.id_salle
        `;

        const params = [];

        if (idSemaine) {
            sql += " WHERE e.id_semaine = ?";
            params.push(idSemaine);
        }

        const [rows] = await db.query(sql, params);
        return rows;
    },

    // Supprimer une séance : son évaluation est retirée et, si elle était effectuée, le compteur réalisé est corrigé
    delete: async (id) => {
        return db.withTransaction(async (conn) => {
            const [[seance]] = await conn.query('SELECT id_seance, type_seance FROM emploi_seance WHERE id_seance = ? FOR UPDATE', [id]);
            if (!seance) return { affectedRows: 0 };

            const [[evaluation]] = await conn.query("SELECT status FROM seance_evaluation WHERE id_seance = ? LIMIT 1", [id]);
            if (evaluation && evaluation.status === 'effectuee') {
                await SeanceEvaluation.adjustRealise(conn, id, seance.type_seance, -1).catch((e) => {
                    // Matière non configurée pour le groupe : rien à corriger, on supprime quand même
                    if (!(e instanceof AppError)) throw e;
                });
            }

            await conn.query('DELETE FROM seance_evaluation WHERE id_seance = ?', [id]);
            const [result] = await conn.query('DELETE FROM emploi_seance WHERE id_seance = ?', [id]);
            return result;
        });
    }
};

module.exports = EmploiSeance;
