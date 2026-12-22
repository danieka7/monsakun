// Collection "levels". Diisi oleh backend/scripts/seed.js atau guru lewat backend/routes/teacher.js,
// dibaca siswa lewat backend/utils/progress.js
import mongoose from "mongoose";

// Level permainan. Tiap level berisi paling banyak 10 soal (collection problems, backend/models/Problem.js).
const levelSchema = new mongoose.Schema({
  // Urutan level; level N terbuka jika semua soal level N-1 sudah dijawab benar.
  number: { type: Number, required: true, unique: true, min: 1 },
  title: { type: String, required: true, trim: true }, // contoh "Penjumlahan"
  description: String, // keterangan singkat, boleh kosong
  grade: { type: Number, enum: 4 }, // kelas sasaran
});

// Model "Level" otomatis memakai collection "levels".
export default mongoose.model("Level", levelSchema);
