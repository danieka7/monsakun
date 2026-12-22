// Penjaga endpoint: dipasang sebelum handler di routes/auth.js, student.js, teacher.js, dan ranking.js
// jsonwebtoken untuk memeriksa token login
import jwt from "jsonwebtoken";

// memeriksa token. token dikirim oleh frontend/src/api.js lewat header "Authorization: Bearer <token>"
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  // ambil token setelah tulisan "Bearer " (7 huruf)
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  // belum login
  if (!token) return res.status(401).json({ message: "Harus login dulu" });

  try {
    // isi token { userId, role } dibuat oleh makeToken di backend/routes/auth.js, disimpan ke req.user
    // JWT_SECRET dari backend/.env
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next(); // token benar, lanjut ke handler berikutnya
  } catch {
    // token rusak / token kadaluarsa
    res
      .status(401)
      .json({ message: "Token tidak valid atau sudah kedaluarsa" });
  }
}

// memeriksa role / peran. dipakai setelah requireAuth karena membaca req.user
// contoh: requireRole("teacher") menghasilkan middleware yang hanya meloloskan guru
export function requireRole(role) {
  return (req, res, next) => {
    // sudah login tapi perannya tidak cocok
    if (req.user.role !== role)
      return res.status(403).json({ message: "Kamu tidak punya akses" });
    next();
  };
}
