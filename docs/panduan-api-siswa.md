# Panduan API Siswa Monsakun

## Apa yang dibuat?

API siswa adalah endpoint yang dipanggil halaman siswa di React: melihat level, memilih soal, mengerjakan soal, dan menekan **Periksa**.
Semua endpoint di sini **hanya untuk siswa yang sudah login**. Request tanpa token ditolak 401, dan guru ditolak 403.

| Endpoint | Dipakai di halaman | Isi respons |
|---|---|---|
| `GET /api/levels` | Beranda Siswa | Semua level + progres (`solvedCount`/`total`) + terbuka atau terkunci |
| `GET /api/levels/:levelId/problems` | Halaman Level | Daftar soal 1-10 + tanda sudah benar |
| `GET /api/problems/:problemId` | Halaman Soal | Instruksi, jumlah slot, kartu (diacak, tanpa kunci jawaban) |
| `POST /api/attempts` | Tombol Periksa | Benar atau salah + progres level terbaru |

## Cara kerja

```mermaid
sequenceDiagram
    participant F as Frontend (siswa)
    participant B as Backend
    participant D as MongoDB

    F->>B: GET /api/levels
    B->>D: levels, problems, attempts benar milik siswa
    B-->>F: level 1 terbuka 0/10, level 2 terkunci, ...
    F->>B: GET /api/levels/:levelId/problems
    B-->>F: soal 1-10 + solved
    F->>B: GET /api/problems/:problemId
    B-->>F: instruksi + kartu diacak (tanpa answers)
    F->>B: POST /api/attempts { problemId, selectedCards }
    B->>B: problem.isCorrect(selectedCards)
    B->>D: simpan attempt
    B-->>F: { isCorrect, solvedCount, total, levelCompleted }
```

Konsep penting:

1. **Progres tidak disimpan terpisah.** Progres dihitung dari collection `attempts`.
   Soal dianggap selesai jika siswa pernah menjawabnya benar minimal sekali.
   Menjawab benar soal yang sama dua kali tidak menambah progres.

2. **Aturan level terbuka.** Level 1 selalu terbuka.
   Level berikutnya terbuka jika semua soal di level sebelumnya sudah benar.
   Aturan ini dicek di server untuk setiap endpoint, jadi siswa tidak bisa melompat ke level 3 dengan mengetik URL.

3. **Kunci jawaban tidak pernah dikirim.** `answers` dan `type` kartu tidak ikut dikirim ke frontend.
   Data yang dikirim ke browser bisa dilihat siswa lewat DevTools (F12), jadi kunci jawaban harus tetap di server.

4. **Kartu diacak setiap kali soal dibuka.** Di data seed, kartu jawaban ada di depan (`c1`, `c2`, `c3`).
   Tanpa diacak, siswa cukup memilih 3 kartu pertama.

5. **Data penting diambil dari server, bukan dari body.**
   `userId` diambil dari token (`req.user.userId`), dan `isCorrect` dihitung di server.
   Kalau frontend mengirim `"isCorrect": true` atau `userId` lain, nilainya diabaikan.

Struktur file setelah selesai:

```
backend/
├── index.js              (diubah: daftarkan route siswa)
├── utils/progress.js     (baru: hitung progres dan level terbuka)
└── routes/student.js     (baru: 4 endpoint siswa)
```

## Langkah 0: Pastikan data seed sudah masuk

API ini membaca level dan soal dari database.
Cek di Atlas (Browse Collections) bahwa `levels` berisi 3 dokumen dan `problems` berisi 30 dokumen.
Kalau masih kosong, kerjakan dulu [panduan-seed-data.md](panduan-seed-data.md).

## Langkah 1: Buat `backend/utils/progress.js`

File ini berisi fungsi penghitung progres.
Fungsinya dipisah ke file sendiri karena dipakai oleh beberapa endpoint, dan nanti juga bisa dipakai untuk halaman guru.

