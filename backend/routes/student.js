import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getLevelsWithProgress, getLevelProgress } from "../utils/progress.js";
import mongoose from "mongoose";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";
const router = Router();
router.get("/levels", requireAuth, requireRole("student"), async (req, res) => {
  res.json(await getLevelsWithProgress(req.user.userId));
});
const studentOnly = [requireAuth, requireRole("student")];
router.get("/levels/:levelId/problems", studentOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "not found" });
  const level = await getLevelProgress(req.user.userId, levelId);
  if (!level) return res.status(404).json({ message: "not found" });
  if (!level.unlocked) return res.status(403).json({ message: "unauthorize" });
  const problems = await Problem.find({ levelId, published: true }).sort({
    order: 1,
  });
  const solved = await Attempt.distinct("problemId", {
    userId: req.user.userId,
    levelId,
    isCorrect: true,
  });
  const solvedIds = new Set(solved.map(String));
  const problemList = problems.map((p) => ({
    id: p._id,
    order: p.order,
    expression: p.expression,
    solved: solvedIds.has(String(p._id)),
  }));
  res.json({ level, problems: problemList });
});
export default router;
