// Endpoint akun: daftar, login, dan data user yang sedang login.
// Dipasang di /api/auth oleh backend/index.js, dipanggil oleh frontend/src/AuthContext.jsx
import { Router } from "express";
import bcrypt from "bcryptjs"; // untuk hash dan mencocokkan password
import jwt from "jsonwebtoken"; // untuk membuat token login
import User from "../models/User.js"; // collection users
import { requireAuth } from "../middleware/auth.js"; // pemeriksa token

const router = Router();

// cek input berupa teks yang tidak kosong (body request bisa berupa apa saja)
const isText = (value) => typeof value === "string" && value.trim() !== "";

// data user yang aman dikirim ke frontend (tanpa passwordHash)
function publicUser(user) {
  return {
    id: user._id,
    name: user.name,
    username: user.username,
    role: user.role,
    grade: user.grade,
    className: user.className,
  };
}

// token berlaku 7 hari, berisi id dan role user. dibaca lagi oleh requireAuth di backend/middleware/auth.js
function makeToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET, // kunci rahasia dari backend/.env
    { expiresIn: "7d" },
  );
}

// POST /api/auth/register: siswa mendaftar sendiri. isi form dari frontend/src/pages/Register.jsx
router.post("/register", async (req, res) => {
  // ?? {} supaya tidak error kalau request dikirim tanpa body
  const { name, username, password, grade, className } = req.body ?? {};

  // semua field teks wajib diisi
  if (
    !isText(name) ||
    !isText(username) ||
    !isText(password) ||
    !isText(className)
  ) {
    return res
      .status(400)
      .json({ message: "Nama, username, password dan kelas wajib diisi" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password minimal 6 karakter" });
  }
  // aplikasi ini hanya untuk kelas 4
  if (![4].includes(Number(grade))) {
    return res.status(400).json({ message: "Kelas harus 4, 5, atau 6" });
  }

  // username disimpan huruf kecil (backend/models/User.js), jadi pencariannya juga huruf kecil
  const exists = await User.exists({ username: username.trim().toLowerCase() });
  if (exists) {
    return res.status(409).json({ message: "Username sudah dipakai" });
  }
  // simpan siswa baru. role ditulis langsung "student" supaya orang tidak bisa mendaftar sebagai guru
  try {
    const user = await User.create({
      name,
      username,
      passwordHash: await bcrypt.hash(password, 10), // password di-hash, 10 = tingkat kerumitan hash
      role: "student",
      grade: Number(grade),
      className,
    });
    // langsung kirim token supaya siswa tidak perlu login lagi setelah daftar
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (error) {
    // 11000 = data unik sudah ada, terjadi kalau dua orang mendaftar username sama di waktu bersamaan
    if (error.code === 11000)
      return res.status(409).json({ message: "Username sudah dipakai" });
    throw error; // error lain diteruskan ke penangkap error di backend/index.js
  }
});

// POST /api/auth/login: masuk dengan username dan password. dipanggil dari frontend/src/pages/Login.jsx
router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!isText(username) || !isText(password)) {
    return res
      .status(400)
      .json({ message: "Username dan password wajib diisi" });
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() });
  // pesan sama untuk username salah dan password salah, supaya orang tidak bisa menebak username yang ada
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Username atau password salah" });
  }

  // token disimpan frontend ke localStorage (frontend/src/AuthContext.jsx)
  res.json({ token: makeToken(user), user: publicUser(user) });
});

// GET /api/auth/me: data user yang sedang login (dipakai frontend saat halaman dibuka ulang)
router.get("/me", requireAuth, async (req, res) => {
  // req.user diisi oleh requireAuth (backend/middleware/auth.js)
  const user = await User.findById(req.user.userId);
  if (!user) {
    return res.status(404).json({ message: "User tidak ditemukan" });
  }
  res.json({ user: publicUser(user) });
});

// dipakai di backend/index.js
export default router;
