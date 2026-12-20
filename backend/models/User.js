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
    role: { type: String, enum: ["student", "teacher"], default: "student" },
    grade: { type: Number, enum: [4, 5, 6] }, // kelas sekolah, hanya diisi untuk siswa
    className: { type: String, trim: true, uppercase: true }, // contoh "5A", untuk filter ranking dan pantauan guru
  },
  { timestamps: true }, // tambah createdAt dan updatedAt otomatis
);

export default mongoose.model("User", userSchema);
