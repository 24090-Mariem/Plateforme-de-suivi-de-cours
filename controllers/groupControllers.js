const Group = require("../models/groupModels");
const ApiResponse = require("../middleware/responseHandler");
const { AppError } = require("../utils/errors");
const { toIdList } = require("../utils/validation");

exports.getAllGroups = async (req, res) => {
    try {
        ApiResponse.success(res, await Group.getAll());
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des groupes");
    }
};

// Créer (POST /add) ou modifier (PUT /update/:id) un groupe et ses membres
exports.addOrUpdateGroupWithStudents = async (req, res) => {
    try {
        const nom = typeof req.body?.nom === "string" ? req.body.nom.trim() : "";
        if (!nom) throw new AppError("Le nom du groupe est obligatoire.");

        const etudiants = toIdList(req.body.etudiants, "Étudiants");
        const id_chef = req.body.id_chef ? Number(req.body.id_chef) : null;
        if (id_chef !== null && (!Number.isInteger(id_chef) || id_chef <= 0)) throw new AppError("Chef de classe invalide.");

        const missing = await Group.findMissingStudents([...(etudiants || []), ...(id_chef ? [id_chef] : [])]);
        if (missing.length) throw new AppError(`Étudiant(s) introuvable(s) : ${missing.join(", ")}.`);

        if (id_chef && etudiants && !etudiants.includes(id_chef)) {
            throw new AppError("Le chef doit faire partie du groupe.");
        }

        await Group.save(req.params.id || null, { nom, id_chef, etudiants });

        // Le frontend attend la liste complète des groupes
        ApiResponse.success(res, await Group.getAll(), "Groupe enregistré avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de l'enregistrement du groupe");
    }
};

exports.deleteGroup = async (req, res) => {
    try {
        const result = await Group.delete(req.params.id);
        if (result.affectedRows === 0) return ApiResponse.error(res, "Groupe introuvable.", 404);
        ApiResponse.success(res, null, "Groupe supprimé avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la suppression du groupe");
    }
};

exports.getStudentsWithoutGroup = async (req, res) => {
    try {
        ApiResponse.success(res, await Group.getStudentsWithoutGroup());
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des étudiants sans groupe");
    }
};

exports.getStudentsWithGroup = async (req, res) => {
    try {
        ApiResponse.success(res, await Group.getStudentsWithGroup());
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des étudiants avec groupe");
    }
};
