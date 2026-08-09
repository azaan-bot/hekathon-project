require("dotenv").config();
const mongoose = require("mongoose");
const User = require("../models/User");

const seed = async () => {
  try {
    await mongoose.connect(
      process.env.MONGODB_URI || "mongodb://localhost:27017/ai-fitness-coach"
    );
    console.log("Connected to MongoDB");

    const adminExists = await User.findOne({ email: "adminfitness@gmail.com" });
    if (!adminExists) {
      await User.create({
        name: "Admin",
        email: "adminfitness@gmail.com",
        password: "admin123",
        role: "admin",
        hasCompletedOnboarding: true,
        fitnessScore: 90,
      });
      console.log("✅ Admin created: adminfitness@gmail.com / admin123");
    } else {
      console.log("Admin already exists");
    }

    console.log("Seeding complete!");
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

seed();
