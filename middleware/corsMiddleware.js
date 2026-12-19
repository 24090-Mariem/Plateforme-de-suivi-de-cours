// Middleware CORS Configuration
// CORS_ORIGIN : liste d'origines séparées par des virgules (ex: https://pis3.example.com).
// Non défini : seules les requêtes de même origine sont acceptées (le frontend est servi par Express).
const cors = require('cors');

const raw = (process.env.CORS_ORIGIN || '').trim();
const allowAll = raw === '*';
const origins = raw && !allowAll ? raw.split(',').map(o => o.trim()).filter(Boolean) : [];

const corsOptions = {
    origin: allowAll ? '*' : (origins.length ? origins : false),
    credentials: !allowAll,
    optionsSuccessStatus: 200,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization']
};

if (allowAll && process.env.NODE_ENV === 'production') {
    console.warn("ATTENTION : CORS_ORIGIN='*' en production. Indiquez plutôt l'adresse exacte du site.");
}

module.exports = cors(corsOptions);
