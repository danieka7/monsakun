// Collection "problems". Diisi oleh backend/scripts/seed.js atau guru lewat backend/routes/teacher.js,
// dibaca siswa lewat backend/routes/student.js
import mongoose from "mongoose";

// Satu kartu kalimat yang bisa dipilih siswa. Disimpan di dalam dokumen soal (embedded).
const cardSchema = new mongoose.Schema(
  {
    key: { type: String, required: true }, // ID kartu di dalam soal, contoh "c1"
    text: { type: String, required: true }, // kalimat yang tampil di kartu
    // existence = kalimat keberadaan, relation = kalimat hubungan/perubahan, question = kalimat pertanyaan.
    type: { type: String, enum: ["existence", "relation", "question"], required: true },
  },
  { _id: false } // kartu cukup dikenali lewat key, tidak perlu _id sendiri
);

// Soal Monsakun: siswa menyusun kartu ke dalam slot sehingga membentuk soal cerita
// yang sesuai dengan `expression`. Sebagian kartu adalah pengecoh.
const problemSchema = new mongoose.Schema(
  {
    levelId: { type: mongoose.Schema.Types.ObjectId, ref: "Level", required: true }, // level pemilik soal, dari backend/models/Level.js
    order: { type: Number, required: true, min: 1, max: 10 }, // nomor soal di dalam level
    instruction: { type: String, required: true }, // tugas untuk siswa
    expression: { type: String, required: true }, // contoh "5 + 3" atau "4 x 3 - 2"
    // jumlah kartu yang harus dipilih siswa, sama dengan panjang tiap jawaban di answers (backend/seed/Levels.js memakai 3 dan 4)
    slotCount: { type: Number, required: true, min: 1 }, // 3 untuk soal satu langkah, 5 untuk dua langkah
    cards: { type: [cardSchema], required: true }, // semua kartu, termasuk pengecoh
    // Tiap elemen adalah satu urutan key kartu yang benar; lebih dari satu = jawaban alternatif.
    answers: { type: [[String]], required: true },
    // createdBy diisi id guru dari backend/models/User.js
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" }, // guru pembuat soal
    published: { type: Boolean, default: false }, // soal draft tidak tampil ke siswa
  },
  { timestamps: true }
);

// Satu level tidak boleh punya dua soal dengan nomor yang sama.
problemSchema.index({ levelId: 1, order: 1 }, { unique: true });

// Validasi sebelum disimpan, agar guru tidak bisa menyimpan soal yang tidak mungkin dijawab.
problemSchema.pre("validate", function () {
  // kumpulan key kartu tanpa duplikat; kalau jumlahnya berkurang berarti ada key ganda
  const keys = new Set(this.cards.map((c) => c.key));
  if (keys.size !== this.cards.length) this.invalidate("cards", "key kartu tidak boleh ganda");
  if (this.answers.length === 0) this.invalidate("answers", "minimal 1 jawaban benar");
  // periksa tiap jawaban: panjangnya sama dengan jumlah slot dan semua key-nya ada di cards
  for (const answer of this.answers) {
    if (answer.length !== this.slotCount) this.invalidate("answers", "panjang jawaban harus sama dengan slotCount");
    if (answer.some((k) => !keys.has(k))) this.invalidate("answers", "jawaban memakai key kartu yang tidak ada");
  }
});

// Pemeriksaan dilakukan di server; `answers` tidak boleh dikirim ke siswa.
// Benar jika urutan kartu pilihan siswa sama persis dengan salah satu jawaban.
// Dipanggil oleh POST /api/attempts di backend/routes/student.js.
problemSchema.methods.isCorrect = function (selected) {
  return this.answers.some((a) => a.length === selected.length && a.every((k, i) => k === selected[i]));
};

// Model "Problem" otomatis memakai collection "problems".
export default mongoose.model("Problem", problemSchema);
