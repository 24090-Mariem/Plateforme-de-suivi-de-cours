const { rateLimit } = require('express-rate-limit');

const message = (text) => ({ success: false, message: text });

// Limite générale de l'API : 300 requêtes / 15 min par IP
const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: message("Trop de requêtes. Réessayez dans quelques minutes.")
});

// Connexion : 10 tentatives / 15 min par IP
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    message: message("Trop de tentatives de connexion. Réessayez dans 15 minutes.")
});

// Demande de code par email : 3 / 15 min par IP
const otpRequestLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 3,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: message("Trop de demandes de code. Réessayez dans 15 minutes.")
});

// Vérification du code : 5 essais / 15 min par IP ET par email
const otpVerifyLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: message("Trop de codes incorrects. Demandez un nouveau code dans 15 minutes.")
});

const otpVerifyByEmailLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 5,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    keyGenerator: (req) => `email:${String(req.body?.email || '').trim().toLowerCase()}`,
    message: message("Trop de codes incorrects. Demandez un nouveau code dans 15 minutes.")
});

module.exports = { apiLimiter, loginLimiter, otpRequestLimiter, otpVerifyLimiter, otpVerifyByEmailLimiter };
