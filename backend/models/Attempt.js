import mongoose from "mongoose";

// Satu dokumen untuk setiap kali siswa menekan "Periksa".
// Progres siswa dan ranking dihitung dari collection ini, tidak disimpan terpisah.
const attemptSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    problemId: { type: mongoose.Schema.Types.ObjectId, ref: "Problem", required: true },
    // Disalin dari soal agar query progres per level tidak perlu join ke problems.
    levelId: { type: mongoose.Schema.Types.ObjectId, ref: "Level", required: true },
    selectedCards: { type: [String], required: true }, // urutan key kartu yang dipilih siswa
    isCorrect: { type: Boolean, required: true }, // dihitung di server, bukan dikirim oleh klien
  },
  { timestamps: { createdAt: true, updatedAt: false } } // attempt tidak pernah diubah, cukup createdAt
);

attemptSchema.index({ userId: 1, problemId: 1 }); // progres siswa per soal
attemptSchema.index({ isCorrect: 1, userId: 1 }); // ranking

export default mongoose.model("Attempt", attemptSchema);
