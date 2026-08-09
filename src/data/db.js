/**
 * JSON File Database - Data persists across restarts
 */

const fs = require("fs");
const path = require("path");
const bcrypt = require("bcryptjs");
const { v4: uuidv4 } = require("uuid");

const DATA_DIR = path.join(__dirname, "../../data");
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const FILES = {
  users: path.join(DATA_DIR, "users.json"),
  plans: path.join(DATA_DIR, "plans.json"),
  progress: path.join(DATA_DIR, "progress.json"),
  chats: path.join(DATA_DIR, "chats.json"),
};

function read(file) {
  try {
    if (!fs.existsSync(file)) return [];
    return JSON.parse(fs.readFileSync(file, "utf-8"));
  } catch {
    return [];
  }
}

function write(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf-8");
}

function init() {
  const users = read(FILES.users);

  if (!users.find((u) => u.email === "adminfitness@gmail.com")) {
    users.push({
      _id: "admin-001",
      name: "Admin",
      email: "adminfitness@gmail.com",
      password: bcrypt.hashSync("admin123", 10),
      role: "admin",
      goal: null,
      fitnessScore: 90,
      hasCompletedOnboarding: true,
      bodyImages: {},
      bodyAnalysis: null,
      isActive: true,
      lastLogin: null,
      streak: 0,
      supabaseId: null,
      createdAt: new Date().toISOString(),
    });
    write(FILES.users, users);
    console.log("✅ Admin: adminfitness@gmail.com / admin123");
  }

  if (!fs.existsSync(FILES.plans)) write(FILES.plans, []);
  if (!fs.existsSync(FILES.progress)) write(FILES.progress, []);
  if (!fs.existsSync(FILES.chats)) write(FILES.chats, []);
}

const Users = {
  findAll: () => read(FILES.users),
  findByEmail: (email) =>
    read(FILES.users).find((u) => u.email.toLowerCase() === email.toLowerCase()),
  findById: (id) => read(FILES.users).find((u) => u._id === id),
  findBySupabaseId: (sid) =>
    read(FILES.users).find((u) => u.supabaseId === sid),
  create: (data) => {
    const users = read(FILES.users);
    const user = {
      _id: uuidv4(),
      role: "user",
      fitnessScore: 50,
      hasCompletedOnboarding: false,
      bodyImages: {},
      bodyAnalysis: null,
      isActive: true,
      lastLogin: null,
      streak: 0,
      supabaseId: null,
      createdAt: new Date().toISOString(),
      ...data,
    };
    users.push(user);
    write(FILES.users, users);
    return user;
  },
  update: (id, updates) => {
    const users = read(FILES.users);
    const idx = users.findIndex((u) => u._id === id);
    if (idx === -1) return null;
    users[idx] = { ...users[idx], ...updates };
    write(FILES.users, users);
    return users[idx];
  },
};

const Plans = {
  findByUser: (userId) => read(FILES.plans).find((p) => p.user === userId),
  findAll: () => read(FILES.plans),
  createOrUpdate: (userId, data) => {
    const plans = read(FILES.plans);
    const idx = plans.findIndex((p) => p.user === userId);
    const plan = {
      _id: idx !== -1 ? plans[idx]._id : uuidv4(),
      user: userId,
      isAIGenerated: true,
      isFlagged: false,
      createdAt: idx !== -1 ? plans[idx].createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      ...data,
    };
    if (idx !== -1) plans[idx] = plan;
    else plans.push(plan);
    write(FILES.plans, plans);
    return plan;
  },
  flag: (id, notes) => {
    const plans = read(FILES.plans);
    const idx = plans.findIndex((p) => p._id === id);
    if (idx === -1) return null;
    plans[idx].isFlagged = true;
    plans[idx].adminNotes = notes || "";
    write(FILES.plans, plans);
    return plans[idx];
  },
};

const Progress = {
  findByUserAndDate: (userId, dateStr) =>
    read(FILES.progress).find((p) => p.user === userId && p.date.startsWith(dateStr)),
  findByUserThisWeek: (userId) => {
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    weekStart.setHours(0, 0, 0, 0);
    return read(FILES.progress).filter(
      (p) => p.user === userId && new Date(p.date) >= weekStart && p.workoutCompleted
    );
  },
  createOrUpdate: (userId, data) => {
    const all = read(FILES.progress);
    const today = new Date().toISOString().split("T")[0];
    const idx = all.findIndex((p) => p.user === userId && p.date.startsWith(today));
    const entry = {
      _id: idx !== -1 ? all[idx]._id : uuidv4(),
      user: userId,
      date: new Date().toISOString(),
      ...data,
    };
    if (idx !== -1) all[idx] = entry;
    else all.push(entry);
    write(FILES.progress, all);
    return entry;
  },
};

const Chats = {
  findByUser: (userId) => read(FILES.chats).find((c) => c.user === userId),
  findAll: () => read(FILES.chats),
  addMessage: (userId, userMsg, botReply) => {
    const all = read(FILES.chats);
    let chat = all.find((c) => c.user === userId);
    if (!chat) {
      chat = { _id: uuidv4(), user: userId, messages: [], isFlagged: false };
      all.push(chat);
    }
    chat.messages.push(
      { role: "user", content: userMsg, timestamp: new Date().toISOString() },
      { role: "assistant", content: botReply, timestamp: new Date().toISOString() }
    );
    if (chat.messages.length > 50) chat.messages = chat.messages.slice(-50);
    write(FILES.chats, all);
    return chat;
  },
};

module.exports = { init, Users, Plans, Progress, Chats };
