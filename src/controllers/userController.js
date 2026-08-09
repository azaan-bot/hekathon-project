const User = require("../models/User");
const Plan = require("../models/Plan");
const Progress = require("../models/Progress");
const { generateFitnessPlan } = require("../services/gemini");

exports.onboarding = async (req, res) => {
  try {
    const { goal } = req.body;
    const selectedGoal = goal || "maintenance";
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: "User not found" });

    const bodyImages = {};
    if (req.files) {
      if (req.files.front) bodyImages.front = req.files.front[0].path;
      if (req.files.back) bodyImages.back = req.files.back[0].path;
      if (req.files.left) bodyImages.left = req.files.left[0].path;
      if (req.files.right) bodyImages.right = req.files.right[0].path;
    }

    const planData = await generateFitnessPlan(selectedGoal, user.name);

    user.goal = selectedGoal;
    user.hasCompletedOnboarding = true;
    user.bodyImages = bodyImages;
    user.bodyAnalysis = {
      estimatedBMI: +(22 + Math.random() * 6).toFixed(1),
      postureNotes: "Body photos received. AI plan generated based on your goal.",
    };
    user.fitnessScore = Math.floor(60 + Math.random() * 25);
    await user.save();

    await Plan.findOneAndUpdate(
      { user: user._id },
      {
        user: user._id,
        goal: selectedGoal,
        diet: planData.diet,
        workout: planData.workout,
        isAIGenerated: true,
      },
      { upsert: true, new: true }
    );

    res.json({
      message: "Onboarding completed — AI plan generated",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        goal: user.goal,
        fitnessScore: user.fitnessScore,
        hasCompletedOnboarding: true,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};

exports.getDashboard = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const plan = await Plan.findOne({ user: req.user._id });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayProgress = await Progress.findOne({
      user: req.user._id,
      date: { $gte: today },
    });

    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    const weekWorkouts = await Progress.countDocuments({
      user: req.user._id,
      date: { $gte: weekStart },
      workoutCompleted: true,
    });

    res.json({
      fitnessScore: user?.fitnessScore || 50,
      streak: user?.streak || 0,
      todayCalories: todayProgress?.caloriesConsumed || 0,
      calorieGoal: plan?.diet?.dailyCalories || 2200,
      waterGlasses: todayProgress?.waterGlasses || 0,
      workoutsThisWeek: weekWorkouts,
      goal: user?.goal || "not_set",
      hasPlan: !!plan,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
