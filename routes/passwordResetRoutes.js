const express = require("express");
const router = express.Router();
const passwordResetControllers = require("../controllers/passwordResetControllers");
const { otpRequestLimiter, otpVerifyLimiter, otpVerifyByEmailLimiter } = require("../middleware/rateLimiter");

// Demander réinitialisation (envoyer OTP)
router.post("/forgot-password", otpRequestLimiter, passwordResetControllers.requestPasswordReset);

// Vérifier OTP
router.post("/verify-otp", otpVerifyLimiter, otpVerifyByEmailLimiter, passwordResetControllers.verifyOTP);

// Réinitialiser le mot de passe
router.post("/reset-password", otpVerifyLimiter, otpVerifyByEmailLimiter, passwordResetControllers.resetPassword);

module.exports = router;
