const db = require("../config/db");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { sendOTP } = require("../utils/mailer");
const { findUserByEmail, getRoleConfig, normalizeEmail, isValidEmail } = require("../utils/users");

const OTP_TTL_MINUTES = 10;
const MIN_PASSWORD_LENGTH = 8;
const GENERIC_SENT = "Si un compte existe avec cet email, un code de vérification a été envoyé.";

const readOtp = (value) => (typeof value === "string" || typeof value === "number") ? String(value).trim() : "";

async function findValidReset(email, otp) {
    if (!/^\d{6}$/.test(otp)) return null;
    const [resets] = await db.query(
        "SELECT * FROM password_resets WHERE email = ? AND expires_at > NOW() ORDER BY id DESC LIMIT 1",
        [email]
    );
    if (resets.length === 0) return null;

    // Comparaison en temps constant
    const expected = Buffer.from(String(resets[0].otp));
    const given = Buffer.from(otp);
    if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
    return resets[0];
}

// 1. Demander réinitialisation (envoyer OTP)
const requestPasswordReset = async (req, res) => {
    const email = normalizeEmail(req.body?.email);

    if (!isValidEmail(email)) {
        return res.status(400).json({ success: false, message: "Adresse email invalide" });
    }

    try {
        const found = await findUserByEmail(email);

        // Réponse identique que le compte existe ou non (on ne révèle pas les emails inscrits)
        if (found) {
            const otp = crypto.randomInt(100000, 1000000).toString();
            const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000);

            await db.query("DELETE FROM password_resets WHERE email = ?", [email]);
            await db.query(
                "INSERT INTO password_resets (email, role, otp, expires_at) VALUES (?, ?, ?, ?)",
                [email, found.config.role, otp, expiresAt]
            );

            try {
                await sendOTP(email, otp);
            } catch (mailError) {
                console.error("Password reset mail error:", mailError.message);
                return res.status(500).json({ success: false, message: "Impossible d'envoyer l'email pour le moment. Réessayez plus tard." });
            }
        }

        res.json({ success: true, message: GENERIC_SENT, email });

    } catch (error) {
        console.error("Password reset request error:", error);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
};

// 2. Vérifier OTP
const verifyOTP = async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const otp = readOtp(req.body?.otp);

    if (!email || !otp) {
        return res.status(400).json({ success: false, message: "Email et code requis" });
    }

    try {
        const reset = await findValidReset(email, otp);
        if (!reset) {
            return res.status(401).json({ success: false, message: "Code incorrect ou expiré" });
        }

        res.json({ success: true, message: "Code vérifié" });

    } catch (error) {
        console.error("OTP verification error:", error);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
};

// 3. Réinitialiser le mot de passe
const resetPassword = async (req, res) => {
    const email = normalizeEmail(req.body?.email);
    const otp = readOtp(req.body?.otp);
    const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
    const confirmPassword = typeof req.body?.confirmPassword === "string" ? req.body.confirmPassword : "";

    if (!email || !otp || !newPassword) {
        return res.status(400).json({ success: false, message: "Champs obligatoires manquants" });
    }

    if (newPassword !== confirmPassword) {
        return res.status(400).json({ success: false, message: "Les mots de passe ne correspondent pas" });
    }

    if (newPassword.length < MIN_PASSWORD_LENGTH || newPassword.length > 128) {
        return res.status(400).json({
            success: false,
            message: `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`
        });
    }

    try {
        const reset = await findValidReset(email, otp);
        if (!reset) {
            return res.status(401).json({ success: false, message: "Code incorrect ou expiré" });
        }

        const config = getRoleConfig(reset.role);
        if (!config) {
            return res.status(400).json({ success: false, message: "Compte invalide" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        await db.query(`UPDATE ${config.table} SET mot_de_passe = ? WHERE email = ?`, [hashedPassword, email]);

        // Le code ne peut servir qu'une fois
        await db.query("DELETE FROM password_resets WHERE email = ?", [email]);

        res.json({
            success: true,
            message: "Mot de passe réinitialisé avec succès",
            redirect: "/Login/index.html"
        });

    } catch (error) {
        console.error("Password reset error:", error);
        res.status(500).json({ success: false, message: "Erreur serveur" });
    }
};

module.exports = { requestPasswordReset, verifyOTP, resetPassword };
