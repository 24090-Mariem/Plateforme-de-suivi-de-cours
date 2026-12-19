const db = require('../config/db');
const SeanceService = require('../services/seanceService');
const ApiResponse = require('../middleware/responseHandler');

exports.getSeanceData = async (req, res) => {
    const data = {};
    const queries = {
        groupes: 'SELECT * FROM groupe',
        profs: 'SELECT id_professeur, nom, email FROM professeur',
        matieres: 'SELECT * FROM matiere',
        salles: 'SELECT * FROM salle',
        periodes: 'SELECT * FROM periode' ,// <-- toutes les semaines
        semaines: 'SELECT * FROM semaines ORDER BY numSemaine DESC' // <-- toutes les semaines
    };

    try {
        for (const [key, sql] of Object.entries(queries)) {
            const [rows] = await db.query(sql); // <-- version promesse
            data[key] = rows;
        }

        res.json({ success: true, data });
    } catch (err) {
        console.error('Erreur getSeanceData:', err);
        res.status(500).json({ success: false, message: 'Erreur lors du chargement des données' });
    }
};
// Ajouter une séance (formulaire par identifiants)
exports.addSeance = async (req, res) => {
    try {
        const id = await SeanceService.create(req.body || {});
        res.status(201).json({ success: true, message: 'Séance ajoutée avec succès', id_seance: id });
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de l'ajout de la séance");
    }
};

// Modifier une séance
exports.updateSeance = async (req, res) => {
    try {
        await SeanceService.update(req.params.id, req.body || {});
        res.json({ success: true, message: 'Séance modifiée' });
    } catch (err) {
        ApiResponse.fromError(res, err, 'Erreur lors de la modification de la séance');
    }
};
