const jwt = require("jsonwebtoken");
const User = require("../models/User");

const generateToken = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET || "fallback_secret_change_me", {
    expiresIn: process.env.JWT_EXPIRE || "7d",
  });

const safeUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  goal: user.goal,
  fitnessScore: user.fitnessScore,
  hasCompletedOnboarding: user.hasCompletedOnboarding,
});

exports.register = async (req, res) => {
  try {
    const { name, email, password, supabaseId } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ message: "Please provide all fields" });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: "Password must be at least 6 characters" });
    }
    if (await User.findOne({ email })) {
      return res.status(400).json({ message: "User already exists" });
    }
    const user = await User.create({
      name,
      email: email.toLowerCase(),
      password,
      supabaseId: supabaseId || null,
    });
    res.status(201).json({ token: generateToken(user._id), user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: "Please provide email and password" });
    }
    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid credentials" });
    }
    if (!user.isActive) {
      return res.status(401).json({ message: "Account has been deactivated" });
    }
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });
    res.json({ token: generateToken(user._id), user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.syncSupabase = async (req, res) => {
  try {
    const { supabaseId, email, name } = req.body;
    if (!supabaseId || !email) {
      return res.status(400).json({ message: "supabaseId and email required" });
    }

    let user =
      (await User.findOne({ supabaseId })) ||
      (await User.findOne({ email: email.toLowerCase() }));

    if (user) {
      if (!user.supabaseId) {
        user.supabaseId = supabaseId;
      }
      user.lastLogin = new Date();
      await user.save({ validateBeforeSave: false });
    } else {
      user = await User.create({
        name: name || email.split("@")[0],
        email: email.toLowerCase(),
        password: supabaseId.slice(0, 20) + "Xx1!",
        supabaseId,
      });
    }

    res.json({ token: generateToken(user._id), user: safeUser(user) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

exports.getMe = async (req, res) => {
  res.json({ user: req.user });
};
