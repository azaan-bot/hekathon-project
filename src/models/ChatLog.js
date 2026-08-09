const mongoose = require("mongoose");

const chatLogSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    messages: [
      {
        role: { type: String, enum: ["user", "assistant"] },
        content: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    isFlagged: { type: Boolean, default: false },
  },
  { timestamps: true }
);

module.exports = mongoose.model("ChatLog", chatLogSchema);
