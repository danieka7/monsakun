// Collection "attempts": riwayat jawaban siswa.
// Diisi oleh POST /api/attempts (backend/routes/student.js),
// dibaca oleh backend/utils/progress.js, routes/ranking.js, dan routes/teacher.js
import mongoose from "mongoose";

// Satu dokumen untuk setiap kali siswa menekan "Periksa".
// Progres siswa dan ranking dihitung dari collection ini, tidak disimpan terpisah.
const attemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }, // siswa penjawab, dari backend/models/User.js
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true }, // soal yang dijawab, dari backend/models/Problem.js
    // Disalin dari soal agar query progres per level tidak perlu join ke problems.
    levelId: { type: mongoose.Schema.Types.ObjectId, ref: "Level", required: true }, // dari backend/models/Level.js
    selectedCards: { type: [String], required: true }, // urutan key kartu yang dipilih siswa
    isCorrect: { type: Boolean, required: true }, // dihitung di server, bukan dikirim oleh klien
  },
  { timestamps: { createdAt: true, updatedAt: false } } // attempt tidak pernah diubah, cukup createdAt
);

// Index mempercepat query yang sering dipakai.
attemptSchema.index({ userId: 1, problemId: 1 }); // progres siswa per soal
attemptSchema.index({ isCorrect: 1, userId: 1 }); // ranking

// Model "Attempt" otomatis memakai collection "attempts".
export default mongoose.model("Attempt", attemptSchema);
