const { AppError } = require("../utils/errors");

// Refuse la suppression d'un élément encore utilisé dans l'emploi du temps
async function assertNotScheduled(conn, column, id, label) {
    const [[{ n }]] = await conn.query(`SELECT COUNT(*) AS n FROM emploi_seance WHERE ${column} = ?`, [id]);
    if (Number(n) > 0) {
        throw new AppError(`Suppression impossible : ${label} est utilisé(e) dans ${n} séance(s) de l'emploi du temps.`, 409);
    }
}

module.exports = { assertNotScheduled };
