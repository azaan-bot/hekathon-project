const { GoogleGenerativeAI } = require("@google/generative-ai");

let model = null;

function initGemini() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn("⚠️  GEMINI_API_KEY not set — using fallback plans");
    return false;
  }
  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    console.log("✅ Gemini AI initialized");
    return true;
  } catch (err) {
    console.error("Gemini init error:", err.message);
    return false;
  }
}

async function generateText(prompt) {
  if (!model) throw new Error("Gemini not initialized");
  const result = await model.generateContent(prompt);
  return (await result.response).text();
}

async function generateFitnessPlan(goal, userName = "User") {
  const prompt = `You are an expert fitness and nutrition coach. Create a personalized fitness plan.

User goal: ${goal.replace(/_/g, " ")}
User name: ${userName}

Respond ONLY with valid JSON (no markdown, no extra text):
{
  "diet": {
    "dailyCalories": number,
    "macros": { "protein": number, "carbs": number, "fats": number },
    "meals": [
      { "name": "meal name", "calories": number, "protein": number, "carbs": number, "fats": number, "time": "Breakfast|Lunch|Snack|Dinner" }
    ]
  },
  "workout": {
    "split": "e.g. Push/Pull/Legs",
    "days": [
      {
        "day": "Monday - Focus",
        "focus": "muscle groups",
        "exercises": [
          { "name": "exercise", "sets": number, "reps": "8-10", "rest": "90s" }
        ]
      }
    ]
  }
}

Rules: 4 meals, 3-4 workout days, 4-6 exercises per day, realistic numbers for the goal.`;

  try {
    const text = await generateText(prompt);
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) throw new Error("No JSON");
    return JSON.parse(jsonMatch[0]);
  } catch (err) {
    console.error("Gemini plan failed:", err.message);
    return getFallbackPlan(goal);
  }
}

async function chatWithCoach(message, ctx) {
  const prompt = `You are a friendly AI Fitness Coach. Keep answers short (2-4 sentences), helpful, encouraging.

User: ${ctx.name || "Athlete"}
Goal: ${(ctx.goal || "general fitness").replace(/_/g, " ")}
Fitness Score: ${ctx.fitnessScore || 50}
Calories target: ${ctx.plan?.diet?.dailyCalories || "not set"}
Protein target: ${ctx.plan?.diet?.macros?.protein || "not set"}g
Workout split: ${ctx.plan?.workout?.split || "not set"}

User message: ${message}

Reply as coach. No markdown headers.`;

  try {
    return await generateText(prompt);
  } catch (err) {
    console.error("Gemini chat failed:", err.message);
    return getFallbackChat(message, ctx);
  }
}

function getFallbackPlan(goal) {
  const map = {
    weight_loss: { cal: 1800, p: 140, c: 160, f: 55 },
    muscle_gain: { cal: 2800, p: 180, c: 280, f: 80 },
    maintenance: { cal: 2200, p: 150, c: 220, f: 70 },
    weight_gain: { cal: 3200, p: 170, c: 350, f: 90 },
  };
  const m = map[goal] || map.maintenance;
  return {
    diet: {
      dailyCalories: m.cal,
      macros: { protein: m.p, carbs: m.c, fats: m.f },
      meals: [
        { name: "Oatmeal with Banana & Peanut Butter", calories: Math.round(m.cal * 0.2), protein: 18, carbs: 65, fats: 14, time: "Breakfast" },
        { name: "Grilled Chicken + Brown Rice + Veggies", calories: Math.round(m.cal * 0.3), protein: 45, carbs: 50, fats: 12, time: "Lunch" },
        { name: "Greek Yogurt + Berries + Almonds", calories: Math.round(m.cal * 0.15), protein: 25, carbs: 30, fats: 12, time: "Snack" },
        { name: "Salmon + Sweet Potato + Broccoli", calories: Math.round(m.cal * 0.35), protein: 42, carbs: 45, fats: 22, time: "Dinner" },
      ],
    },
    workout: {
      split: "Push / Pull / Legs",
      days: [
        {
          day: "Monday - Push",
          focus: "Chest, Shoulders, Triceps",
          exercises: [
            { name: "Bench Press", sets: 4, reps: "8-10", rest: "90s" },
            { name: "Overhead Press", sets: 3, reps: "10-12", rest: "75s" },
            { name: "Incline Dumbbell Press", sets: 3, reps: "10-12", rest: "60s" },
            { name: "Lateral Raises", sets: 3, reps: "12-15", rest: "45s" },
            { name: "Tricep Pushdowns", sets: 3, reps: "12-15", rest: "45s" },
          ],
        },
        {
          day: "Wednesday - Pull",
          focus: "Back, Biceps",
          exercises: [
            { name: "Pull-Ups / Lat Pulldown", sets: 4, reps: "8-10", rest: "90s" },
            { name: "Barbell Rows", sets: 3, reps: "8-10", rest: "90s" },
            { name: "Seated Cable Rows", sets: 3, reps: "10-12", rest: "60s" },
            { name: "Face Pulls", sets: 3, reps: "12-15", rest: "45s" },
            { name: "Barbell Curls", sets: 3, reps: "10-12", rest: "45s" },
          ],
        },
        {
          day: "Friday - Legs",
          focus: "Quads, Hamstrings, Glutes",
          exercises: [
            { name: "Squats", sets: 4, reps: "8-10", rest: "120s" },
            { name: "Romanian Deadlifts", sets: 3, reps: "10-12", rest: "90s" },
            { name: "Leg Press", sets: 3, reps: "10-12", rest: "75s" },
            { name: "Leg Curls", sets: 3, reps: "12-15", rest: "60s" },
            { name: "Calf Raises", sets: 4, reps: "15-20", rest: "45s" },
          ],
        },
      ],
    },
  };
}

function getFallbackChat(message, ctx) {
  const lower = message.toLowerCase();
  if (lower.includes("calorie")) {
    return `Aim for around ${ctx.plan?.diet?.dailyCalories || 2200} calories today. Hit ${ctx.plan?.diet?.macros?.protein || 150}g protein!`;
  }
  if (lower.includes("motivat")) {
    return `You've got this, ${ctx.name || "champ"}! Keep going 💪`;
  }
  return `I'm your AI Fitness Coach. Ask about calories, workouts, recovery or motivation. Goal: ${(ctx.goal || "not set").replace(/_/g, " ")}.`;
}

module.exports = { initGemini, generateFitnessPlan, chatWithCoach };
