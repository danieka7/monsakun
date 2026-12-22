// Membuat akun guru dari terminal, karena guru tidak bisa mendaftar lewat aplikasi.
// Cara pakai (dari folder backend): node --env-file=.env scripts/createTeacher.js <username> <password> "<nama>"
import mongoose from "mongoose";
import dns from "node:dns";
import bcrypt from "bcryptjs";
import User from "../models/User.js"; // collection users, dari backend/models/User.js

// Ambil 3 argumen dari perintah di terminal; dua argumen pertama milik Node jadi dilewati.
const [username, password, name] = process.argv.slice(2);
// Argumen kurang: tampilkan cara pakai lalu berhenti.
if (!username || !password || !name) {
  console.log(
    'Cara pakai: node --env-file=.env scripts/createTeacher.js <username> <password> "<nama>"',
  );
  process.exit(1);
}

// DNS publik supaya alamat Atlas bisa ditemukan, sama seperti di backend/index.js
dns.setServers(["1.1.1.1", "8.8.8.8"]);
await mongoose.connect(process.env.MONGODB_URI); // MONGODB_URI dari backend/.env
// Simpan akun dengan role "teacher"; password di-hash seperti di backend/routes/auth.js
await User.create({
  name,
  username,
  passwordHash: await bcrypt.hash(password, 10),
  role: "teacher",
});
console.log(`Akun guru "${username}" dibuat`);
// Tutup koneksi supaya program selesai.
await mongoose.disconnect();