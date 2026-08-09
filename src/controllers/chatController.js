const ChatLog = require("../models/ChatLog");
const Plan = require("../models/Plan");
const User = require("../models/User");
const { chatWithCoach } = require("../services/gemini");

exports.chat = async (req, res) => {
  try {
    const { message } = req.body;
    if (!message?.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    const user = await User.findById(req.user._id);
    const plan = await Plan.findOne({ user: req.user._id });

    const reply = await chatWithCoach(message.trim(), {
      name: user?.name,
      goal: user?.goal,
      fitnessScore: user?.fitnessScore,
      plan,
    });

    let chatLog = await ChatLog.findOne({ user: req.user._id });
    if (!chatLog) {
      chatLog = await ChatLog.create({ user: req.user._id, messages: [] });
    }
    chatLog.messages.push(
      { role: "user", content: message.trim() },
      { role: "assistant", content: reply }
    );
    if (chatLog.messages.length > 50) {
      chatLog.messages = chatLog.messages.slice(-50);
    }
    await chatLog.save();

    res.json({ reply });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: error.message });
  }
};
