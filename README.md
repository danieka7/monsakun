# Monsakun

Aplikasi web latihan **membuat soal cerita** (problem posing) untuk siswa kelas 4 SD.
Siswa diberi tugas seperti *"Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3"*, lalu menyusun kartu kalimat ke dalam slot.
Sebagian kartu adalah pengecoh. Guru berperan sebagai admin yang membuat dan menerbitkan soal.

Tugas mata kuliah Pemrograman Web dan Mobile.

## Fitur

Siswa:
- Daftar akun dan login.
- Beranda berisi daftar level dan progresnya. Level berikutnya terbuka setelah semua soal terbit di level sebelumnya dijawab benar.
- Menyusun kartu kalimat ke slot, lalu memeriksa jawaban. Penilaian dilakukan di server.
- Peringkat 20 siswa teratas, semua siswa atau satu kelas.

Guru:
- Dashboard ringkasan jumlah siswa, level, soal, dan percobaan.
- Tambah dan ubah level.
- Tambah, ubah, hapus, terbitkan, dan tarik soal. Soal yang sudah dikerjakan siswa tidak bisa dihapus, hanya ditarik.
- Pantau progres dan riwayat jawaban tiap siswa.
- Peringkat siswa.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React 19 + Vite + React Router (`frontend/`) |
| Backend API | Node.js + Express 5 (`backend/`) |
| Database | MongoDB Atlas (cloud) + Mongoose |
| Login | JWT + bcryptjs |

## Struktur folder

```
monsakun/
├── backend/
│   ├── index.js          titik masuk API
│   ├── models/           skema Mongoose: User, Level, Problem, Attempt
│   ├── middleware/       requireAuth, requireRole
│   ├── routes/           endpoint API
│   ├── scripts/          createTeacher.js, seed.js
│   ├── seed/             Levels.js: data awal level dan soal
│   └── utils/            fungsi bantu (progres siswa)
├── frontend/
│   └── src/
│       ├── App.jsx           daftar route halaman
│       ├── AuthContext.jsx   data login dan token
│       ├── api.js            pemanggil backend
│       ├── components/       layout, penjaga route per peran
│       └── pages/            halaman siswa dan guru (Teacher*.jsx)
└── docs/                 rancangan, dokumentasi API, dan panduan
```

## Langkah pengerjaan

| No | Langkah | Panduan | Status |
|---|---|---|---|
| 1 | Rancangan database dan userflow | [database.md](docs/database.md), [userflow.md](docs/userflow.md) | Selesai |
| 2 | Auth backend: daftar, login, JWT, cek role | [panduan-auth-backend.md](docs/panduan-auth-backend.md) | Selesai |
| 3 | Seed data: 3 level, 30 soal | [panduan-seed-data.md](docs/panduan-seed-data.md) | Selesai |
| 4 | API siswa: level, soal, periksa jawaban | [panduan-api-siswa.md](docs/panduan-api-siswa.md) | Selesai |
| 5 | API guru: kelola level dan soal, pantau siswa | [api.md](docs/api.md) | Selesai |
| 6 | Frontend siswa: login, daftar, beranda, level, halaman soal | [panduan-beranda-siswa.md](docs/panduan-beranda-siswa.md) (beranda saja) | Selesai |
| 7 | Frontend guru: dashboard, kelola level, form soal, pantau siswa | - | Selesai |
| 8 | Bonus: ranking dan tampilan menarik | - | Selesai |
| 9 | Deploy: backend (Render/Railway), frontend (Vercel/Netlify) | - | Belum |
| 10 | Bonus: uji coba dengan satu kelas | - | Belum |

Ringkasan isi tiap langkah:

