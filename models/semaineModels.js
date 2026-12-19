const db = require('../config/db');
const SeanceEvaluation = require('./seanceEvaluationModel');
const { AppError } = require('../utils/errors');

const Semaine = {
    getAll: async () => {
        const [rows] = await db.query('SELECT * FROM semaines ORDER BY date_debut DESC');
        return rows;
    },

    getActive: async () => {
        const [rows] = await db.query('SELECT * FROM semaines WHERE is_active = 1 LIMIT 1');
        return rows[0] || null;
    },

    add: async (data) => {
        if (!data.numSemaine || !data.date_debut || !data.date_fin) {
            throw new AppError('Numéro, date de début et date de fin sont obligatoires.');
        }
        if (String(data.date_fin) < String(data.date_debut)) {
            throw new AppError('La date de fin doit être après la date de début.');
        }
        const [result] = await db.query(
            'INSERT INTO semaines (numSemaine, date_debut, date_fin, is_active) VALUES (?, ?, ?, ?)',
            [data.numSemaine, data.date_debut, data.date_fin, data.is_active ? 1 : 0]);
        return result;
    },

    // Une seule semaine active à la fois
    activate: async (id) => {
        return db.withTransaction(async (conn) => {
            const [[week]] = await conn.query('SELECT id FROM semaines WHERE id = ? FOR UPDATE', [id]);
            if (!week) throw new AppError('Semaine introuvable.', 404);
            await conn.query('UPDATE semaines SET is_active = 0');
            const [result] = await conn.query('UPDATE semaines SET is_active = 1 WHERE id = ?', [id]);
            return result;
        });
    },

    // Supprime la semaine et ses séances ; les séances déjà effectuées sont retirées des compteurs de progression
    delete: async (id) => {
        return db.withTransaction(async (conn) => {
            const [done] = await conn.query(`
                SELECT es.id_seance, es.type_seance
                FROM emploi_seance es
                JOIN seance_evaluation se ON se.id_seance = es.id_seance AND se.status = 'effectuee'
                WHERE es.id_semaine = ?`, [id]);
            for (const s of done) {
                await SeanceEvaluation.adjustRealise(conn, s.id_seance, s.type_seance, -1).catch((e) => {
                    if (!(e instanceof AppError)) throw e;
                });
            }
            await conn.query(
                'DELETE se FROM seance_evaluation se JOIN emploi_seance es ON es.id_seance = se.id_seance WHERE es.id_semaine = ?', [id]);
            await conn.query('DELETE FROM emploi_seance WHERE id_semaine = ?', [id]);
            const [result] = await conn.query('DELETE FROM semaines WHERE id = ?', [id]);
            return result;
        });
    }
};

module.exports = Semaine;
