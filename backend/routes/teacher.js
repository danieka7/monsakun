import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import mongoose from "mongoose";
import Level from "../models/Level.js";
import Problem from "../models/Problem.js";

const router = Router();
const teacherOnly = [requireAuth, requireRole("teacher")];
function toLevelResponse(level) {
  return {
    id: level._id,
    number: level.number,
    title: level.title,
    description: level.description,
    grade: level.grade,
  };
}
function respondToSaveError(error, res) {
  if (error.name === "ValidationError")
    return res.status(400).json({ message: error.message });
  else if (error.code === 11000)
    return res.status(409).json({ message: "conflict" });
  throw error;
}
router.get("/levels", teacherOnly, async (req, res) => {
  const levels = await Level.find().sort({ number: 1 });
  const problems = await Problem.find().select("levelId published");
  const levelList = levels.map((level) => {
    const levelProblems = problems.filter(
      (p) => String(p.levelId) === String(level._id),
    );
    return {
      ...toLevelResponse(level),
      totalProblems: levelProblems.length,
      publishedProblems: levelProblems.filter((p) => p.published).length,
    };
  });
  res.json(levelList);
});
router.post("/levels", teacherOnly, async (req, res) => {
  const { number, title, description, grade } = req.body ?? {};
  try {
    const level = await Level.create({ number, title, description, grade });
    return res.status(201).json(toLevelResponse(level));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
router.put("/levels/:levelId", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "not found" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "not found" });
  const { number, title, description, grade } = req.body ?? {};
  try {
    level.set({ number, title, description, grade });
    await level.save();
    return res.json(toLevelResponse(level));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});

export default router;
