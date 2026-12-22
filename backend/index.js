// Titik masuk API Monsakun (Express + MongoDB Atlas).
// `npm run dev` membaca variabel dari file .env; `npm start` memakai variabel yang diset di server hosting.
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import dns from "node:dns";
// Model cukup di-import agar Mongoose membuat collection dan index-nya saat terhubung.
import "./models/User.js";
import "./models/Level.js";
import "./models/Problem.js";
import "./models/Attempt.js";

// Kumpulan endpoint per bagian, dipasang ke alamatnya masing-masing di bawah.
import authRoutes from "./routes/auth.js"; // daftar, login, data user (backend/routes/auth.js)
import studentRoutes from "./routes/student.js"; // level, soal, dan jawaban siswa (backend/routes/student.js)
import teacherRoutes from "./routes/teacher.js"; // kelola soal dan pantau siswa (backend/routes/teacher.js)
import rankingRoutes from "./routes/ranking.js"; // peringkat (backend/routes/ranking.js)

// Pakai DNS publik karena alamat mongodb+srv:// Atlas sering gagal di-resolve oleh DNS bawaan jaringan lokal.
dns.setServers(["1.1.1.1", "8.8.8.8"]);
// Variabel dari backend/.env yang wajib ada. Kalau kurang, server langsung berhenti.
const REQUIRE_ENV = ["MONGODB_URI", "JWT_SECRET"];
const missing = REQUIRE_ENV.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error("Memerlukan data dari environment");
  process.exit(1);
}
// Buat aplikasi Express, lalu pasang middleware yang jalan untuk semua request.
const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN })); // izinkan frontend React (beda origin/port) memanggil API ini
app.use(express.json()); // baca body request berformat JSON ke req.body

// Endpoint cek: dipakai untuk memastikan server hidup.
app.get("/api/health", (req, res) => res.json({ ok: true }));
// Pasang tiap router. Alamat di file route disambung dengan awalan ini,
// contoh "/login" di routes/auth.js menjadi /api/auth/login.
app.use("/api/auth", authRoutes);
app.use("/api", studentRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/ranking", rankingRoutes);
// Alamat /api lain yang tidak cocok dengan router di atas: 404. Harus ditulis setelah semua router.
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Endpoint tidak ditemukan" }),
);
// Penangkap error (ditandai 4 parameter): semua error yang dilempar dari route berakhir di sini.
// Bentuk { message } dibaca oleh frontend/src/api.js.
app.use((err, req, res, next) => {
  // body request bukan JSON yang benar
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ message: "Format JSON tidak valid" });
  // error lain dicatat di terminal, klien hanya menerima pesan umum
  console.error(err);
  res.status(500).json({ message: "Terjadi kesalahan di server" });
});
// Sambungkan ke database dulu, baru server menerima request.
// PORT dari backend/.env, atau 3000 kalau tidak diisi
await mongoose.connect(process.env.MONGODB_URI);
app.listen(process.env.PORT || 3000, () => console.log("API jalan"));
