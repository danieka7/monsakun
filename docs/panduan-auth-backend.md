# Panduan Membuat Auth Backend Monsakun

Auth (autentikasi) adalah bagian server yang memastikan siapa yang sedang memakai aplikasi dan apa yang boleh ia lakukan.
Panduan ini menambahkan 3 endpoint dan 2 middleware ke `backend/`.

| Endpoint | Fungsi |
|---|---|
| `POST /api/auth/register` | Siswa mendaftar sendiri |
| `POST /api/auth/login` | Login, server mengembalikan token |
| `GET /api/auth/me` | Data user yang sedang login |

| Middleware | Fungsi |
|---|---|
| `requireAuth` | Menolak request tanpa token yang valid (401) |
| `requireRole("teacher")` | Menolak user yang bukan guru (403) |

## Cara kerjanya

```mermaid
sequenceDiagram
    participant F as Frontend React
    participant B as Backend Express
    participant D as MongoDB Atlas

    F->>B: POST /api/auth/login {username, password}
    B->>D: cari user berdasarkan username
    D-->>B: user + passwordHash
    B->>B: bcrypt.compare(password, passwordHash)
    B-->>F: { token, user }
    Note over F: simpan token (localStorage)

    F->>B: GET /api/... + header Authorization: Bearer <token>
    B->>B: requireAuth: jwt.verify(token) menjadi req.user = { userId, role }
    B-->>F: data
```

Dua alat yang dipakai:
- **bcryptjs** mengacak password sebelum disimpan. Hasilnya tidak bisa dikembalikan ke password asli. Saat login, bcrypt membandingkan password yang diketik dengan hasil acakan itu.
- **jsonwebtoken (JWT)** membuat token berisi `userId` dan `role`, lalu menandatanganinya dengan `JWT_SECRET`. Token yang diubah orang lain akan ditolak, karena tanda tangannya tidak cocok lagi.

Struktur file setelah selesai:

```
backend/
├── index.js                 (diubah: daftarkan route auth)
├── middleware/auth.js       (baru)
├── routes/auth.js           (baru)
├── scripts/createTeacher.js (baru)
└── .env, .env.example       (diubah: tambah JWT_SECRET)
```

## Langkah 1: Pasang package

Buka terminal di folder `backend`, lalu jalankan:

```powershell
npm install bcryptjs jsonwebtoken
```

`bcryptjs` dipilih, bukan `bcrypt`, karena ditulis murni dengan JavaScript.
Jadi package ini tidak perlu dikompilasi dan tidak bermasalah di Windows.

## Langkah 2: Buat JWT_SECRET

`JWT_SECRET` adalah kunci rahasia untuk menandatangani token.
Buat string acak dengan perintah ini:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Salin hasilnya ke `backend/.env`:

```
JWT_SECRET=hasil_string_acak_tadi
```

Tambahkan juga baris kosongnya ke `backend/.env.example`, supaya anggota kelompok tahu variabel ini dibutuhkan:

```
JWT_SECRET=""
```

> **Penting:** jangan commit file `.env` dan jangan bagikan `JWT_SECRET`.
> Siapa pun yang tahu kunci ini bisa membuat token palsu, termasuk token guru.
> Saat deploy, isi `JWT_SECRET` di pengaturan environment server hosting.

## Langkah 3: Buat middleware `backend/middleware/auth.js`

Middleware adalah fungsi yang berjalan sebelum isi route.
`requireAuth` memeriksa token, sedangkan `requireRole` memeriksa peran.

```js
import jwt from "jsonwebtoken";

// Wajib login: baca token dari header "Authorization: Bearer <token>".
// Jika valid, isi token ({ userId, role }) disimpan di req.user untuk dipakai route berikutnya.
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : null;
  if (!token) return res.status(401).json({ message: "Harus login dulu" });

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    res.status(401).json({ message: "Token tidak valid atau sudah kedaluwarsa" });
  }
}

// Wajib role tertentu, contoh requireRole("teacher"). Dipasang setelah requireAuth.
export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) return res.status(403).json({ message: "Kamu tidak punya akses" });
    next();
  };
}
```

