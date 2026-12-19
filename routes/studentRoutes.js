const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const studentCtrl = require("../controllers/studentControllers");

router.post("/add", isAdmin, studentCtrl.createStudent);
router.get("/all", isAdmin, studentCtrl.getAllStudents);
router.delete("/delete/:id", isAdmin, studentCtrl.deleteStudent);
router.put("/update/:id", isAdmin, studentCtrl.updateStudent);

// Groupes d'un étudiant : l'administrateur ou l'étudiant lui-même (vérifié dans le contrôleur)
router.get("/groups/:id", isAuthenticated, studentCtrl.getStudentGroups);

module.exports = router;
