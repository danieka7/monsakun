// Collection "users". Siswa dibuat lewat daftar akun (backend/routes/auth.js),
// guru dibuat lewat backend/scripts/createTeacher.js
import mongoose from "mongoose";

// Akun pengguna: siswa yang mengerjakan soal, atau guru yang membuat soal (admin).
const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // nama tampilan
    // Dipakai untuk login; disimpan huruf kecil agar "Budi" dan "budi" dianggap sama.
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    passwordHash: { type: String, required: true }, // hasil hash bcrypt, jangan simpan password asli
    role: { type: String, enum: ["student", "teacher"], default: "student" }, // peran, diperiksa oleh requireRole di backend/middleware/auth.js
    grade: { type: Number, enum: 4 }, // kelas sekolah, hanya diisi untuk siswa
    className: { type: String, trim: true, uppercase: true }, // contoh "4A", untuk filter ranking dan pantauan guru
  },
  { timestamps: true }, // tambah createdAt dan updatedAt otomatis
);

// Model "User" otomatis memakai collection "users".
export default mongoose.model("User", userSchema);
