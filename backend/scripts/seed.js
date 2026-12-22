// Memasukkan data awal level dan soal ke database.
// Jalankan dari folder backend: npm run seed (perintahnya di backend/package.json)
// Aman dijalankan berulang: data yang sudah ada diperbarui, bukan digandakan.
// Buat akun guru dulu lewat scripts/createTeacher.js, karena soal butuh pembuat.
import mongoose from "mongoose";
import dns from "node:dns";
import User from "../models/User.js"; // collection users
import Level from "../models/Level.js"; // collection levels
import Problems from "../models/Problem.js"; // collection problems
import Levels from "../seed/Levels.js"; // isi level dan soal, dari backend/seed/Levels.js

// DNS publik supaya alamat Atlas bisa ditemukan, sama seperti di backend/index.js
dns.setServers(["1.1.1.1", "8.8.8.8"]);
await mongoose.connect(process.env.MONGODB_URI); // MONGODB_URI dari backend/.env
// guru pertama yang ditemukan dicatat sebagai pembuat soal
const teacher = await User.findOne({ role: "teacher" });
// pisahkan daftar soal dari data levelnya, karena disimpan di collection berbeda
for (const { problems, ...levelData } of Levels) {
  // pakai level dengan nomor yang sama kalau sudah ada, kalau belum buat baru
  const level =
    (await Level.findOne({ number: levelData.number })) ?? new Level();
  level.set(levelData);
  await level.save();
  // simpan semua soal milik level ini
  for (const problemData of problems) {
    // pakai soal dengan nomor yang sama di level ini kalau sudah ada, kalau belum buat baru
    const problem =
      (await Problems.findOne({
        levelId: level.id,
        order: problemData.order,
      })) ?? new Problems();
    problem.set({
      ...problemData,
      levelId: level._id,
      instruction: `Buatlah soal cerita yang dapat diselesaikan dengan ${problemData.expression}`, // teks tugas dibuat otomatis dari ekspresi
      createdBy: teacher._id,
      published: true, // soal awal langsung terbit
    });
    await problem.save();
  }
}
// tutup koneksi supaya program selesai
await mongoose.disconnect();
