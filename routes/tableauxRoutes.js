const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const emploiSeanceCtrl = require("../controllers/tableauxControllers");

router.get("/all", isAuthenticated, emploiSeanceCtrl.getSeances);
router.post("/add", isAdmin, emploiSeanceCtrl.addSeance);
router.delete("/delete/:id", isAdmin, emploiSeanceCtrl.deleteSeance);
router.put("/update/:id", isAdmin, emploiSeanceCtrl.updateSeance);

module.exports = router;
