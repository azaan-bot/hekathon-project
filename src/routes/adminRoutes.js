const express = require("express");
const router = express.Router();
const { getStats, getUsers, toggleUser, getChats } = require("../controllers/adminController");
const { protect, admin } = require("../middleware/auth");

router.use(protect, admin);
router.get("/stats", getStats);
router.get("/users", getUsers);
router.patch("/users/:id/toggle", toggleUser);
router.get("/chats", getChats);

module.exports = router;
