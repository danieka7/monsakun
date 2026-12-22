// Menghitung progres siswa dari collection attempts.
// Dipakai oleh backend/routes/student.js dan backend/routes/teacher.js
import Level from "../models/Level.js"; // collection levels
import Problem from "../models/Problem.js"; // collection problems
import Attempt from "../models/Attempt.js"; // collection attempts

// semua level beserta jumlah soal selesai dan status terbuka/terkunci untuk satu siswa
export async function getLevelsWithProgress(userId) {
  // level urut nomor, soal yang terbit saja
  const levels = await Level.find().sort({ number: 1 });
  const problems = await Problem.find({ published: true }).select("levelId");
  // id soal yang pernah dijawab benar oleh siswa, tanpa duplikat
  const solved = await Attempt.distinct("problemId", {
    userId: userId,
    isCorrect: true,
  });
  // ObjectId diubah ke teks supaya bisa dibandingkan
  const solvedIds = new Set(solved.map(String));
  // level pertama selalu terbuka
  let previousDone = true;
  return levels.map((level) => {
    // soal milik level ini
    const levelProblems = problems.filter(
      (p) => String(level._id) === String(p.levelId),
    );
    const total = levelProblems.length;
    // berapa yang sudah dijawab benar
    const solvedCount = levelProblems.filter((p) =>
      solvedIds.has(String(p._id)),
    ).length;
    // level terbuka kalau level sebelumnya selesai
    const unlocked = previousDone;
    // level tanpa soal tidak dianggap selesai, jadi level setelahnya tetap terkunci
    previousDone = unlocked && total > 0 && solvedCount === total;
    // bentuk data ini dibaca frontend/src/pages/Home.jsx, Level.jsx, dan TeacherStudentDetail.jsx
    return {
      id: level._id,
      number: level.number,
      title: level.title,
      description: level.description,
      grade: level.grade,
      total,
      solvedCount,
      unlocked,
    };
  });
}
// progres satu level saja; null kalau levelnya tidak ada
export async function getLevelProgress(userId, levelId) {
  const levels = await getLevelsWithProgress(userId);
  // id dibandingkan sebagai teks karena bentuknya bisa ObjectId atau string
  return levels.find((level) => String(level.id) === String(levelId)) ?? null;
}
