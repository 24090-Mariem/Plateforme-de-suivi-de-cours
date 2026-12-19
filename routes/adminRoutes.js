const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const adminCtrl = require("../controllers/adminControllers");

// Réservé aux administrateurs
router.use(isAdmin);

router.get("/all", adminCtrl.getAllAdmins);
router.post("/add", adminCtrl.addAdmin);
router.put("/update/:id", adminCtrl.updateAdmin);
router.delete("/delete/:id", adminCtrl.deleteAdmin);

module.exports = router;
