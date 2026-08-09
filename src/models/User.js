const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    goal: {
      type: String,
      enum: ["weight_loss", "muscle_gain", "maintenance", "weight_gain", null],
      default: null,
    },
    fitnessScore: { type: Number, default: 50 },
    hasCompletedOnboarding: { type: Boolean, default: false },
    bodyImages: {
      front: String,
      back: String,
      left: String,
      right: String,
    },
    bodyAnalysis: {
      estimatedBMI: Number,
      postureNotes: String,
    },
    isActive: { type: Boolean, default: true },
    lastLogin: Date,
    streak: { type: Number, default: 0 },
    supabaseId: { type: String, default: null },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 10);
  next();
});

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password);
};

module.exports = mongoose.model("User", userSchema);
