# Monsakun

Aplikasi web latihan **membuat soal cerita** (problem posing) untuk siswa kelas 4 SD.
Siswa diberi tugas seperti *"Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3"*, lalu menyusun kartu kalimat ke dalam slot.
Sebagian kartu adalah pengecoh. Guru berperan sebagai admin yang membuat dan menerbitkan soal.

Tugas mata kuliah Pemrograman Web dan Mobile.

## Teknologi

| Bagian | Teknologi |
|---|---|
| Frontend | React + Vite (`frontend/`) |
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
│   ├── seed/             data awal level dan soal
│   └── utils/            fungsi bantu (progres siswa)
├── frontend/             aplikasi React
└── docs/                 rancangan dan panduan per langkah
```

## Langkah pengerjaan

Kerjakan berurutan. Setiap langkah yang punya panduan berisi penjelasan, kode lengkap, cara uji, dan perintah commit.

| No | Langkah | Panduan | Status |
|---|---|---|---|
| 1 | Rancangan database dan userflow | [database.md](docs/database.md), [userflow.md](docs/userflow.md) | Selesai |
| 2 | Auth backend: daftar, login, JWT, cek role | [panduan-auth-backend.md](docs/panduan-auth-backend.md) | Selesai |
| 3 | Seed data: 1 akun guru, 3 level, 30 soal | [panduan-seed-data.md](docs/panduan-seed-data.md) | File seed belum ada di repo |
| 4 | API siswa: level, soal, periksa jawaban | [panduan-api-siswa.md](docs/panduan-api-siswa.md) | Belum |
| 5 | API guru: kelola level dan soal, pantau siswa | belum dibuat | Belum |
| 6 | Frontend siswa: login, daftar, beranda, level, halaman soal | belum dibuat | Belum |
| 7 | Frontend guru: kelola level, form soal, pantau siswa | belum dibuat | Belum |
| 8 | Bonus: ranking dan tampilan menarik | belum dibuat | Belum |
| 9 | Deploy: backend (Render/Railway), frontend (Vercel/Netlify) | belum dibuat | Belum |
| 10 | Bonus: uji coba dengan satu kelas | - | Belum |

Ringkasan isi tiap langkah:

1. **Rancangan.** 4 collection (`users`, `levels`, `problems`, `attempts`), aturan akses per peran, dan alur halaman siswa dan guru.
2. **Auth backend.** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`. Password di-hash dengan bcrypt. Middleware `requireAuth` dan `requireRole`. Akun guru dibuat dengan `scripts/createTeacher.js`.
3. **Seed data.** `seed/levels.js` berisi 3 level × 10 soal. `npm run seed` memasukkan data ke Atlas, aman dijalankan berulang.
4. **API siswa.** `GET /api/levels`, `GET /api/levels/:levelId/problems`, `GET /api/problems/:problemId`, `POST /api/attempts`. Progres dihitung dari `attempts`, level berikutnya terbuka setelah 10 soal benar, kunci jawaban tidak pernah dikirim ke browser.
5. **API guru.** Tambah, ubah, hapus level dan soal. Terbitkan atau tarik soal. Lihat daftar siswa dan riwayat jawaban mereka.
6. **Frontend siswa.** React Router, simpan token, halaman sesuai [userflow.md](docs/userflow.md). Halaman soal (kartu dan slot) adalah inti aplikasi.
7. **Frontend guru.** Form soal dengan kartu, jenis kartu, dan jawaban alternatif.
8. **Ranking.** Urut berdasarkan jumlah soal benar, lalu jumlah percobaan paling sedikit. Query-nya ada di [database.md](docs/database.md).
9. **Deploy.** Isi `MONGODB_URI` dan `JWT_SECRET` di pengaturan environment hosting, jangan di dalam kode.
10. **Uji coba kelas.** Buat akun siswa satu kelas, lalu pantau progres lewat halaman guru.

## Menjalankan project

Kebutuhan:
- Node.js 20.6 atau lebih baru (butuh opsi `--env-file`)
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

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

4. Buat akun guru (sekali saja). Ganti username, password, dan nama:

```powershell
node --env-file=.env scripts/createTeacher.js guru1 passwordguru "Bu Sari"
```

5. Isi data level dan soal (setelah langkah 3 selesai):

```powershell
npm run seed
```

6. Jalankan server. API berjalan di `http://localhost:3000`:

```powershell
npm run dev
```

7. Cek server hidup dengan membuka `http://localhost:3000/api/health`. Hasilnya harus `{"ok":true}`.

### Frontend

Jalankan dari folder `frontend`:

```powershell
npm install
```

```powershell
npm run dev
```

Aplikasi terbuka di `http://localhost:5173`.

> **Penting:** jangan commit file `.env`. File ini berisi password database dan `JWT_SECRET`.
> `.env` sudah tercantum di `.gitignore`.

## Dokumen

| Dokumen | Isi |
|---|---|
| [docs/database.md](docs/database.md) | Skema collection, index, query progres dan ranking, akses per peran |
| [docs/userflow.md](docs/userflow.md) | Alur siswa dan guru, daftar halaman, route, dan API |
| [docs/panduan-auth-backend.md](docs/panduan-auth-backend.md) | Langkah 2: auth backend |
| [docs/panduan-seed-data.md](docs/panduan-seed-data.md) | Langkah 3: seed data |
| [docs/panduan-api-siswa.md](docs/panduan-api-siswa.md) | Langkah 4: API siswa |
