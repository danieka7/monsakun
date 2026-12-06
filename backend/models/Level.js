import mongoose from "mongoose";

// Level permainan. Tiap level berisi 10 soal (collection problems).
const levelSchema = new mongoose.Schema({
  // Urutan level; level N terbuka jika semua soal level N-1 sudah dijawab benar.
  number: { type: Number, required: true, unique: true, min: 1 },
  title: { type: String, required: true, trim: true }, // contoh "Penjumlahan"
  description: String,
  grade: { type: Number, enum: [4, 5, 6] }, // kelas sasaran
});

export default mongoose.model("Level", levelSchema);
