const express = require("express");
const router = express.Router();
const { isAdmin, isAuthenticated, authMiddleware, requireRole } = require("../middleware/authMiddleware");
const teacherCtrl = require("../controllers/profControllers");

router.use(isAdmin);

router.post("/add", teacherCtrl.addTeacher);
router.get("/all", teacherCtrl.getAllTeachers);
router.delete("/delete/:id", teacherCtrl.deleteTeacher);
router.put("/update/:id", teacherCtrl.updateTeacher);

module.exports = router;
