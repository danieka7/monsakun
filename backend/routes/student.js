// Endpoint siswa: daftar level, daftar soal, isi soal, dan periksa jawaban.
// Dipasang di /api oleh backend/index.js
import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js"; // pemeriksa token dan peran
import { getLevelsWithProgress, getLevelProgress } from "../utils/progress.js"; // penghitung progres dan status terkunci
import mongoose from "mongoose";
import Problem from "../models/Problem.js"; // collection problems
import Attempt from "../models/Attempt.js"; // collection attempts
const router = Router();
// GET /api/levels: semua level beserta progres siswa. dipakai frontend/src/pages/Home.jsx
router.get("/levels", requireAuth, requireRole("student"), async (req, res) => {
  res.json(await getLevelsWithProgress(req.user.userId));
});
// penjaga endpoint di bawah: harus login dan berperan siswa
const studentOnly = [requireAuth, requireRole("student")];
// mengacak urutan (algoritma Fisher-Yates) pada salinan array, array asli tidak berubah
function shuffle(items) {
  const result = [...items];
  // dari belakang ke depan, tukar elemen ke-i dengan elemen acak di posisi 0 sampai i
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const temp = result[i];
    result[i] = result[j];
    result[j] = temp;
  }
  return result;
}
// GET /api/levels/:levelId/problems: satu level dan daftar soalnya
// dipakai frontend/src/pages/Level.jsx dan Problem.jsx
router.get("/levels/:levelId/problems", studentOnly, async (req, res) => {
  const { levelId } = req.params;
  // id yang bentuknya salah dianggap tidak ditemukan
  if (!mongoose.isValidObjectId(levelId))
    return res.status(404).json({ message: "Level tidak ditemukan" });
  // level terkunci tidak boleh dibuka walau alamatnya diketik langsung
  const level = await getLevelProgress(req.user.userId, levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  if (!level.unlocked)
    return res
      .status(403)
      .json({ message: "Selesaikan level sebelumnya dulu" });
  // hanya soal yang sudah diterbitkan guru, urut nomor
  const problems = await Problem.find({ levelId, published: true }).sort({
    order: 1,
  });
  // id soal di level ini yang pernah dijawab benar oleh siswa
  const solved = await Attempt.distinct("problemId", {
    userId: req.user.userId,
    levelId,
    isCorrect: true,
  });
  // ObjectId diubah ke teks supaya bisa dibandingkan
  const solvedIds = new Set(solved.map(String));
  // data ringkas untuk kartu soal di halaman level
  const problemList = problems.map((p) => ({
    id: p._id,
    order: p.order,
    expression: p.expression,
    solved: solvedIds.has(String(p._id)),
  }));
  res.json({ level, problems: problemList });
});
// GET /api/problems/:problemId: isi satu soal. dipakai frontend/src/pages/Problem.jsx
router.get("/problems/:problemId", studentOnly, async (req, res) => {
  const { problemId } = req.params;
  if (!mongoose.isValidObjectId(problemId))
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  // soal draf dianggap tidak ada untuk siswa
  const problem =
    (await Problem.findOne({ _id: problemId, published: true })) ?? null;
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  // soal di level yang masih terkunci juga ditolak
  const level =
    (await getLevelProgress(req.user.userId, problem.levelId)) ?? null;
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  if (!level.unlocked)
    return res
      .status(403)
      .json({ message: "Selesaikan level sebelumnya dulu" });
  // pernah dijawab benar atau belum
  const solved = await Attempt.exists({
    userId: req.user.userId,
    problemId,
    isCorrect: true,
  });
  // answers dan type kartu tidak dikirim, supaya kunci jawaban tidak terlihat di browser
  res.json({
    id: problem._id,
    levelId: problem.levelId,
    order: problem.order,
    instruction: problem.instruction,
    expression: problem.expression,
    slotCount: problem.slotCount,
    cards: shuffle(problem.cards.map((c) => ({ key: c.key, text: c.text }))), // kartu diacak supaya urutannya tidak membocorkan jawaban
    solved: Boolean(solved),
  });
});

// POST /api/attempts: periksa susunan kartu dan simpan sebagai percobaan
// dipanggil dari tombol "Periksa jawaban" di frontend/src/pages/Problem.jsx
router.post("/attempts", studentOnly, async (req, res) => {
  const { problemId, selectedCards } = req.body ?? {};
  if (!mongoose.isValidObjectId(problemId))
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  const problem = await Problem.findOne({ _id: problemId, published: true });
  if (!problem)
    return res.status(404).json({ message: "Soal tidak ditemukan" });
  // jumlah kartu harus sama dengan jumlah slot dan semuanya berupa key teks
  const isValidSelection =
    Array.isArray(selectedCards) &&
    selectedCards.length === problem.slotCount &&
    selectedCards.every((key) => typeof key === "string");
  if (!isValidSelection)
    return res
      .status(400)
      .json({ message: `Pilih tepat ${problem.slotCount} kartu` });
  // pastikan levelnya sudah terbuka sebelum jawaban disimpan
  const levelBefore = await getLevelProgress(req.user.userId, problem.levelId);
  if (!levelBefore) return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });
  if (!levelBefore.unlocked)
    return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });
  // method isCorrect dari backend/models/Problem.js
  const isCorrect = problem.isCorrect(selectedCards);
  // simpan percobaan, benar maupun salah; dipakai untuk progres dan peringkat
  await Attempt.create({
    userId: req.user.userId,
    problemId,
    levelId: problem.levelId,
    selectedCards,
    isCorrect,
  });
  // hitung ulang progres setelah jawaban disimpan
  const levelAfter = await getLevelProgress(req.user.userId, problem.levelId);
  res.status(201).json({
    isCorrect,
    solvedCount: levelAfter.solvedCount,
    total: levelAfter.total,
    levelCompleted: levelAfter.solvedCount === levelAfter.total, // semua soal di level ini sudah benar
  });
});
// dipakai di backend/index.js
export default router;
