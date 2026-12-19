const EmploiSeance = require("../models/tableauxModels");
const SeanceService = require("../services/seanceService");
const ApiResponse = require("../middleware/responseHandler");

// Page Séances : le formulaire envoie des noms (groupe, professeur, matière, salle)
async function readByNames(body) {
    const { nom_groupe, nom_professeur, nom_matiere, nom_salle, id_periode, jour, id_semaine, type_seance } = body || {};
    if (!nom_groupe || !nom_professeur || !nom_matiere || !nom_salle || !id_periode || !jour || !id_semaine || !type_seance) {
        return null;
    }
    const ids = await SeanceService.resolveNames({ nom_groupe, nom_professeur, nom_matiere, nom_salle });
    return { ...ids, id_periode, jour, id_semaine, type_seance };
}

// Ajouter une séance
exports.addSeance = async (req, res) => {
    try {
        const seance = await readByNames(req.body);
        if (!seance) return ApiResponse.error(res, "Veuillez remplir tous les champs.", 400);

        const id = await SeanceService.create(seance);
        ApiResponse.success(res, { id_seance: id }, "Séance ajoutée avec succès !", 201);
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de l'ajout de la séance");
    }
};

// Récupérer les séances (filtre facultatif par semaine)
exports.getSeances = async (req, res) => {
    try {
        const rows = await EmploiSeance.getAllWithNames(req.query.id_semaine);
        ApiResponse.success(res, Array.isArray(rows) ? rows : []);
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des séances");
    }
};

// Supprimer une séance
exports.deleteSeance = async (req, res) => {
    try {
        const result = await EmploiSeance.delete(req.params.id);
        if (result.affectedRows === 0) {
            return ApiResponse.error(res, "Séance non trouvée.", 404);
        }
        ApiResponse.success(res, null, "Séance supprimée avec succès !");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la suppression de la séance");
    }
};

// Modifier une séance
exports.updateSeance = async (req, res) => {
    try {
        const seance = await readByNames(req.body);
        if (!seance) return ApiResponse.error(res, "Veuillez remplir tous les champs.", 400);

        await SeanceService.update(req.params.id, seance);
        ApiResponse.success(res, null, "Séance mise à jour avec succès !");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la mise à jour de la séance");
    }
};
