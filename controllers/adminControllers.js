const Admin = require("../models/adminModels");
const ApiResponse = require("../middleware/responseHandler");
const { AppError } = require("../utils/errors");
const { checkEmail, checkPassword } = require("../utils/validation");

function readAdmin(body, { creating }) {
    const data = {
        nom: typeof body?.nom === "string" ? body.nom.trim() : "",
        email: typeof body?.email === "string" ? body.email.trim().toLowerCase() : "",
        mot_de_passe: body?.mot_de_passe
    };
    if (!data.nom || !data.email) throw new AppError("Nom et email sont obligatoires.");
    checkEmail(data.email);
    checkPassword(data.mot_de_passe, { required: creating });
    return data;
}

exports.getAllAdmins = async (req, res) => {
    try {
        ApiResponse.success(res, await Admin.getAll());
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la récupération des administrateurs");
    }
};

exports.addAdmin = async (req, res) => {
    try {
        const result = await Admin.create(readAdmin(req.body, { creating: true }));
        ApiResponse.success(res, { id_admin: result.insertId }, "Administrateur ajouté avec succès", 201);
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de l'ajout de l'administrateur");
    }
};

exports.updateAdmin = async (req, res) => {
    try {
        const result = await Admin.update(req.params.id, readAdmin(req.body, { creating: false }));
        if (result.affectedRows === 0) return ApiResponse.error(res, "Administrateur introuvable.", 404);
        ApiResponse.success(res, null, "Administrateur mis à jour avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la mise à jour de l'administrateur");
    }
};

exports.deleteAdmin = async (req, res) => {
    try {
        if (Number(req.params.id) === Number(req.user.id)) {
            throw new AppError("Vous ne pouvez pas supprimer votre propre compte.");
        }
        if (await Admin.countAll() <= 1) {
            throw new AppError("Suppression impossible : au moins un administrateur doit rester actif.");
        }
        const result = await Admin.delete(req.params.id);
        if (result.affectedRows === 0) return ApiResponse.error(res, "Administrateur introuvable.", 404);
        ApiResponse.success(res, null, "Administrateur supprimé avec succès");
    } catch (err) {
        ApiResponse.fromError(res, err, "Erreur lors de la suppression de l'administrateur");
    }
};
