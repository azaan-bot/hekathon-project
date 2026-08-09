const Plan = require("../models/Plan");

exports.getMyPlan = async (req, res) => {
  try {
    const plan = await Plan.findOne({ user: req.user._id });
    if (!plan) {
      return res.status(404).json({ message: "No plan found. Complete onboarding first." });
    }
    res.json(plan);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getAllPlans = async (req, res) => {
  try {
    const plans = await Plan.find().populate("user", "name email").sort("-createdAt");
    res.json(plans);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.flagPlan = async (req, res) => {
  try {
    const plan = await Plan.findByIdAndUpdate(
      req.params.id,
      { isFlagged: true, adminNotes: req.body.notes || "" },
      { new: true }
    );
    if (!plan) return res.status(404).json({ message: "Plan not found" });
    res.json(plan);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