Arti kode status:
- `401`: belum login, atau token rusak atau kedaluwarsa.
- `403`: sudah login, tetapi tidak punya hak akses. Contohnya siswa yang membuka menu guru.

## Langkah 4: Buat route `backend/routes/auth.js`

```js
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { requireAuth } from "../middleware/auth.js";

const router = Router();

// Cek input berupa teks yang tidak kosong (body request bisa berisi apa saja).
const isText = (value) => typeof value === "string" && value.trim() !== "";

// Data user yang aman dikirim ke frontend (tanpa passwordHash).
function publicUser(user) {
  return { id: user._id, name: user.name, username: user.username, role: user.role, grade: user.grade, className: user.className };
}

// Token berlaku 7 hari, berisi id dan role user.
function makeToken(user) {
  return jwt.sign({ userId: user._id, role: user.role }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// POST /api/auth/register: siswa mendaftar sendiri.
router.post("/register", async (req, res) => {
  const { name, username, password, grade, className } = req.body ?? {};

  if (!isText(name) || !isText(username) || !isText(password)) {
    return res.status(400).json({ message: "Nama, username, dan password wajib diisi" });
  }
  if (password.length < 6) {
    return res.status(400).json({ message: "Password minimal 6 karakter" });
  }
  if (![4, 5, 6].includes(Number(grade))) {
    return res.status(400).json({ message: "Kelas harus 4, 5, atau 6" });
  }

  const exists = await User.exists({ username: username.trim().toLowerCase() });
  if (exists) return res.status(409).json({ message: "Username sudah dipakai" });

  // Role selalu "student": jangan ambil role dari body, nanti siswa bisa mendaftar sebagai guru.
  const user = await User.create({
    name,
    username,
    passwordHash: await bcrypt.hash(password, 10),
    role: "student",
    grade: Number(grade),
    className,
  });

  res.status(201).json({ token: makeToken(user), user: publicUser(user) });
});

// POST /api/auth/login
router.post("/login", async (req, res) => {
  const { username, password } = req.body ?? {};
  if (!isText(username) || !isText(password)) {
    return res.status(400).json({ message: "Username dan password wajib diisi" });
  }

  const user = await User.findOne({ username: username.trim().toLowerCase() });
  // Pesan sama untuk username salah dan password salah, supaya orang tidak bisa menebak username yang ada.
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ message: "Username atau password salah" });
  }

  res.json({ token: makeToken(user), user: publicUser(user) });
});

// GET /api/auth/me: data user yang sedang login (dipakai frontend saat halaman dibuka ulang).
router.get("/me", requireAuth, async (req, res) => {
  const user = await User.findById(req.user.userId);
  if (!user) return res.status(404).json({ message: "User tidak ditemukan" });
  res.json({ user: publicUser(user) });
});

export default router;
```

Hal penting di kode ini:
- **Role dipaksa `student`.** Kalau role diambil dari body, siswa bisa mengirim `"role": "teacher"` dan menjadi guru.
- **`passwordHash` tidak pernah dikirim ke frontend.** Itulah fungsi `publicUser`.
- **Pesan login sama** untuk username salah maupun password salah.
- **Username dibandingkan dalam huruf kecil**, sama seperti cara model `User` menyimpannya.
- Express 5 otomatis menangkap error di fungsi `async`, jadi tidak perlu `try/catch` di setiap route.

## Langkah 5: Daftarkan route di `backend/index.js`

Tambahkan import di bawah import model:

```js
import "./models/Attempt.js";
import authRoutes from "./routes/auth.js";
```

Tambahkan route di bawah `/api/health`:

```js
app.get("/api/health", (req, res) => res.json({ ok: true }));
app.use("/api/auth", authRoutes);
```

## Langkah 6: Buat akun guru `backend/scripts/createTeacher.js`

Guru tidak bisa mendaftar lewat aplikasi, jadi akunnya dibuat dari terminal.

