const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const emploiController = require("../controllers/emploiController");

router.get("/groupe/:id", isAdmin, emploiController.getEmploiGroupe);

module.exports = router;
