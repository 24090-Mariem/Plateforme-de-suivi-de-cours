const mysql = require("mysql2/promise");
require("dotenv").config({ quiet: true });
const { connectionOptions } = require("./dbOptions");

const db = mysql.createPool({
    ...connectionOptions(),
    database: process.env.DB_NAME || "school_db",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
});

// Test connection
(async () => {
    try {
        const connection = await db.getConnection();
        console.log("Connecté à la DB MySQL (Pool) !");
        connection.release();
    } catch (err) {
        console.error("Erreur DB:", err.message);
    }
})();

// Exécute fn(connexion) dans une transaction : tout est validé, ou tout est annulé.
// (Les tables doivent être en InnoDB : voir npm run migrate-db.)
db.withTransaction = async (fn) => {
    const connection = await db.getConnection();
    try {
        await connection.beginTransaction();
        const result = await fn(connection);
        await connection.commit();
        return result;
    } catch (err) {
        await connection.rollback().catch(() => {});
        throw err;
    } finally {
        connection.release();
    }
};
module.exports = db;
