// Contrôle de la configuration (.env) avant une mise en production.
// Retourne { errors, warnings } : les erreurs empêchent le démarrage en production.

const UNIT_SECONDS = { s: 1, m: 60, h: 3600, d: 86400, w: 604800 };
const MAX_JWT_SECONDS = 24 * 3600;

// "8h" → 28800 ; "3600" → 3600 (secondes, comme jsonwebtoken) ; format inconnu → null
function durationSeconds(value) {
    const match = /^(\d+)\s*([smhdw])?$/i.exec(String(value || '').trim());
    if (!match) return null;
    return Number(match[1]) * UNIT_SECONDS[(match[2] || 's').toLowerCase()];
}

function checkConfig(env = process.env) {
    const errors = [];
    const warnings = [];
    const production = env.NODE_ENV === 'production';

    if ((env.DB_USER || 'root') === 'root') {
        (production ? errors : warnings).push("DB_USER est root : utilisez un compte limité (npm run create-db-user -- --appliquer).");
    }
    if (!env.DB_PASSWORD) {
        (production ? errors : warnings).push('DB_PASSWORD est vide.');
    }
    if ((env.CORS_ORIGIN || '').split(',').map(s => s.trim()).includes('*')) {
        (production ? errors : warnings).push("CORS_ORIGIN=* autorise n'importe quel site : laissez vide ou mettez le domaine exact.");
    }

    const jwtSeconds = durationSeconds(env.JWT_EXPIRE || '1d');
    if (jwtSeconds === null) {
        warnings.push(`JWT_EXPIRE="${env.JWT_EXPIRE}" n'est pas reconnu (exemples : 8h, 30m, 1d).`);
    } else if (jwtSeconds > MAX_JWT_SECONDS) {
        warnings.push(`JWT_EXPIRE=${env.JWT_EXPIRE} est long : 8h est recommandé.`);
    }

    if (production) {
        if (!env.EMAIL_USER || !env.EMAIL_PASSWORD) {
            warnings.push("EMAIL_USER / EMAIL_PASSWORD vides : « mot de passe oublié » n'enverra pas d'e-mail.");
        }
        if (!env.TRUST_PROXY) {
            warnings.push("TRUST_PROXY vide : mettez 1 si l'application est derrière un reverse proxy HTTPS.");
        }
    }
    return { errors, warnings };
}

module.exports = { checkConfig, durationSeconds };
