const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const groupCtrl = require("../controllers/groupControllers");

// Lecture : tout utilisateur connecté (les étudiants en ont besoin pour le menu et les évaluations)
router.get("/all", isAuthenticated, groupCtrl.getAllGroups);

// Gestion des groupes : administrateurs
router.post("/add", isAdmin, groupCtrl.addOrUpdateGroupWithStudents);
router.put("/update/:id", isAdmin, groupCtrl.addOrUpdateGroupWithStudents);
router.delete("/delete/:id", isAdmin, groupCtrl.deleteGroup);
router.get("/students/without-group", isAdmin, groupCtrl.getStudentsWithoutGroup);
router.get("/students/with-group", isAdmin, groupCtrl.getStudentsWithGroup);

module.exports = router;