1. **Rancangan.** 4 collection (`users`, `levels`, `problems`, `attempts`), aturan akses per peran, dan alur halaman siswa dan guru.
2. **Auth backend.** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`. Password di-hash dengan bcrypt. Middleware `requireAuth` dan `requireRole`. Akun guru dibuat dengan `scripts/createTeacher.js`.
3. **Seed data.** `seed/Levels.js` berisi 3 level × 10 soal. `npm run seed` memasukkan data ke Atlas, aman dijalankan berulang.
4. **API siswa.** `GET /api/levels`, `GET /api/levels/:levelId/problems`, `GET /api/problems/:problemId`, `POST /api/attempts`. Progres dihitung dari `attempts`, level berikutnya terbuka setelah semua soal terbit di level sebelumnya benar, kunci jawaban tidak pernah dikirim ke browser.
5. **API guru.** Semua di bawah `/api/teacher`. Tambah dan ubah level (hapus level belum ada). Tambah, ubah, hapus, terbitkan, atau tarik soal. Lihat ringkasan, daftar siswa, dan riwayat jawaban mereka.
6. **Frontend siswa.** React Router, simpan token, halaman sesuai [userflow.md](docs/userflow.md). Halaman soal (kartu dan slot) adalah inti aplikasi.
7. **Frontend guru.** Dashboard, daftar level dan soal, daftar dan detail siswa. Form soal dengan kartu, jenis kartu, dan jawaban alternatif.
8. **Ranking.** `GET /api/ranking`, bisa disaring dengan `?className=4A`. Urut berdasarkan jumlah soal benar, lalu jumlah percobaan paling sedikit.
9. **Deploy.** Backend dijalankan dengan `npm start`. Isi `MONGODB_URI`, `JWT_SECRET`, dan `CORS_ORIGIN` (alamat frontend) di pengaturan environment hosting, jangan di dalam kode. Frontend di-build dengan `npm run build` (hasilnya di `dist/`) dan butuh `VITE_API_URL` saat build. Arahkan semua alamat ke `index.html` supaya halaman tidak 404 saat dimuat ulang.
10. **Uji coba kelas.** Buat akun siswa satu kelas, lalu pantau progres lewat halaman guru.

## Menjalankan project

Kebutuhan:
- Node.js 20.19 ke atas (versi 20) atau 22.12 ke atas, sesuai syarat Vite
- Akun MongoDB Atlas dengan satu cluster

### Backend

Jalankan dari folder `backend`.

1. Pasang package:

```powershell
npm install
```

2. Salin contoh konfigurasi:

```powershell
Copy-Item .env.example .env
```

3. Isi `backend/.env`:
   - `MONGODB_URI`: connection string dari Atlas (menu **Connect** > **Drivers**).
   - `JWT_SECRET`: string acak. Buat dengan perintah di bawah.
   - `CORS_ORIGIN`: alamat frontend yang boleh memanggil API, contoh `http://localhost:5173`.
   - `PORT`: opsional, bawaannya 3000.

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

4. Buat akun guru (sekali saja). Ganti username, password, dan nama:

```powershell
node --env-file=.env scripts/createTeacher.js guru1 passwordguru "Bu Sari"
```

5. Isi data level dan soal. Akun guru dari langkah 4 harus sudah ada, karena dicatat sebagai pembuat soal:

```powershell
npm run seed
```

6. Jalankan server. API berjalan di `http://localhost:3000`:

```powershell
npm run dev
```

7. Cek server hidup dengan membuka `http://localhost:3000/api/health`. Hasilnya harus `{"ok":true}`.

### Frontend

Jalankan dari folder `frontend`, setelah backend hidup.

1. Pasang package:

```powershell
npm install
```

2. Salin contoh konfigurasi. Isinya `VITE_API_URL`, alamat dasar API (bawaannya `http://localhost:3000/api`):

```powershell
Copy-Item .env.example .env
```

3. Jalankan aplikasi:

```powershell
npm run dev
```

Aplikasi terbuka di `http://localhost:5173`. Siswa mendaftar sendiri lewat halaman daftar. Guru login dengan akun dari `createTeacher.js`.

> **Penting:** jangan commit file `.env`. File di backend berisi password database dan `JWT_SECRET`.
> `.env` sudah tercantum di `.gitignore`.

## Dokumen

| Dokumen | Isi |
|---|---|
| [docs/database.md](docs/database.md) | Skema collection, index, query progres dan ranking, akses per peran |
| [docs/userflow.md](docs/userflow.md) | Alur siswa dan guru, daftar halaman, route, dan API |
| [docs/api.md](docs/api.md) | Dokumentasi endpoint: body, respons, dan pesan error |
| [docs/panduan-auth-backend.md](docs/panduan-auth-backend.md) | Langkah 2: auth backend |
| [docs/panduan-seed-data.md](docs/panduan-seed-data.md) | Langkah 3: seed data |
| [docs/panduan-api-siswa.md](docs/panduan-api-siswa.md) | Langkah 4: API siswa |
| [docs/panduan-beranda-siswa.md](docs/panduan-beranda-siswa.md) | Langkah 6: tampilan beranda siswa |