```js
// Membuat akun guru dari terminal, karena guru tidak bisa mendaftar lewat aplikasi.
// Cara pakai (dari folder backend): node --env-file=.env scripts/createTeacher.js <username> <password> "<nama>"
import mongoose from "mongoose";
import dns from "node:dns";
import bcrypt from "bcryptjs";
import User from "../models/User.js";

const [username, password, name] = process.argv.slice(2);
if (!username || !password || !name) {
  console.log('Cara pakai: node --env-file=.env scripts/createTeacher.js <username> <password> "<nama>"');
  process.exit(1);
}

dns.setServers(["1.1.1.1", "8.8.8.8"]);
await mongoose.connect(process.env.MONGODB_URI);
await User.create({ name, username, passwordHash: await bcrypt.hash(password, 10), role: "teacher" });
console.log(`Akun guru "${username}" dibuat`);
await mongoose.disconnect();
```

Jalankan dari folder `backend`. Ganti username, password, dan nama sesuai kebutuhan:

```powershell
node --env-file=.env scripts/createTeacher.js guru1 passwordguru "Bu Sari"
```

## Langkah 7: Uji coba

Jalankan server dari folder `backend`:

```powershell
npm run dev
```

Buka terminal kedua, lalu uji dengan PowerShell.
Di Windows PowerShell 5.1, `curl` adalah alias `Invoke-WebRequest`, jadi panduan ini memakai `Invoke-RestMethod`.
Postman atau ekstensi Thunder Client di VS Code juga bisa dipakai.

Data uji di bawah akan masuk ke database Atlas sungguhan.
Hapus lewat menu Browse Collections di Atlas jika tidak diperlukan lagi.

**a. Daftar siswa.** Harus mendapat `token` dan `user` dengan `role` = `student`.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/register -ContentType "application/json" -Body (@{ name = "Budi"; username = "budi"; password = "rahasia1"; grade = 5; className = "5A" } | ConvertTo-Json)
```

**b. Login.** Token disimpan ke variabel `$login`.

```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login -ContentType "application/json" -Body (@{ username = "budi"; password = "rahasia1" } | ConvertTo-Json)
```

**c. Cek token.** Harus menampilkan data Budi.

```powershell
Invoke-RestMethod -Uri http://localhost:3000/api/auth/me -Headers @{ Authorization = "Bearer $($login.token)" }
```

**d. Uji kasus gagal.** Masing-masing harus ditolak:

| Uji | Hasil yang benar |
|---|---|
| Daftar lagi dengan username `budi` | 409 Username sudah dipakai |
| Daftar dengan password `123` | 400 Password minimal 6 karakter |
| Daftar dengan `grade` = 7 | 400 Kelas harus 4, 5, atau 6 |
| Daftar dengan `"role": "teacher"` | Berhasil, tetapi `role` tetap `student` |
| Login dengan password salah | 401 Username atau password salah |
| `GET /api/auth/me` tanpa header Authorization | 401 Harus login dulu |

Jika request gagal, PowerShell menampilkan pesan error merah berisi kode status dan pesan dari server.

## Langkah 8: Pakai middleware di route lain

Route yang dibuat nanti cukup memasang middleware ini. Contoh:

```js
import { requireAuth, requireRole } from "../middleware/auth.js";

// Siswa dan guru yang sudah login boleh membaca level.
router.get("/", requireAuth, async (req, res) => { /* ... */ });

// Hanya guru yang boleh menambah soal.
router.post("/", requireAuth, requireRole("teacher"), async (req, res) => { /* ... */ });
```

Di dalam route, id user yang sedang login ada di `req.user.userId`.
Pakai nilai ini saat menyimpan attempt, jangan `userId` dari body.

## Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
|---|---|---|
| `secretOrPrivateKey must have a value` | `JWT_SECRET` belum ada di `.env` | Ulangi langkah 2, lalu restart server |
| Semua token ditolak setelah `JWT_SECRET` diganti | Token lama ditandatangani dengan kunci lama | Login ulang |
| `Cannot find package 'bcryptjs'` | Package belum terpasang | Jalankan `npm install` di folder `backend` |
| `req.body` kosong atau `undefined` | Header `Content-Type: application/json` tidak dikirim | Tambahkan header itu di request |
| `E11000 duplicate key` saat membuat guru | Username sudah dipakai | Pakai username lain |

## Langkah 9: Commit

Pastikan `.env` tidak ikut ter-commit, lalu commit perubahan:

```powershell
git status
```

```powershell
git add backend docs
```

```powershell
git commit -m "feat: add auth register, login, and role middleware"
```
