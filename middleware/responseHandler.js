const { toHttpError } = require("../utils/errors");

const ApiResponse = {
    success: (res, data, message = "Success", status = 200) => {
        return res.status(status).json({
            success: true,
            message,
            data
        });
    },
    error: (res, message = "Internal Server Error", status = 500, errors = null) => {
        return res.status(status).json({
            success: false,
            message,
            errors
        });
    },
    // Réponse à partir d'une erreur attrapée : message clair pour les erreurs connues,
    // message générique (fallback) sinon. Les détails techniques restent dans les logs.
    fromError: (res, err, fallback = "Erreur serveur") => {
        const { status, message } = toHttpError(err, fallback);
        if (status >= 500) console.error(err);
        return res.status(status).json({ success: false, message, errors: null });
    }
};

module.exports = ApiResponse;
