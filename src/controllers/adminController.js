const User = require("../models/User");
const Plan = require("../models/Plan");
const ChatLog = require("../models/ChatLog");

exports.getStats = async (req, res) => {
  try {
    const totalUsers = await User.countDocuments({ role: "user" });
    const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const activeUsers = await User.countDocuments({
      role: "user",
      lastLogin: { $gte: oneDayAgo },
    });

    const totalPlans = await Plan.countDocuments();
    const completedPlans = await Plan.countDocuments({ "diet.meals.0": { $exists: true } });
    const planCompletionRate =
      totalPlans > 0 ? Math.round((completedPlans / totalPlans) * 100) : 0;

    const chatLogs = await ChatLog.find();
    const chatbotMessages = chatLogs.reduce((s, c) => s + (c.messages?.length || 0), 0);

    const users = await User.find({ role: "user" });
    const avgFitnessScore =
      users.length > 0
        ? Math.round(users.reduce((s, u) => s + (u.fitnessScore || 50), 0) / users.length)
        : 0;

    const flaggedContent =
      (await Plan.countDocuments({ isFlagged: true })) +
      (await ChatLog.countDocuments({ isFlagged: true }));

    res.json({
      totalUsers,
      activeUsers,
      planCompletionRate,
      chatbotMessages,
      avgFitnessScore,
      flaggedContent,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getUsers = async (req, res) => {
  try {
    const users = await User.find({ role: "user" }).select("-password").sort("-createdAt");
    res.json(users);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.toggleUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    if (user.role === "admin") {
      return res.status(403).json({ message: "Cannot modify admin accounts" });
    }
    user.isActive = !user.isActive;
    await user.save();
    res.json({
      message: `User ${user.isActive ? "activated" : "deactivated"}`,
      user,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getChats = async (req, res) => {
  try {
    const chats = await ChatLog.find()
      .populate("user", "name email")
      .sort("-updatedAt")
      .limit(50);
    res.json(chats);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
