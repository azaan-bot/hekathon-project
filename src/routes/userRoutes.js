const express = require("express");
const router = express.Router();
const { onboarding, getDashboard } = require("../controllers/userController");
const { protect } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.post(
  "/onboarding",
  protect,
  upload.fields([
    { name: "front", maxCount: 1 },
    { name: "back", maxCount: 1 },
    { name: "left", maxCount: 1 },
    { name: "right", maxCount: 1 },
  ]),
  onboarding
);
router.get("/dashboard", protect, getDashboard);

module.exports = router;