```js
import Level from "../models/Level.js";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";

// Hitung progres semua level untuk satu siswa.
// Hasil: [{ id, number, title, description, total, solvedCount, unlocked }], urut dari level 1.
export async function getLevelsWithProgress(userId) {
  const levels = await Level.find().sort({ number: 1 });
  const problems = await Problem.find({ published: true }).select("levelId");
  // Id soal yang pernah dijawab benar oleh siswa ini (tanpa dobel).
  const solved = await Attempt.distinct("problemId", { userId, isCorrect: true });
  const solvedIds = new Set(solved.map(String));

  let previousDone = true; // level pertama selalu terbuka
  return levels.map((level) => {
    const problemIds = problems
      .filter((p) => String(p.levelId) === String(level._id))
      .map((p) => String(p._id));
    const solvedCount = problemIds.filter((id) => solvedIds.has(id)).length;

    // Level terbuka jika level sebelumnya terbuka dan semua soalnya sudah benar.
    const unlocked = previousDone;
    previousDone = unlocked && solvedCount === problemIds.length;

    return {
      id: level._id,
      number: level.number,
      title: level.title,
      description: level.description,
      total: problemIds.length,
      solvedCount,
      unlocked,
    };
  });
}

// Ambil progres satu level saja; null jika level tidak ada.
export async function getLevelProgress(userId, levelId) {
  const levels = await getLevelsWithProgress(userId);
  return levels.find((level) => String(level.id) === String(levelId)) ?? null;
}
```

Penjelasan:
- `Attempt.distinct("problemId", {...})` mengambil daftar id soal yang pernah benar, tanpa dobel.
- `String(...)` dipakai karena id MongoDB berbentuk `ObjectId`. Dua `ObjectId` dengan isi sama tetap dianggap berbeda kalau dibandingkan langsung dengan `===`, jadi diubah ke teks dulu.
- `previousDone` membawa status "level sebelumnya sudah selesai" ke level berikutnya, satu per satu dari level 1.

## Langkah 2: Buat `backend/routes/student.js`

