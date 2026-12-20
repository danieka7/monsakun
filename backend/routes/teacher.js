import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import mongoose from "mongoose";
import Level from "../models/Level.js";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";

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
function toProblemSummary(problem) {
  return {
    id: problem._id,
    levelId: problem.levelId,
    order: problem.order,
    instruction: problem.instruction,
    expression: problem.expression,
    slotCount: problem.slotCount,
    published: problem.published,
  };
}
function toProblemDetail(problem) {
  return {
    ...toProblemSummary(problem),
    cards: problem.cards,
    answers: problem.answers,
  };
}
function pickProblemField(body) {
  const { order, instruction, expression, slotCount, cards, answers } =
    body ?? {};

  return {
    order,
    instruction,
    expression,
    slotCount,
    cards,
    answers,
  };
}
async function findProblemById(problemId) {
  if (!mongoose.isValidObjectId(problemId)) return null;
  return Problem.findById(problemId);
}
router.get("/levels/:levelId/problems", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "not found" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "not found" });
  const problems = await Problem.find({ levelId }).sort({ order: 1 });
  res.json(problems.map(toProblemSummary));
});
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
router.get("/problems/:problemId", teacherOnly, async (req, res) => {
  const { problemId } = req.params;
  if (!mongoose.isValidObjectId(problemId))
    return res.status(404).json({ message: "not found" });
  const problem = await Problem.findById(problemId);
  if (!problem) return res.status(404).json({ message: "not found" });
  res.json(toProblemDetail(problem));
});
router.post("/levels/:levelId/problems", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "not found" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "not found" });
  try {
    const problem = await Problem.create({
      ...pickProblemField(req.body),
      levelId,
      createdBy: req.user.userId,
    });
    return res.status(201).json(toProblemDetail(problem));
  } catch (error) {
    return respondToSaveError(error, res);
  }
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
router.put("/problems/:problemId", teacherOnly, async (req, res) => {
  try {
    const { problemId } = req.params;
    const problem = await findProblemById(problemId);
    if (!problem) return res.status(404).json({ message: "not found" });
    problem.set(pickProblemField(req.body));
    await problem.save();
    return res.json(toProblemDetail(problem));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
router.patch("/problems/:problemId/publish", teacherOnly, async (req, res) => {
  const { problemId } = req.params;
  const problem = await findProblemById(problemId);
  if (!problem) return res.status(404).json({ message: "not found" });
  const { published } = req.body ?? {};
  if (typeof published !== "boolean")
    return res.status(400).json({ message: "bad request" });
  try {
    problem.published = published;
    await problem.save();
    return res.json(toProblemSummary(problem));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
router.delete("/problems/:problemId", teacherOnly, async (req, res) => {
  const { problemId } = req.params;
  const problem = await findProblemById(problemId);
  if (!problem) return res.status(404).json({ message: "not found" });
  const hasAttempt = await Attempt.exists({ problemId });
  if (hasAttempt) return res.status(409).json({ message: "conflict" });
  await problem.deleteOne();
  return res.status(204).end();
});

export default router;
