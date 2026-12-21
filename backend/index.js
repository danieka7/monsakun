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

// import auth routes
import authRoutes from "./routes/auth.js";
import studentRoutes from "./routes/student.js";
import teacherRoutes from "./routes/teacher.js";
import rankingRoutes from "./routes/ranking.js";

// Pakai DNS publik karena alamat mongodb+srv:// Atlas sering gagal di-resolve oleh DNS bawaan jaringan lokal.
dns.setServers(["1.1.1.1", "8.8.8.8"]);
const REQUIRE_ENV = ["MONGODB_URI", "JWT_SECRET"];
const missing = REQUIRE_ENV.filter((name) => !process.env[name]);
if (missing.length > 0) {
  console.error("Memerlukan data dari environment");
  process.exit(1);
}
const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN })); // izinkan frontend React (beda origin/port) memanggil API ini
app.use(express.json()); // baca body request berformat JSON ke req.body

// Endpoint cek: dipakai untuk memastikan server hidup.
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
app.use("/api", studentRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/ranking", rankingRoutes);
app.use("/api", (req, res) =>
  res.status(404).json({ message: "Endpoint tidak ditemukan" }),
);
app.use((err, req, res, next) => {
  if (err.type === "entity.parse.failed")
    return res.status(400).json({ message: "Format JSON tidak valid" });
  console.error(err);
  res.status(500).json({ message: "Terjadi kesalahan di server" });
});
// Sambungkan ke database dulu, baru server menerima request.
await mongoose.connect(process.env.MONGODB_URI);
app.listen(process.env.PORT || 3000, () => console.log("API jalan"));
