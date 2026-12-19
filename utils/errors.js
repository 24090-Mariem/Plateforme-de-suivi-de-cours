// Erreur métier : son message peut être montré à l'utilisateur.
class AppError extends Error {
    constructor(message, status = 400) {
        super(message);
        this.name = 'AppError';
        this.status = status;
    }
}

// Messages pour les contraintes d'unicité, selon le nom de l'index MySQL
const DUPLICATE_MESSAGES = {
    uq_creneau_salle: "Cette salle est déjà occupée sur ce créneau.",
    uq_creneau_professeur: "Ce professeur a déjà une séance sur ce créneau.",
    uq_creneau_groupe: "Ce groupe a déjà une séance sur ce créneau.",
    uq_matiere_code: "Ce code de matière existe déjà.",
    uq_semaine_debut: "Une semaine commence déjà à cette date.",
    uq_professeur_matiere: "Cette matière est déjà affectée à ce professeur.",
    unique_seance_eval: "Cette séance a déjà été évaluée.",
    matricule: "Ce matricule existe déjà.",
    email: "Cet email est déjà utilisé."
};

// Traduit une erreur (métier ou MySQL) en { status, message } montrable à l'utilisateur.
function toHttpError(err, fallback = "Erreur serveur") {
    if (err instanceof AppError) return { status: err.status, message: err.message };

    switch (err && err.code) {
        case 'ER_DUP_ENTRY': {
            const key = Object.keys(DUPLICATE_MESSAGES).find(k => String(err.sqlMessage || '').includes(`.${k}'`) || String(err.sqlMessage || '').endsWith(`'${k}'`));
            return { status: 409, message: key ? DUPLICATE_MESSAGES[key] : "Cet élément existe déjà." };
        }
        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
            return { status: 409, message: "Suppression impossible : cet élément est encore utilisé (séances, groupes…)." };
        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
            return { status: 400, message: "Référence invalide : un élément choisi n'existe pas." };
        case 'ER_BAD_NULL_ERROR':
        case 'ER_TRUNCATED_WRONG_VALUE':
        case 'ER_TRUNCATED_WRONG_VALUE_FOR_FIELD':
        case 'WARN_DATA_TRUNCATED':
        case 'ER_DATA_TOO_LONG':
            return { status: 400, message: "Données invalides." };
        default:
            return { status: 500, message: fallback };
    }
}

module.exports = { AppError, toHttpError };
