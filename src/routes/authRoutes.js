const express = require("express");
const router = express.Router();
const { register, login, getMe, syncSupabase } = require("../controllers/authController");
const { protect } = require("../middleware/auth");

router.post("/register", register);
router.post("/login", login);
router.post("/sync-supabase", syncSupabase);
router.get("/me", protect, getMe);

module.exports = router;
