/**
 * Plan building flow:
 * 1) Get existing plan from DB (optional DB-first check)
 * 2) Analyze body images via Gemini vision
 * 3) Generate diet + workout plan with allergies context
 * 4) Persist plan + user profile updates
 */

const { Users, Plans } = require("../data/db");
const { generateFitnessPlan, analyzeBodyImages } = require("./gemini");

function normalizeAllergies(allergies) {
  if (!allergies) return [];
  if (Array.isArray(allergies))
    return allergies.map((a) => a.toString().trim()).filter(Boolean);
  return allergies
    .toString()
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
}

function normalizeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function collectBodyImages(files) {
  const images = {};
  if (!files) return images;
  if (files.front) images.front = files.front[0].path;
  if (files.back) images.back = files.back[0].path;
  if (files.left) images.left = files.left[0].path;
  if (files.right) images.right = files.right[0].path;
  return images;
}

/**
 * Build (or rebuild) a user's plan.
 * Returns { user, plan, bodyAnalysis, fromDB }
 */
async function buildUserPlan(user, inputs = {}) {
  const { goal, allergies, height, weight, age, activityLevel, regenerate } = inputs;
  const selectedGoal = goal || "maintenance";
  const allergyList = normalizeAllergies(allergies);
  const bodyImages = collectBodyImages(inputs.files);

  // 1) DB-first: return existing plan unless regenerating
  const existing = Plans.findByUser(user._id);
  if (existing && regenerate !== true && regenerate !== "true") {
    return { user, plan: existing, bodyAnalysis: existing.bodyAnalysis || null, fromDB: true };
  }

  // 2) AI body analysis from images (Gemini vision)
  const imagePaths = [bodyImages.front, bodyImages.back, bodyImages.left, bodyImages.right].filter(Boolean);
  let bodyAnalysis = null;
  if (imagePaths.length) {
    try {
      bodyAnalysis = await analyzeBodyImages(imagePaths, {
        age: normalizeNumber(age),
        height: normalizeNumber(height),
        weight: normalizeNumber(weight),
        goal: selectedGoal,
      });
      console.log("✅ Body analysis:", bodyAnalysis);
    } catch (err) {
      console.warn("⚠️ Body analysis skipped:", err.message);
    }
  }

  const imageNotes = bodyAnalysis
    ? `Estimated body fat ${bodyAnalysis.estimatedBodyFat}%, fitness level ${bodyAnalysis.fitnessLevel}. Posture: ${bodyAnalysis.postureNotes}. Priority: ${bodyAnalysis.trainingRecommendations}`
    : Object.keys(bodyImages).length
    ? "User provided goal photos, but vision analysis was not available. Adjust plan conservatively."
    : "No body photos were provided.";

  // 3) Generate diet + workout plan via AI (respects allergies + analysis)
  const planData = await generateFitnessPlan(selectedGoal, user.name, allergyList, imageNotes);

  // 4) Persist user profile + plan
  const updatedUser = Users.update(user._id, {
    goal: selectedGoal,
    hasCompletedOnboarding: true,
    allergies: allergyList,
    height: normalizeNumber(height),
    weight: normalizeNumber(weight),
    age: normalizeNumber(age),
    activityLevel: activityLevel || "moderate",
    bodyImages,
    bodyAnalysis:
      bodyAnalysis ||
      (Object.keys(bodyImages).length
        ? {
            estimatedBodyFat: null,
            fitnessLevel: "beginner",
            postureNotes: "Body photos received but vision analysis was not available.",
            trainingRecommendations: "",
          }
        : null),
    fitnessScore: Math.floor(60 + Math.random() * 25),
  });

  const plan = Plans.createOrUpdate(user._id, {
    goal: selectedGoal,
    allergies: allergyList,
    bodyImages,
    bodyAnalysis: updatedUser.bodyAnalysis,
    diet: planData.diet,
    workout: planData.workout,
  });

  return { user: updatedUser, plan, bodyAnalysis, fromDB: false };
}

module.exports = { buildUserPlan, normalizeAllergies };
