const db = require("../config/db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { findUserByEmail, normalizeEmail } = require("../utils/users");

const INVALID_CREDENTIALS = "Email ou mot de passe incorrect";

function isBcryptHash(value) {
    if (typeof value !== "string") return false;
    return /^\$2[aby]\$\d{2}\$[./A-Za-z0-9]{53}$/.test(value);
}

const login = async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Email et mot de passe requis" });
    }

    try {
        const found = await findUserByEmail(email);

        // Même message que pour un mauvais mot de passe : on ne révèle pas si l'email existe.
        if (!found) {
            return res.status(401).json({ success: false, message: INVALID_CREDENTIALS });
        }

        const { user, config: matchedConfig } = found;
        let isMatch = false;
        const storedPassword = user.mot_de_passe || "";

        if (isBcryptHash(storedPassword)) {
            isMatch = await bcrypt.compare(password, storedPassword);
        } else if (storedPassword) {
            // Ancien mot de passe en clair : accepté une fois, puis converti en bcrypt.
            isMatch = password === storedPassword;
            if (isMatch) {
                const upgradedHash = await bcrypt.hash(password, 10);
                await db.query(
                    `UPDATE ${matchedConfig.table} SET mot_de_passe = ? WHERE ${matchedConfig.idField} = ?`,
                    [upgradedHash, user[matchedConfig.idField]]
                );
            }
        }

        if (!isMatch) {
            return res.status(401).json({ success: false, message: INVALID_CREDENTIALS });
        }

        const userId = user[matchedConfig.idField];
        let userGroup = null;
        let userGroupId = null;
        let allGroups = [];

        if (matchedConfig.role === "etudiant") {
            const [grpRows] = await db.query(`
                SELECT g.id_groupe, g.nom FROM groupe g
                JOIN etudiant_groupe eg ON g.id_groupe = eg.id_groupe
                WHERE eg.id_etudiant = ?
                ORDER BY g.nom
            `, [userId]);

            if (grpRows.length > 0) {
                allGroups = grpRows;
                userGroupId = grpRows[0].id_groupe;
                userGroup = grpRows[0].nom; // Premier groupe par défaut
            }
        }

        const token = jwt.sign(
            { id: userId, role: matchedConfig.role, nom: user.nom, groupe: userGroup, id_groupe: userGroupId },
            process.env.JWT_SECRET,
            { expiresIn: process.env.JWT_EXPIRE || "1d", algorithm: "HS256" }
        );

        res.json({
            success: true,
            message: "Connexion réussie",
            token,
            user: {
                id: userId,
                id_etudiant: userId,
                nom: user.nom,
                email: user.email,
                role: matchedConfig.role,
                groupe: userGroup,
                id_groupe: userGroupId,
                groupes: allGroups
            }
        });

    } catch (error) {
        console.error("Login Error:", error);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
};

// Avec JWT, la déconnexion se fait côté client (suppression du token).
const logout = async (req, res) => {
    res.json({ success: true, message: "Déconnexion réussie" });
};

const verify = async (req, res) => {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;
    if (!token) {
        return res.status(401).json({ success: false, message: "Token manquant" });
    }

    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
        res.json({ success: true, user: decoded });
    } catch (error) {
        res.status(401).json({ success: false, message: "Token invalide" });
    }
};

module.exports = { login, logout, verify };
