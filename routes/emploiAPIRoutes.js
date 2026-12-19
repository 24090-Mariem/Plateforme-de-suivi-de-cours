const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const emploiAPIController = require("../controllers/emploiAPIController");

router.get("/groupes", isAdmin, emploiAPIController.getGroupes);
router.get("/professeurs", isAdmin, emploiAPIController.getProfesseurs);
router.get("/data", isAuthenticated, emploiAPIController.getEmploiData);

module.exports = router;
