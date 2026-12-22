// Endpoint guru: kelola level dan soal, pantau siswa, dan ringkasan dashboard.
// Dipasang di /api/teacher oleh backend/index.js
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js"; // pemeriksa token dan peran
import mongoose from "mongoose";
import Level from "../models/Level.js"; // collection levels
import Problem from "../models/Problem.js"; // collection problems
import Attempt from "../models/Attempt.js"; // collection attempts
import User from "../models/User.js"; // collection users
import { getLevelsWithProgress } from "../utils/progress.js"; // penghitung progres siswa

const router = Router();
// penjaga semua endpoint di file ini: harus login dan berperan guru
const teacherOnly = [requireAuth, requireRole("teacher")];
// batas riwayat jawaban yang dikirim dalam satu request
const MAX_ATTEMPTS_PER_REQUEST = 200;
// data level yang dikirim ke frontend
function toLevelResponse(level) {
  return {
    id: level._id,
    number: level.number,
    title: level.title,
    description: level.description,
    grade: level.grade,
  };
}
// mengubah error saat menyimpan level atau soal menjadi balasan yang bisa dibaca frontend
function respondToSaveError(error, res) {
  // melanggar aturan di backend/models/Level.js atau Problem.js
  if (error.name === "ValidationError") {
    // satu pesan per aturan, ditampilkan oleh frontend/src/pages/TeacherProblemForm.jsx
    const errors = Object.values(error.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
    return res.status(400).json({ errors, message: "Data tidak valid" });
  // 11000 = data unik sudah ada: nomor level, atau nomor soal di level yang sama
  } else if (error.code === 11000)
    return res.status(409).json({ message: "Nomor sudah dipakai" });
  throw error; // error lain diteruskan ke penangkap error di backend/index.js
}
// data soal ringkas untuk tabel di frontend/src/pages/TeacherProblems.jsx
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
// data soal lengkap dengan kartu dan kunci jawaban, untuk frontend/src/pages/TeacherProblemForm.jsx
function toProblemDetail(problem) {
  return {
    ...toProblemSummary(problem),
    cards: problem.cards,
    answers: problem.answers,
  };
}
// mengambil hanya field soal yang boleh diisi guru, supaya levelId, createdBy, dan published tidak ikut diubah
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
// mencari soal; null kalau bentuk id salah atau soalnya tidak ada
async function findProblemById(problemId) {
  if (!mongoose.isValidObjectId(problemId)) return null;
  return Problem.findById(problemId);
}
// data siswa yang dikirim ke frontend (tanpa passwordHash)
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
// menghitung ringkasan satu siswa dari semua percobaan
// attempts harus sudah urut terbaru dulu, karena lastAttemptAt diambil dari elemen pertama
function summarizeAttempt(studentId, attempts, publishedIds) {
  // percobaan milik siswa ini saja
  const studentAttempts = attempts.filter(
    (a) => String(a.userId) === String(studentId),
  );
  // id soal yang pernah dijawab benar, tanpa duplikat
  const solvedIds = new Set(
    studentAttempts.filter((a) => a.isCorrect).map((a) => String(a.problemId)),
  );
  // soal yang sudah ditarik guru tidak ikut dihitung
  const solvedCount = [...solvedIds].filter((id) =>
    publishedIds.has(id),
  ).length;
  return {
    solvedCount,
    attemptCount: studentAttempts.length,
    lastAttemptAt: studentAttempts[0]?.createdAt ?? null,
  };
}
// mencari siswa; null kalau bentuk id salah, tidak ada, atau user itu bukan siswa
async function findStudentById(userId) {
  if (!mongoose.isValidObjectId(userId)) return null;
  return User.findOne({ _id: userId, role: "student" }).select(
    "name username grade className createdAt",
  );
}
// GET /api/teacher/levels/:levelId/problems: semua soal satu level, termasuk draf
// dipakai frontend/src/pages/TeacherProblems.jsx dan TeacherProblemForm.jsx
router.get("/levels/:levelId/problems", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  const problems = await Problem.find({ levelId }).sort({ order: 1 });
  res.json(problems.map(toProblemSummary));
});
// GET /api/teacher/levels: semua level beserta jumlah soal dan jumlah yang terbit
// dipakai frontend/src/pages/TeacherDashboard.jsx, TeacherLevels.jsx, TeacherProblems.jsx, TeacherProblemForm.jsx
router.get("/levels", teacherOnly, async (req, res) => {
  const levels = await Level.find().sort({ number: 1 });
  const problems = await Problem.find().select("levelId published");
  // hitung soal tiap level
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
// GET /api/teacher/problems/:problemId: satu soal lengkap, untuk form ubah soal
router.get("/problems/:problemId", teacherOnly, async (req, res) => {
  const { problemId } = req.params;
  if (!mongoose.isValidObjectId(problemId))
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const problem = await Problem.findById(problemId);
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  res.json(toProblemDetail(problem));
});
// GET /api/teacher/students: daftar siswa dan ringkasan progresnya, bisa difilter ?className=4A
// dipakai frontend/src/pages/TeacherDashboard.jsx dan TeacherStudents.jsx
router.get("/students", teacherOnly, async (req, res) => {
  const { className } = req.query;
  if (className !== undefined && typeof className !== "string")
    return res
      .status(400)
      .json({ message: "Parameter className harus berupa satu teks" });
  // semua siswa, atau hanya satu kelas kalau className diisi
  const filter = { role: "student" };
  if (className) filter.className = className;
  const students = await User.find(filter)
    .select("name username grade className createdAt")
    .sort({ name: 1 });
  const studentIds = students.map((s) => s._id);
  // id semua soal yang terbit, untuk total soal dan menghitung soal selesai
  const publishedProblems = await Problem.find({ published: true }).select(
    "_id",
  );
  const publishedIds = new Set(publishedProblems.map((p) => String(p._id)));
  // percobaan semua siswa di atas, terbaru dulu (dibutuhkan summarizeAttempt)
  const attempts = await Attempt.find({ userId: { $in: studentIds } })
    .select("userId problemId isCorrect createdAt")
    .sort({ createdAt: -1 });
  // gabungkan data siswa dengan ringkasannya
  res.json(
    students.map((student) => ({
      ...toStudentSummary(student),
      totalProblems: publishedIds.size,
      ...summarizeAttempt(student._id, attempts, publishedIds),
    })),
  );
});
// GET /api/teacher/students/:userId: profil dan progres per level satu siswa
// dipakai frontend/src/pages/TeacherStudentDetail.jsx
router.get("/students/:userId", teacherOnly, async (req, res) => {
  const { userId } = req.params;
  const student = await findStudentById(userId);
  if (!student)
    return res.status(404).json({ message: "Siswa tidak ditemukan" });
  // fungsi yang sama dengan beranda siswa, dari backend/utils/progress.js
  const levels = await getLevelsWithProgress(student._id);
  res.json({ student: toStudentSummary(student), levels });
});
// GET /api/teacher/students/:userId/attempts: riwayat jawaban siswa, terbaru dulu
// dipakai frontend/src/pages/TeacherStudentDetail.jsx
router.get("/students/:userId/attempts", teacherOnly, async (req, res) => {
  const { userId } = req.params;
  const student = await findStudentById(userId);
  if (!student)
    return res.status(404).json({ message: "Siswa tidak ditemukan" });
  const attempts = await Attempt.find({ userId: student._id })
    .sort({ createdAt: -1 })
    .limit(MAX_ATTEMPTS_PER_REQUEST)
    .populate("problemId", "order expression"); // ganti id soal dengan nomor dan ekspresinya, dari backend/models/Problem.js
  // problemId bernilai null kalau soalnya sudah dihapus, jadi dipakai ?. dan ?? null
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
// GET /api/teacher/summary: angka ringkasan untuk frontend/src/pages/TeacherDashboard.jsx
router.get("/summary", teacherOnly, async (req, res) => {
  const [
    studentCount,
    levelCount,
    problemCount,
    publishedProblemCount,
    attemptCount,
    correctAttemptCount,
  // semua hitungan dijalankan bersamaan; urutannya sama dengan nama variabel di atas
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
// POST /api/teacher/levels/:levelId/problems: buat soal baru
// dipanggil dari frontend/src/pages/TeacherProblemForm.jsx
router.post("/levels/:levelId/problems", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  try {
    // published tidak diisi, jadi soal baru selalu draf (default di backend/models/Problem.js)
    const problem = await Problem.create({
      ...pickProblemField(req.body),
      levelId,
      createdBy: req.user.userId, // guru yang sedang login, dari token
    });
    return res.status(201).json(toProblemDetail(problem));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
// POST /api/teacher/levels: buat level baru. dipanggil dari frontend/src/pages/TeacherLevels.jsx
router.post("/levels", teacherOnly, async (req, res) => {
  const { number, title, description, grade } = req.body ?? {};
  try {
    const level = await Level.create({ number, title, description, grade });
    return res.status(201).json(toLevelResponse(level));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
// PUT /api/teacher/levels/:levelId: ubah level. dipanggil dari frontend/src/pages/TeacherLevels.jsx
router.put("/levels/:levelId", teacherOnly, async (req, res) => {
  const { levelId } = req.params;
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  const level = await Level.findById(levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  const { number, title, description, grade } = req.body ?? {};
  try {
    // semua field diganti, jadi frontend harus mengirim keempatnya
    level.set({ number, title, description, grade });
    await level.save();
    return res.json(toLevelResponse(level));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
// PUT /api/teacher/problems/:problemId: ubah soal
// dipanggil dari frontend/src/pages/TeacherProblemForm.jsx
router.put("/problems/:problemId", teacherOnly, async (req, res) => {
  try {
    const { problemId } = req.params;
    const problem = await findProblemById(problemId);
    if (!problem)
      return res.status(404).json({ message: "Soal tidak ditemukan" });
    problem.set(pickProblemField(req.body));
    await problem.save(); // save() menjalankan validasi di backend/models/Problem.js
    return res.json(toProblemDetail(problem));
  } catch (error) {
    return respondToSaveError(error, res);
  }
});
// PATCH /api/teacher/problems/:problemId/publish: terbitkan (true) atau tarik (false) soal
// dipanggil dari frontend/src/pages/TeacherProblems.jsx
router.patch("/problems/:problemId/publish", teacherOnly, async (req, res) => {
  const { problemId } = req.params;
  const problem = await findProblemById(problemId);
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const { published } = req.body ?? {};
  // hanya menerima true atau false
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
// DELETE /api/teacher/problems/:problemId: hapus soal
// dipanggil dari frontend/src/pages/TeacherProblems.jsx
router.delete("/problems/:problemId", teacherOnly, async (req, res) => {
  const { problemId } = req.params;
  const problem = await findProblemById(problemId);
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  // soal yang sudah pernah dikerjakan tidak boleh dihapus, supaya riwayat siswa tetap utuh
  const hasAttempt = await Attempt.exists({ problemId });
  if (hasAttempt)
    return res.status(409).json({
      message:
        "Soal sudah dikerjakan siswa, tarik soal (published: false) daripada menghapusnya",
    });
  await problem.deleteOne();
  return res.status(204).end(); // 204 = berhasil tanpa isi balasan
});

// dipakai di backend/index.js
export default router;
