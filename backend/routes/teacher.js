import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import mongoose from "mongoose";
import Level from "../models/Level.js";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";
import User from "../models/User.js";
import { getLevelsWithProgress } from "../utils/progress.js";

const router = Router();
const teacherOnly = [requireAuth, requireRole("teacher")];
const MAX_ATTEMPTS_PER_REQUEST = 200;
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
  if (error.name === "ValidationError") {
    const errors = Object.values(error.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ errors, message: "Data tidak valid" });
  } else if (error.code === 11000)
    return res.status(409).json({ message: "Nomor sudah terpakai" });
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
function toStudentSummary(student) {
  return {
    id: student._id,
    name: student.name,
    username: student.username,
    grade: student.grade,
    className: student.className,
    createdAt: student.createdAt,
  };
}
function summarizeAttempt(studentId, attempts, publishedIds) {
  const studentAttempts = attempts.filter(
    (a) => String(a.userId) === String(studentId),
  );
  const solvedIds = new Set(
    studentAttempts.filter((a) => a.isCorrect).map((a) => String(a.problemId)),
  );
  const solvedCount = [...solvedIds].filter((id) =>
    publishedIds.has(id),
  ).length;
  return {
    solvedCount,
    attemptCount: studentAttempts.length,
    lastAttemptAt: studentAttempts[0]?.createdAt ?? null,
  };
}
async function findStudentById(userId) {
  if (!mongoose.isValidObjectId(userId)) return null;
  return User.findOne({ _id: userId, role: "student" }).select(
    "name username grade className createdAt",
  );
}
router.get("/levels/:levelId/problems", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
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
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const problem = await Problem.findById(problemId);
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  res.json(toProblemDetail(problem));
});
router.get("/students", teacherOnly, async (req, res) => {
  const { className } = req.query;
  if (className !== undefined && typeof className !== "string")
    return res
      .status(400)
      .json({ message: "Parameter className harus berupa satu teks" });
  const filter = { role: "student" };
  if (className) filter.className = className;
  const students = await User.find(filter)
    .select("name username grade className createdAt")
    .sort({ name: 1 });
  const studentIds = students.map((s) => s._id);
  const publishedProblems = await Problem.find({ published: true }).select(
    "_id",
  );
  const publishedIds = new Set(publishedProblems.map((p) => String(p._id)));
  const attempts = await Attempt.find({ userId: { $in: studentIds } })
    .select("userId problemId isCorrect createdAt")
    .sort({ createdAt: -1 });
  res.json(
    students.map((student) => ({
      ...toStudentSummary(student),
      totalProblems: publishedIds.size,
      ...summarizeAttempt(student._id, attempts, publishedIds),
    })),
  );
});
router.get("/students/:userId", teacherOnly, async (req, res) => {
  const { userId } = req.params;
  const student = await findStudentById(userId);
  if (!student)
    return res.status(404).json({ message: "Siswa tidak ditemukan" });
  const levels = await getLevelsWithProgress(student._id);
  res.json({ student: toStudentSummary(student), levels });
});
router.get("/students/:userId/attempts", teacherOnly, async (req, res) => {
  const { userId } = req.params;
  const student = await findStudentById(userId);
  if (!student)
    return res.status(404).json({ message: "Siswa tidak ditemukan" });
  const attempts = await Attempt.find({ userId: student._id })
    .sort({ createdAt: -1 })
    .limit(MAX_ATTEMPTS_PER_REQUEST)
    .populate("problemId", "order expression");
  const attemptList = attempts.map((attempt) => ({
    id: attempt._id,
    levelId: attempt.levelId,
    problemId: attempt.problemId?._id ?? null,
    order: attempt.problemId?.order ?? null,
    expression: attempt.problemId?.expression ?? null,
    selectedCards: attempt.selectedCards,
    isCorrect: attempt.isCorrect,
    createdAt: attempt.createdAt,
  }));
  res.json(attemptList);
});
router.get("/summary", teacherOnly, async (req, res) => {
  const [
    studentCount,
    levelCount,
    problemCount,
    publishedProblemCount,
    attemptCount,
    correctAttemptCount,
  ] = await Promise.all([
    User.countDocuments({ role: "student" }),
    Level.countDocuments(),
    Problem.countDocuments(),
    Problem.countDocuments({ published: true }),
    Attempt.countDocuments(),
    Attempt.countDocuments({ isCorrect: true }),
  ]);
  res.json({
    studentCount,
    levelCount,
    problemCount,
    publishedProblemCount,
    attemptCount,
    correctAttemptCount,
  });
});
router.post("/levels/:levelId/problems", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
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
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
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
    if (!problem)
      return res.status(404).json({ message: "Soal tidak ditemukan" });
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
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const { published } = req.body ?? {};
  if (typeof published !== "boolean")
    return res.status(400).json({ message: "Data tidak valid" });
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
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const hasAttempt = await Attempt.exists({ problemId });
  if (hasAttempt)
    return res.status(409).json({
      message:
        "Soal sudah dikerjakan siswa, tarik soal (published: false) daripada menghapusnya",
    });
  await problem.deleteOne();
  return res.status(204).end();
});

export default router;
