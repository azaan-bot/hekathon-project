const mongoose = require("mongoose");

const progressSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    date: { type: Date, default: Date.now },
    waterGlasses: { type: Number, default: 0 },
    sleepHours: { type: Number, default: 0 },
    workoutCompleted: { type: Boolean, default: false },
    meals: {
      breakfast: { type: Boolean, default: false },
      lunch: { type: Boolean, default: false },
      snack: { type: Boolean, default: false },
      dinner: { type: Boolean, default: false },
    },
    caloriesConsumed: { type: Number, default: 0 },
    notes: String,
  },
  { timestamps: true }
);

progressSchema.index({ user: 1, date: 1 });

module.exports = mongoose.model("Progress", progressSchema);
