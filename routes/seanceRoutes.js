const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const seanceController = require("../controllers/seanceController");

router.use(isAdmin);

router.get("/seance-data", seanceController.getSeanceData);
router.post("/seance", seanceController.addSeance);
router.put("/seance/:id", seanceController.updateSeance);

module.exports = router;
