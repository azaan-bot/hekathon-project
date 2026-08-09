const express = require("express");
const router = express.Router();
const { getMyPlan, getAllPlans, flagPlan } = require("../controllers/planController");
const { protect, admin } = require("../middleware/auth");

router.get("/my", protect, getMyPlan);
router.get("/", protect, admin, getAllPlans);
router.patch("/:id/flag", protect, admin, flagPlan);

module.exports = router;
