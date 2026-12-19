const Teacher = require("../models/profModels");
const ApiResponse = require("../middleware/responseHandler");
const { AppError } = require("../utils/errors");
const { checkEmail, checkPassword, toIdList } = require("../utils/validation");

function readTeacher(body, { creating }) {
    const data = {
        nom: typeof body?.nom === "string" ? body.nom.trim() : "",
        email: typeof body?.email === "string" ? body.email.trim().toLowerCase() : "",
        mot_de_passe: body?.mot_de_passe,
        matieres: toIdList(body?.matieres, "Matières") || []
    };
    if (!data.nom || !data.email) throw new AppError("Champs obligatoires manquants.");
    checkEmail(data.email);
    checkPassword(data.mot_de_passe, { required: creating });
    return data;
}

exports.getAllTeachers = async (req, res) => {
    try {
        const teachers = await Teacher.getAll();
        ApiResponse.success(res, teachers);
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des professeurs");
    }
};

exports.addTeacher = async (req, res) => {
    try {
        const result = await Teacher.create(readTeacher(req.body, { creating: true }));
        ApiResponse.success(res, { id_professeur: result.insertId }, "Professeur ajouté avec succès", 201);
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de l'ajout du professeur");
    }
};

exports.deleteTeacher = async (req, res) => {
    try {
        const result = await Teacher.delete(req.params.id);
        if (result.affectedRows === 0) return ApiResponse.error(res, "Professeur introuvable.", 404);
        ApiResponse.success(res, null, "Professeur supprimé avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la suppression du professeur");
    }
};

exports.updateTeacher = async (req, res) => {
    try {
        await Teacher.update(req.params.id, readTeacher(req.body, { creating: false }));
        ApiResponse.success(res, null, "Professeur mis à jour avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la mise à jour du professeur");
    }
};