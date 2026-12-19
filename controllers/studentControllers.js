const Student = require("../models/studentModels");
const ApiResponse = require("../middleware/responseHandler");
const { AppError } = require("../utils/errors");
const { checkEmail, checkPassword, toIdList } = require("../utils/validation");

function readStudent(body, { creating }) {
    const text = (v) => (typeof v === "string" ? v.trim() : "");
    const data = {
        matricule: text(body?.matricule),
        nom: text(body?.nom),
        email: text(body?.email).toLowerCase(),
        departement: text(body?.departement),
        niveau: text(body?.niveau),
        mot_de_passe: body?.mot_de_passe,
        groupes: toIdList(body?.groupes, "Groupes") || []
    };
    if (!data.matricule || !data.nom || !data.email) throw new AppError("Champs obligatoires manquants.");
    checkEmail(data.email);
    checkPassword(data.mot_de_passe, { required: creating });
    return data;
}

exports.createStudent = async (req, res) => {
    try {
        const result = await Student.create(readStudent(req.body, { creating: true }));
        ApiResponse.success(res, { id_etudiant: result.insertId }, "Étudiant ajouté avec succès", 201);
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la création de l'étudiant");
    }
};

exports.getAllStudents = async (req, res) => {
    try {
        ApiResponse.success(res, await Student.getAll());
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des étudiants");
    }
};

exports.deleteStudent = async (req, res) => {
    try {
        const result = await Student.delete(req.params.id);
        if (result.affectedRows === 0) return ApiResponse.error(res, "Étudiant introuvable.", 404);
        ApiResponse.success(res, null, "Étudiant supprimé avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la suppression de l'étudiant");
    }
};

exports.updateStudent = async (req, res) => {
    try {
        const result = await Student.update(req.params.id, readStudent(req.body, { creating: false }));
        if (result.affectedRows === 0) return ApiResponse.error(res, "Étudiant introuvable.", 404);
        ApiResponse.success(res, null, "Étudiant mis à jour avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la mise à jour de l'étudiant");
    }
};

exports.getStudentGroups = async (req, res) => {
    try {
        const id_etudiant = req.params.id;

        // Un étudiant ne peut consulter que ses propres groupes
        if (req.user.role === "etudiant" && Number(req.user.id) !== Number(id_etudiant)) {
            return ApiResponse.error(res, "Accès refusé", 403);
        }
        if (!["etudiant", "administrateur"].includes(req.user.role)) {
            return ApiResponse.error(res, "Accès refusé", 403);
        }

        ApiResponse.success(res, await Student.getGroups(id_etudiant));
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des groupes de l'étudiant");
    }
};
