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
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}
router.get("/levels/:levelId/problems", studentOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await getLevelProgress(req.user.userId, levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  if (!level.unlocked)
    return res
      .status(403)
      .json({ message: "Selesaikan level sebelumnya dulu" });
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
router.get("/problems/:problemId", studentOnly, async (req, res) => {
  const { problemId } = req.params;
  if (!mongoose.isValidObjectId(problemId))
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const problem =
    (await Problem.findOne({ _id: problemId, published: true })) ?? null;
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const level =
    (await getLevelProgress(req.user.userId, problem.levelId)) ?? null;
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  if (!level.unlocked)
    return res
      .status(403)
      .json({ message: "Selesaikan level sebelumnya dulu" });
  const solved = await Attempt.exists({
    userId: req.user.userId,
    problemId,
    isCorrect: true,
  });
  res.json({
    id: problem._id,
    levelId: problem.levelId,
    order: problem.order,
    instruction: problem.instruction,
    expression: problem.expression,
    slotCount: problem.slotCount,
    cards: shuffle(problem.cards.map((c) => ({ key: c.key, text: c.text }))),
    solved: Boolean(solved),
  });
});

router.post("/attempts", studentOnly, async (req, res) => {
  const { problemId, selectedCards } = req.body ?? {};
  if (!mongoose.isValidObjectId(problemId))
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const problem = await Problem.findOne({ _id: problemId, published: true });
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const isValidSelection =
    Array.isArray(selectedCards) &&
    selectedCards.length === problem.slotCount &&
    selectedCards.every((key) => typeof key === "string");
  if (!isValidSelection)
    return res
      .status(400)
      .json({ message: `Pilih tepat ${problem.slotCount} kartu` });
  const levelBefore = await getLevelProgress(req.user.userId, problem.levelId);
  if (!levelBefore) return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });
  if (!levelBefore.unlocked)
    return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });
  const isCorrect = problem.isCorrect(selectedCards);
  await Attempt.create({
    userId: req.user.userId,
    problemId,
    levelId: problem.levelId,
    selectedCards,
    isCorrect,
  });
  const levelAfter = await getLevelProgress(req.user.userId, problem.levelId);
  res.status(201).json({
    isCorrect,
    solvedCount: levelAfter.solvedCount,
    total: levelAfter.total,
    levelCompleted: levelAfter.solvedCount === levelAfter.total,
  });
});
export default router;
