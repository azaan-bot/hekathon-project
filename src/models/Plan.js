const mongoose = require("mongoose");

const planSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    goal: String,
    diet: {
      dailyCalories: Number,
      macros: { protein: Number, carbs: Number, fats: Number },
      meals: [
        {
          name: String,
          calories: Number,
          protein: Number,
          carbs: Number,
          fats: Number,
          time: String,
        },
      ],
    },
    workout: {
      split: String,
      days: [
        {
          day: String,
          focus: String,
          exercises: [
            { name: String, sets: Number, reps: String, rest: String },
          ],
        },
      ],
    },
    isAIGenerated: { type: Boolean, default: true },
    isFlagged: { type: Boolean, default: false },
    adminNotes: String,
  },
  { timestamps: true }
);

module.exports = mongoose.model("Plan", planSchema);
