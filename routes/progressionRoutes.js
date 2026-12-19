const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const progressionController = require("../controllers/progressionController");

router.get("/dashboard", isAuthenticated, progressionController.getDashboard);

module.exports = router;
