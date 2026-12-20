import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// cek input berupa teks yang tidak kosong (body request bisa berupa apa saja)
const isText = (value) => typeof value === "string" && value.trim() !== "";

// data user yang aman dikirim ke frontend (tanpa passwordhash)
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

// token berlaku 7 hari, berisi id dan role user
function makeToken(user) {
  return jwt.sign(
    {
      userId: user._id,
      role: user.role,
    },
    process.env.JWT_SECRET,
    { expiresIn: "7d" },
  );
}

// POST /api/auth/register :siswa mendaftar sendiri
router.post("/register", async (req, res) => {
  const { name, username, password, grade, className } = req.body ?? {};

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
  if (![4, 5, 6].includes(Number(grade))) {
    return res.status(400).json({ message: "Kelas harus 4, 5, atau 6" });
  }

  const exists = await User.exists({ username: username.trim().toLowerCase() });
  if (exists) {
    return res.status(409).json({ message: "Username sudah dipakai" });
  }
  try {
    const user = await User.create({
      name,
      username,
      passwordHash: await bcrypt.hash(password, 10),
      role: "student",
      grade: Number(grade),
      className,
    });
    res.status(201).json({ token: makeToken(user), user: publicUser(user) });
  } catch (error) {
    if (error.code === 11000)
      return res.status(409).json({ message: "Username sudah dipakai" });
    throw error;
  }
});

// post /api/auth/login
router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!isText(username) || !isText(password)) {
    return res
      .status(400)
      .json({ message: "Username dan password wajib diisi" });
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() });
  // pesan sama untuk username salah dan password salah, supaya orang tidak bisa menebahk username yang ada
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Username atau password salah" });
  }

  res.json({ token: makeToken(user), user: publicUser(user) });
});

// GET /api/auth/me: data user yang sedang login (dipakai frontend saat halaman dibuka ulang)
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) {
    return res.status(404).json({ message: "User tidak ditemukan" });
  }
  res.json({ user: publicUser(user) });
});

export default router;
