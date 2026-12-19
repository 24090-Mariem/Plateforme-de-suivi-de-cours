const db = require('../config/db');
const { assertNotScheduled } = require('../services/usage');

const Periode = {
    getAll: async () => {
        const [rows] = await db.query('SELECT * FROM periode ORDER BY heure_debut');
        return rows;
    },

    add: async (data) => {
        const sql = 'INSERT INTO periode (nom, heure_debut, heure_fin) VALUES (?, ?, ?)';
        const [result] = await db.query(sql, [data.nom, data.heure_debut, data.heure_fin]);
        return result;
    },

    update: async (id, data) => {
        const sql = 'UPDATE periode SET nom=?, heure_debut=?, heure_fin=? WHERE id_periode=?';
        const [result] = await db.query(sql, [data.nom, data.heure_debut, data.heure_fin, id]);
        return result;
    },

    delete: async (id) => {
        return db.withTransaction(async (conn) => {
            await assertNotScheduled(conn, 'id_periode', id, 'cette période');
            const [result] = await conn.query('DELETE FROM periode WHERE id_periode = ?', [id]);
            return result;
        });
    }
};

module.exports = Periode;
