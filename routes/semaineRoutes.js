const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const semaineCtrl = require("../controllers/semaineControllers");

router.get("/all", isAdmin, semaineCtrl.getAllWeeks);
router.get("/active", isAuthenticated, semaineCtrl.getActiveWeek);
router.post("/add", isAdmin, semaineCtrl.addWeek);
router.put("/activate/:id", isAdmin, semaineCtrl.activateWeek);
router.delete("/delete/:id", isAdmin, semaineCtrl.deleteWeek);

module.exports = router;
