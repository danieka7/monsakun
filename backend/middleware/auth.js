import jwt from "jsonwebtoken";

// memeriksa token
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  // belum login
  if (!token) return res.status(401).json({ message: "Harus login dulu" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    // token rusak / token kadaluarsa
    res
      .status(401)
      .json({ message: "Token tidak valid atau sudah kedaluarsa" });
  }
}

// memeriksa role / peran
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role)
      return res.status(403).json({ message: "Kamu tidak punya akses" });
    next();
  };
}
