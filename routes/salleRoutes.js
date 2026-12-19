const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const salleController = require("../controllers/salleControllers");

router.use(isAdmin);

router.post("/add", salleController.addSalle);
router.get("/all", salleController.getSalles);
router.delete("/delete/:id", salleController.deleteSalle);
router.put("/update/:id", salleController.updateSalle);

module.exports = router;