```js
import { Router } from "express";
import mongoose from "mongoose";
import Problem from "../models/Problem.js";
import Attempt from "../models/Attempt.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getLevelsWithProgress, getLevelProgress } from "../utils/progress.js";

const router = Router();

// Semua route di file ini hanya untuk siswa yang sudah login.
const studentOnly = [requireAuth, requireRole("student")];

// Acak urutan kartu (Fisher-Yates), supaya kartu jawaban tidak selalu ada di depan.
function shuffle(items) {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

// GET /api/levels: daftar level + progres siswa.
router.get("/levels", studentOnly, async (req, res) => {
  res.json({ levels: await getLevelsWithProgress(req.user.userId) });
});

// GET /api/levels/:levelId/problems: daftar soal di satu level.
router.get("/levels/:levelId/problems", studentOnly, async (req, res) => {
  const { levelId } = req.params;
  // Id yang formatnya salah akan membuat Mongoose error, jadi cek dulu.
  if (!mongoose.isValidObjectId(levelId)) return res.status(404).json({ message: "Level tidak ditemukan" });

  const level = await getLevelProgress(req.user.userId, levelId);
  if (!level) return res.status(404).json({ message: "Level tidak ditemukan" });
  if (!level.unlocked) return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });

  const problems = await Problem.find({ levelId, published: true }).sort({ order: 1 });
  const solved = await Attempt.distinct("problemId", { userId: req.user.userId, levelId, isCorrect: true });
  const solvedIds = new Set(solved.map(String));

  res.json({
    level,
    problems: problems.map((p) => ({
      id: p._id,
      order: p.order,
      expression: p.expression,
      solved: solvedIds.has(String(p._id)),
    })),
  });
});

// GET /api/problems/:problemId: isi satu soal, TANPA kunci jawaban.
router.get("/problems/:problemId", studentOnly, async (req, res) => {
  const { problemId } = req.params;
  if (!mongoose.isValidObjectId(problemId)) return res.status(404).json({ message: "Soal tidak ditemukan" });

  const problem = await Problem.findOne({ _id: problemId, published: true });
  if (!problem) return res.status(404).json({ message: "Soal tidak ditemukan" });

  const level = await getLevelProgress(req.user.userId, problem.levelId);
  if (!level?.unlocked) return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });

  const solved = await Attempt.exists({ userId: req.user.userId, problemId, isCorrect: true });

  // Sengaja tidak mengirim `answers` dan `type` kartu, supaya siswa tidak bisa melihat kunci jawaban.
  res.json({
    problem: {
      id: problem._id,
      levelId: problem.levelId,
      order: problem.order,
      instruction: problem.instruction,
      expression: problem.expression,
      slotCount: problem.slotCount,
      cards: shuffle(problem.cards.map((c) => ({ key: c.key, text: c.text }))),
      solved: Boolean(solved),
    },
  });
});

// POST /api/attempts: siswa menekan "Periksa". Body: { problemId, selectedCards: ["c1", "c2", "c3"] }
router.post("/attempts", studentOnly, async (req, res) => {
  const { problemId, selectedCards } = req.body ?? {};
  if (!mongoose.isValidObjectId(problemId)) return res.status(404).json({ message: "Soal tidak ditemukan" });

  const problem = await Problem.findOne({ _id: problemId, published: true });
  if (!problem) return res.status(404).json({ message: "Soal tidak ditemukan" });

  const isValidSelection =
    Array.isArray(selectedCards) &&
    selectedCards.length === problem.slotCount &&
    selectedCards.every((key) => typeof key === "string");
  if (!isValidSelection) {
    return res.status(400).json({ message: `Isi semua ${problem.slotCount} slot dulu` });
  }

  const levelBefore = await getLevelProgress(req.user.userId, problem.levelId);
  if (!levelBefore?.unlocked) return res.status(403).json({ message: "Selesaikan level sebelumnya dulu" });

  // Benar/salah dihitung di server, bukan dikirim oleh frontend.
  const isCorrect = problem.isCorrect(selectedCards);
  await Attempt.create({
    userId: req.user.userId, // dari token, bukan dari body
    problemId,
    levelId: problem.levelId,
    selectedCards,
    isCorrect,
  });

  const level = await getLevelProgress(req.user.userId, problem.levelId);
  res.status(201).json({
    isCorrect,
    solvedCount: level.solvedCount,
    total: level.total,
    levelCompleted: level.solvedCount === level.total,
  });
});

export default router;
```

Penjelasan:
- `studentOnly` adalah array middleware. Express menjalankan isinya berurutan: cek login dulu, lalu cek role.
  Middleware dipasang per route, bukan dengan `router.use(...)`. Kalau memakai `router.use`, route guru di langkah berikutnya bisa ikut tertolak.
- `mongoose.isValidObjectId(...)` mencegah error 500 kalau id di URL asal ketik, misalnya `/api/problems/abc`.
- `shuffle` memakai algoritma Fisher-Yates. Cara singkat `sort(() => Math.random() - 0.5)` hasilnya tidak benar-benar acak.
- Validasi `selectedCards` memastikan isinya array teks dengan jumlah sama dengan `slotCount`. Tombol Periksa di frontend juga harus nonaktif selama slot belum penuh.
- `levelCompleted: true` dipakai frontend untuk menampilkan pesan "level selesai, level berikutnya terbuka".

## Langkah 3: Daftarkan route di `backend/index.js`

Tambahkan import di bawah import `authRoutes`:

```js
import authRoutes from "./routes/auth.js";
import studentRoutes from "./routes/student.js";
```

Tambahkan route di bawah route auth:

```js
app.use("/api/auth", authRoutes);
app.use("/api", studentRoutes);
```

## Langkah 4: Uji coba

Jalankan server dari folder `backend`:

