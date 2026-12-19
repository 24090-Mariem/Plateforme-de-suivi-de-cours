const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const matieresController = require("../controllers/matiereControllers");

router.use(isAdmin);

router.post("/add", matieresController.addMatiere);
router.get("/all", matieresController.getAllMatieres);
router.put("/update/:id", matieresController.updateMatiere);
router.delete("/delete/:id", matieresController.deleteMatiere);

module.exports = router;
