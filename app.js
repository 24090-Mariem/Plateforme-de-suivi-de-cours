const express = require("express");
const helmet = require("helmet");
const morgan = require("morgan");
const path = require("path");
require("dotenv").config({ quiet: true });

// Le secret JWT est obligatoire : sans lui, n'importe qui pourrait signer un token.
if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    console.error("ERREUR : JWT_SECRET est absent ou trop court (32 caractères minimum). Voir .env.example.");
    process.exit(1);
}

// Configuration dangereuse : refus de démarrer en production, simple avertissement sinon.
{
    const { checkConfig } = require("./utils/configCheck");
    const { errors, warnings } = checkConfig();
    warnings.forEach(w => console.warn(`ATTENTION : ${w}`));
    if (errors.length) {
        errors.forEach(e => console.error(`ERREUR (production) : ${e}`));
        process.exit(1);
    }
}

const corsMiddleware = require("./middleware/corsMiddleware");
const { apiLimiter } = require("./middleware/rateLimiter");

const app = express();
const isProduction = process.env.NODE_ENV === "production";

// Derrière un reverse proxy (Nginx, Docker, hébergeur), pour que l'IP réelle soit utilisée par le rate limiter.
if (process.env.TRUST_PROXY) {
    app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
}

app.use(helmet({
    contentSecurityPolicy: {
        directives: {
            defaultSrc: ["'self'"],
            // Les pages utilisent des <script> et des onclick inline : 'unsafe-inline' reste nécessaire.
            scriptSrc: ["'self'", "'unsafe-inline'", "https://cdn.jsdelivr.net"],
            scriptSrcAttr: ["'unsafe-inline'"],
            styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
            fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
            imgSrc: ["'self'", "data:"],
            connectSrc: ["'self'"],
            upgradeInsecureRequests: isProduction ? [] : null
        }
    }
}));
app.use(morgan(isProduction ? "combined" : "dev"));
app.use(express.json({ limit: "100kb" }));
app.use(corsMiddleware);

// Frontend statique
app.use(express.static(path.join(__dirname, "views")));
app.get("/", (req, res) => res.redirect("/Login/index.html"));

// IMPORT ROUTES
const studentRoutes = require("./routes/studentRoutes");
const groupRoutes = require("./routes/groupRoutes");
const profRoutes = require("./routes/profRoutes");
const periodeRoutes = require("./routes/periodeRoutes");
const salleRoutes = require("./routes/salleRoutes");
const tableauxRoutes = require("./routes/tableauxRoutes");
const authRoutes = require("./routes/authRoutes");
const passwordResetRoutes = require("./routes/passwordResetRoutes");
const semaineRoutes = require("./routes/semaineRoutes");
const matiereRoutes = require("./routes/matiereRoutes");
const emploiRoutes = require("./routes/emploiRoutes");
const seanceRoutes = require("./routes/seanceRoutes");
const emploiAPIRoutes = require("./routes/emploiAPIRoutes");
const seanceEvaluationRoutes = require("./routes/seanceEvaluationRoutes");
const progressionRoutes = require("./routes/progressionRoutes");
const adminRoutes = require("./routes/adminRoutes");

// Limite globale du nombre de requêtes sur l'API
const apiPrefixes = ["/groupes", "/profs", "/students", "/periodes", "/salles", "/tableaux",
    "/matieres", "/auth", "/password", "/semaines", "/emploi", "/api", "/admins"];
app.use(apiPrefixes, apiLimiter);

// USE ROUTES
app.use("/groupes", groupRoutes);
app.use("/profs", profRoutes);
app.use("/students", studentRoutes);
app.use("/periodes", periodeRoutes);
app.use("/salles", salleRoutes);
app.use("/tableaux", tableauxRoutes);
app.use("/matieres", matiereRoutes);
app.use("/auth", authRoutes);
app.use("/password", passwordResetRoutes);
app.use("/semaines", semaineRoutes);
app.use("/emploi", emploiRoutes);
app.use("/api/seance", seanceRoutes);
app.use("/api/emploi", emploiAPIRoutes);
app.use("/api/seances-evaluation", seanceEvaluationRoutes);
app.use("/api/progression", progressionRoutes);
app.use("/admins", adminRoutes);

// 404 en JSON pour l'API
app.use(apiPrefixes, (req, res) => {
    res.status(404).json({ success: false, message: "Route introuvable" });
});

// Centralized Error Handling Middleware
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
    console.error(err.stack);
    const status = err.status || err.statusCode || 500;
    res.status(status).json({
        success: false,
        message: status === 500 ? "Erreur serveur" : err.message,
        error: process.env.NODE_ENV === "development" ? err.message : undefined
    });
});

if (require.main === module) {
    const PORT = process.env.PORT || 4000;
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;