```powershell
npm run dev
```

Buka terminal kedua. Jalankan perintah di bawah satu per satu, karena variabel (`$h`, `$l1`, `$p1`) dipakai oleh perintah berikutnya.
Gunakan akun **siswa**. Kalau akun `budi` belum ada, daftarkan dulu seperti di panduan auth.

**a. Login dan simpan header token.**

```powershell
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login -ContentType "application/json" -Body (@{ username = "budi"; password = "rahasia1" } | ConvertTo-Json)
```

```powershell
$h = @{ Authorization = "Bearer $($login.token)" }
```

**b. Daftar level.** Level 1 harus `unlocked = True`, sedangkan level 2 dan 3 `False`.

```powershell
$levels = Invoke-RestMethod -Uri http://localhost:3000/api/levels -Headers $h
```

```powershell
$levels.levels | Format-Table number, title, solvedCount, total, unlocked
```

**c. Daftar soal level 1.**

```powershell
$l1 = $levels.levels[0].id
```

```powershell
$list = Invoke-RestMethod -Uri "http://localhost:3000/api/levels/$l1/problems" -Headers $h
```

```powershell
$list.problems | Format-Table order, expression, solved
```

**d. Buka soal nomor 1.** Urutan kartu harus berubah setiap kali perintah ini diulang, dan tidak ada `answers`.

```powershell
$p1 = $list.problems[0].id
```

```powershell
(Invoke-RestMethod -Uri "http://localhost:3000/api/problems/$p1" -Headers $h).problem.cards
```

**e. Kirim jawaban salah.** Harus `isCorrect = False`.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/attempts -Headers $h -ContentType "application/json" -Body (@{ problemId = $p1; selectedCards = @("c1", "c5", "c3") } | ConvertTo-Json)
```

**f. Kirim jawaban benar.** Harus `isCorrect = True` dan `solvedCount = 1`.

```powershell
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/attempts -Headers $h -ContentType "application/json" -Body (@{ problemId = $p1; selectedCards = @("c1", "c2", "c3") } | ConvertTo-Json)
```

Jawaban ini hanya benar untuk soal 1 level 1 dari data seed (`5 + 3`).

**g. Uji kasus gagal.** Masing-masing harus ditolak:

| Uji | Hasil yang benar |
|---|---|
| `GET /api/levels` tanpa header `-Headers $h` | 401 Harus login dulu |
| `GET /api/levels` dengan token guru | 403 Kamu tidak punya akses |
| `GET /api/levels/<id level 2>/problems` saat level 1 belum selesai | 403 Selesaikan level sebelumnya dulu |
| `GET /api/problems/abc` | 404 Soal tidak ditemukan |
| `POST /api/attempts` dengan `selectedCards = @("c1", "c2")` | 400 Isi semua 3 slot dulu |
| Kirim jawaban benar yang sama dua kali | `solvedCount` tetap 1 |

Setiap percobaan di langkah e dan f tersimpan di collection `attempts` di Atlas.
Hapus lewat Browse Collections jika tidak ingin ikut terhitung di ranking.

## Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
|---|---|---|
| `levels` kosong (`[]`) | Seed belum dijalankan | Kerjakan panduan seed |
| `403 Kamu tidak punya akses` | Login memakai akun guru | Login dengan akun siswa |
| `Cannot find module '.../utils/progress.js'` | Folder atau nama file salah | Pastikan path `backend/utils/progress.js` |
| `400 Isi semua 3 slot dulu` padahal sudah 3 | `selectedCards` terkirim sebagai teks, bukan array | Pakai `@("c1", "c2", "c3")` di PowerShell |
| Semua jawaban dianggap salah | Key kartu salah atau urutannya beda | Cek `answers` soal itu di Atlas |

## Langkah 5: Commit

```powershell
git add backend/utils backend/routes/student.js backend/index.js docs
```

```powershell
git commit -m "feat: add student API for levels, problems, and attempts"
```
