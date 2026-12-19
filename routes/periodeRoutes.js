const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const periodeController = require("../controllers/periodeControllers");

router.use(isAdmin);

router.get("/all", periodeController.getAllPeriodes);
router.post("/add", periodeController.addPeriode);
router.put("/update/:id", periodeController.updatePeriode);
router.delete("/delete/:id", periodeController.deletePeriode);

module.exports = router;
