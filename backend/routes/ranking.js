// Endpoint peringkat siswa. Dipasang di /api/ranking oleh backend/index.js,
// dipanggil oleh frontend/src/pages/Ranking.jsx
import { Router } from "express";
import { requireAuth } from "../middleware/auth.js"; // pemeriksa token
import User from "../models/User.js"; // collection users
import Problem from "../models/Problem.js"; // collection problems
import Attempt from "../models/Attempt.js"; // collection attempts

const router = Router();
// jumlah siswa paling banyak yang ditampilkan
const RANKING_LIMIT = 20;

// GET /api/ranking atau /api/ranking?className=4A: 20 siswa teratas, boleh dibuka siswa maupun guru
router.get("/", requireAuth, async (req, res) => {
  // className dari alamat harus satu teks; ?className=a&className=b menghasilkan array, jadi ditolak
  const { className } = req.query;
  if (className !== undefined && typeof className !== "string")
    return res.status(400).json({ message: "Nama kelas tidak valid" });
  // semua siswa, atau hanya satu kelas kalau className diisi
  const studentFilter = { role: "student" };
  if (className) {
    studentFilter.className = className;
  }
  // id siswa yang ikut peringkat dan id soal yang sudah terbit
  const studentIds = await User.distinct("_id", studentFilter);
  const publishedIds = await Problem.distinct("_id", { published: true });
  // hitung peringkat di database, setiap tahap memakai hasil tahap sebelumnya
  const ranking = await Attempt.aggregate([
    // 1. ambil jawaban milik siswa terpilih pada soal yang terbit
    {
      $match: { userId: { $in: studentIds }, problemId: { $in: publishedIds } },
    },
    // 2. kelompokkan per siswa: soal yang benar (tanpa duplikat) dan jumlah percobaan
    {
      $group: {
        _id: "$userId",
        solved: { $addToSet: { $cond: ["$isCorrect", "$problemId", null] } }, // jawaban salah dicatat sebagai null
        tries: { $sum: 1 },
      },
    },
    // 3. hitung jumlah soal benar, null dari jawaban salah dibuang dulu
    {
      $project: {
        solvedCount: { $size: { $setDifference: ["$solved", [null]] } },
        tries: 1,
      },
    },
    // 4. siswa yang belum punya jawaban benar tidak ikut
    { $match: { solvedCount: { $gt: 0 } } },
    // 5. soal benar terbanyak di atas; kalau sama, percobaan paling sedikit menang
    { $sort: { solvedCount: -1, tries: 1, _id: 1 } },
    // 6. ambil 20 teratas
    { $limit: RANKING_LIMIT },
    // 7. gabungkan dengan collection users untuk mengambil nama dan kelas
    {
      $lookup: {
        from: "users",
        localField: "_id",
        foreignField: "_id",
        as: "user",
      },
    },
    // 8. hasil gabungan berupa array berisi satu user, ubah jadi objek
    { $unwind: "$user" },
    // 9. pilih field yang dikirim ke frontend
    {
      $project: {
        _id: 0,
        userId: "$_id",
        name: "$user.name",
        className: "$user.className",
        solvedCount: 1,
        tries: 1,
      },
    },
  ]);
  // tambahkan nomor peringkat mulai dari 1
  res.json(ranking.map((row, index) => ({ rank: index + 1, ...row })));
});

// dipakai di backend/index.js
export default router;
