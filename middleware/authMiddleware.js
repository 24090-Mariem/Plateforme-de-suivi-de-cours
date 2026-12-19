const jwt = require("jsonwebtoken");

const authMiddleware = (req, res, next) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Authentification requise"
        });
    }

    try {
        req.user = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
        next();
    } catch (error) {
        return res.status(401).json({
            success: false,
            message: "Token invalide ou expiré"
        });
    }
};

const requireRole = (...roles) => {
    const allowed = roles.flat();
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({
                success: false,
                message: "Authentification requise"
            });
        }

        if (!allowed.includes(req.user.role)) {
            return res.status(403).json({
                success: false,
                message: "Accès refusé"
            });
        }

        next();
    };
};

// Raccourcis
const isAdmin = [authMiddleware, requireRole("administrateur")];
const isAuthenticated = [authMiddleware];

module.exports = { authMiddleware, requireRole, isAdmin, isAuthenticated };
