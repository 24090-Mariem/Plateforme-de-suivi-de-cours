const express = require("express");
const router = express.Router();
const authControllers = require("../controllers/authControllers");
const { loginLimiter } = require("../middleware/rateLimiter");

router.post("/login", loginLimiter, authControllers.login);
router.post("/logout", authControllers.logout);
router.get("/verify", authControllers.verify);

module.exports = router;
