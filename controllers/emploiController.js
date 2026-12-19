const db = require('../config/db');

exports.getEmploiGroupe = async (req, res) => {
    const id_groupe = req.params.id;

    const sql = `
    SELECT e.*, m.nom AS matiere,
           p.nom AS professeur,
           s.nom_salle AS salle
    FROM emploi_seance e
    JOIN matiere m ON e.code_matiere = m.code
    JOIN professeur p ON e.id_professeur = p.id_professeur
    JOIN salle s ON e.id_salle = s.id_salle
    WHERE e.id_groupe = ?
    `;

    try {
        const [rows] = await db.query(sql, [id_groupe]);
        res.json({ success: true, data: rows });
    } catch (err) {
        console.error('Erreur getEmploiGroupe:', err);
        res.status(500).json({ success: false, message: 'Erreur serveur' });
    }
};
