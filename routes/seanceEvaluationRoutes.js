const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const seanceEvaluationController = require("../controllers/seanceEvaluationController");

// Réservé aux étudiants connectés ; checkIsChef vérifie ensuite qu'ils sont chefs de classe
router.use(authMiddleware, requireRole("etudiant"));

router.get("/semaine/:id_etudiant", seanceEvaluationController.checkIsChef, seanceEvaluationController.getSeancesOfWeek);
router.post("/evaluer", seanceEvaluationController.checkIsChef, seanceEvaluationController.submitEvaluation);
router.get("/stats/:id_etudiant", seanceEvaluationController.checkIsChef, seanceEvaluationController.getStatistics);
router.get("/history/:id_etudiant", seanceEvaluationController.checkIsChef, seanceEvaluationController.getEvaluationHistory);

module.exports = router;
