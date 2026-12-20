# Dokumentasi API Monsakun

Dokumen ini untuk tim frontend: cara memanggil backend, apa yang dikirim, dan apa yang diterima.
Terakhir diperbarui: 20 Desember 2026.

Angka di dalam contoh respons (jumlah, tanggal, id) hanyalah contoh. Bentuk datanya yang berlaku.

## Daftar isi

- [Aturan umum](#aturan-umum)
- [Catatan penting untuk frontend](#catatan-penting-untuk-frontend)
- [Cek server](#cek-server)
- [Auth](#auth)
- [Siswa](#siswa)
- [Guru: level](#guru-level)
- [Guru: soal](#guru-soal)
- [Guru: siswa](#guru-siswa)
- [Guru: ringkasan](#guru-ringkasan)
- [Ranking (belum dibuat)](#ranking-belum-dibuat)

## Aturan umum

Alamat dasar saat pengembangan: `http://localhost:3000`. Semua endpoint di bawah diawali `/api`.

Format data
- Semua body request dan respons berupa JSON.
- Request yang punya body wajib mengirim header `Content-Type: application/json`.
- Semua `id` berupa teks 24 karakter heksadesimal, contoh `6b20b302e8faa0cc64ba90b3`.
- Tanggal berformat ISO 8601 UTC, contoh `2026-12-20T04:58:45.000Z`.

Autentikasi
- Endpoint selain daftar, login, dan cek server membutuhkan header `Authorization: Bearer <token>`.
- Token didapat dari login atau daftar, berlaku 7 hari, dan memuat peran pemakai (`student` atau `teacher`).
- Endpoint siswa hanya bisa dipakai token siswa. Endpoint guru (`/api/teacher/...`) hanya bisa dipakai token guru. Token peran yang salah dibalas 403.

Bentuk pesan error
- Semua error berbentuk `{ "message": "..." }`.
- Kegagalan validasi data (400) membawa tambahan `errors`, satu objek per field yang salah:

```json
{
  "message": "Data tidak valid",
  "errors": [
    { "field": "title", "message": "Path `title` is required." },
    { "field": "answers", "message": "jawaban memakai key kartu yang tidak ada" }
  ]
}
```

Teks di dalam `errors[].message` masih campuran Bahasa Indonesia dan Inggris (sebagian pesan bawaan Mongoose). Pakai `field` untuk menaruh pesan di bawah kolom form yang tepat, dan tulis teks sendiri di frontend kalau perlu.

Arti kode status
- 200: berhasil.
- 201: berhasil membuat data baru.
- 204: berhasil, tanpa isi balasan (pakai pada hapus soal).
- 400: data yang dikirim salah atau tidak lengkap.
- 401: belum login, atau token rusak atau kedaluwarsa. Arahkan pemakai ke halaman login.
- 403: sudah login, tetapi tidak berhak (peran salah, atau level masih terkunci).
- 404: data tidak ditemukan, termasuk id yang bentuknya salah.
- 409: konflik dengan data yang sudah ada, misalnya nomor ganda.

Dua pesan yang selalu mungkin muncul di semua endpoint yang butuh login
- 401 `Harus login dulu`: tidak ada token.
- 401 `Token tidak valid atau sudah kedaluarsa`: token rusak atau habis masa berlaku.
- 403 `Kamu tidak punya akses`: peran token tidak cocok dengan endpoint.

## Catatan penting untuk frontend

1. `GET /api/levels` (siswa) mengirim **array langsung**, bukan objek `{ levels: [...] }`. Endpoint guru untuk daftar juga array langsung.
2. Level terbuka bertahap. Level berikutnya terbuka setelah semua soal terbit di level sebelumnya dijawab benar. Cek `unlocked` pada daftar level.
3. Soal berstatus draf (`published: false`) tidak tampil ke siswa. Soal baru yang dibuat guru selalu berstatus draf, dan baru tayang setelah diterbitkan lewat endpoint terbit.
4. Kartu soal diacak oleh server setiap kali soal dibuka. Jangan mengandalkan urutan kartu. Siswa tidak pernah menerima `type` kartu maupun kunci jawaban.
5. `slotCount` ditentukan per soal. Jangan menulis angka slot langsung di kode. Jumlah slot di layar mengikuti `slotCount` dari soal.
6. Jawaban benar atau salah selalu dihitung server. Yang dikirim siswa hanya urutan `key` kartu.
7. `PUT` mengganti **seluruh** data. Field yang tidak dikirim akan terhapus (untuk level: `description` dan `grade`). Form edit harus mengirim semua field, dengan nilai lama sebagai isian awal.
8. Hapus soal dibalas 204 tanpa body. Soal yang sudah pernah dikerjakan siswa tidak bisa dihapus (409). Gunakan terbit atau tarik.
9. Kegagalan simpan karena nomor ganda dibalas 409. Pesan 409 tidak punya `errors`.

## Cek server

### GET /api/health

Siapa yang boleh: semua, tanpa token.

Respons 200:

```json
{ "ok": true }
```

## Auth

### POST /api/auth/register

Siswa mendaftar sendiri. Peran akun yang dibuat selalu `student`. Akun guru tidak dibuat lewat endpoint ini.

Siapa yang boleh: semua, tanpa token.

Body:
- `name` (teks, wajib): nama tampilan.
- `username` (teks, wajib): dipakai untuk login. Huruf besar dan kecil dianggap sama.
- `password` (teks, wajib): minimal 6 karakter.
- `grade` (angka, wajib): 4, 5, atau 6.
- `className` (teks, opsional): nama kelas, contoh `4A`.

Respons 201:

```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": "6b20e0fcc2695b66011855b6",
    "name": "Siswa Tes",
    "username": "siswa1",
    "role": "student",
    "grade": 4,
    "className": "4A"
  }
}
```

Error:
- 400 `Nama, username, dan password wajib diisi`
- 400 `Password minimal 6 karakter`
- 400 `Kelas harus 4, 5, atau 6`
- 409 `Username sudah dipakai`

### POST /api/auth/login

Siapa yang boleh: semua, tanpa token. Berlaku untuk siswa dan guru.

Body:
- `username` (teks, wajib)
- `password` (teks, wajib)

Respons 200: bentuk sama dengan respons daftar (`token` dan `user`). Pakai `user.role` untuk menentukan halaman awal: `student` ke beranda siswa, `teacher` ke dashboard guru.

Error:
- 400 `Username dan password wajib diisi`
- 401 `Username atau password salah`. Pesannya sengaja sama untuk username salah maupun password salah.

### GET /api/auth/me

Data pemakai yang sedang login. Dipakai saat halaman dibuka ulang dan token masih tersimpan.

Siapa yang boleh: siswa dan guru (token wajib).

Respons 200:

```json
{
  "user": {
    "id": "6b20e0fcc2695b66011855b6",
    "name": "Siswa Tes",
    "username": "siswa1",
    "role": "student",
    "grade": 4,
    "className": "4A"
  }
}
```

Error:
- 401 token tidak ada atau tidak valid.
- 404 `User tidak ditemukan`: akun sudah tidak ada. Hapus token dan arahkan ke login.

## Siswa

Semua endpoint di bagian ini hanya untuk token siswa.

### GET /api/levels

Daftar level beserta progres siswa yang sedang login.

Respons 200 (array, diurutkan menurut `number`):

```json
[
  {
    "id": "6b20b302e8faa0cc64ba90b3",
    "number": 1,
    "title": "Penjumlahan dan Pengurangan",
    "description": "Soal cerita satu langkah dengan + dan -",
    "grade": 4,
    "total": 10,
    "solvedCount": 0,
    "unlocked": true
  },
  {
    "id": "6b20b302e8faa0cc64ba90b4",
    "number": 2,
    "title": "Perkalian dan Pembagian",
    "description": "Soal cerita satu langkah dengan x dan :",
    "grade": 4,
    "total": 10,
    "solvedCount": 0,
    "unlocked": false
  }
]
```

- `total`: jumlah soal terbit di level itu.
- `solvedCount`: jumlah soal di level itu yang sudah pernah dijawab benar.
- `unlocked`: `false` berarti level terkunci. Tampilkan sebagai terkunci, jangan buka halamannya.

### GET /api/levels/:levelId/problems

Daftar soal terbit di satu level, dengan tanda sudah benar atau belum.

Parameter URL: `levelId` (id level).

Respons 200:

```json
{
  "level": {
    "id": "6b20b302e8faa0cc64ba90b3",
    "number": 1,
    "title": "Penjumlahan dan Pengurangan",
    "description": "Soal cerita satu langkah dengan + dan -",
    "grade": 4,
    "total": 10,
    "solvedCount": 1,
    "unlocked": true
  },
  "problems": [
    { "id": "6b20b7f0245ea60f49c3d9c5", "order": 1, "expression": "5 + 3", "solved": true },
    { "id": "6b20b7f0245ea60f49c3d9c6", "order": 2, "expression": "9 - 4", "solved": false }
  ]
}
```

Error:
- 404 `Level tidak ditemukan`
- 403 `Selesaikan level sebelumnya dulu`

### GET /api/problems/:problemId

Satu soal untuk dikerjakan. Hanya soal terbit yang bisa dibuka.

Parameter URL: `problemId` (id soal).

Respons 200 (tidak dibungkus objek lain):

```json
{
  "id": "6b20b7f1245ea60f49c3d9d0",
  "levelId": "6b20b302e8faa0cc64ba90b4",
  "order": 2,
  "instruction": "Buatlah soal cerita yang dapat diselesaikan dengan 24 : 4",
  "expression": "24 : 4",
  "slotCount": 3,
  "cards": [
    { "key": "c6", "text": "Ada 4 kue." },
    { "key": "c2", "text": "Kue dibagikan sama rata kepada 4 anak." },
    { "key": "c4", "text": "Setiap anak mendapat 4 kue." },
    { "key": "c3", "text": "Berapa kue yang didapat setiap anak?" },
    { "key": "c1", "text": "Ada 24 kue." },
    { "key": "c5", "text": "Berapa anak yang mendapat kue?" }
  ],
  "solved": false
}
```

- `cards`: semua kartu, termasuk pengecoh, urutannya diacak server.
- `solved`: apakah soal ini pernah dijawab benar oleh siswa ini.

Error:
- 404 `Soal tidak ditemukan`
- 403 `Selesaikan level sebelumnya dulu`

### POST /api/attempts

Siswa menekan "Periksa": mengirim susunan kartu, server menilai benar atau salah.

Body:
- `problemId` (teks, wajib): id soal.
- `selectedCards` (array teks, wajib): `key` kartu menurut urutan slot. Jumlahnya harus sama dengan `slotCount` soal.

```json
{ "problemId": "6b20b7f0245ea60f49c3d9c5", "selectedCards": ["c1", "c2", "c3"] }
```

Respons 201:

```json
{
  "isCorrect": true,
  "solvedCount": 1,
  "total": 10,
  "levelCompleted": false
}
```

- `isCorrect`: hasil penilaian server.
- `solvedCount` dan `total`: progres level soal itu **setelah** jawaban ini.
- `levelCompleted`: `true` kalau semua soal level itu sudah benar. Saat itu level berikutnya terbuka.
- Jawaban salah juga disimpan sebagai percobaan, tetapi tidak menambah `solvedCount`. Menjawab benar dua kali pada soal yang sama tidak menambah `solvedCount`.

Error:
- 400 `Pilih tepat N kartu` (N berisi `slotCount` soal itu): jumlah kartu salah, atau bukan array teks.
- 404 `Soal tidak ditemukan`
- 403 `Selesaikan level sebelumnya dulu`

## Guru: level

Semua endpoint di bagian ini hanya untuk token guru.

### GET /api/teacher/levels

Daftar semua level beserta jumlah soalnya.

Respons 200 (array diurutkan menurut `number`):

```json
[
  {
    "id": "6b20b302e8faa0cc64ba90b3",
    "number": 1,
    "title": "Penjumlahan dan Pengurangan",
    "description": "Soal cerita satu langkah dengan + dan -",
    "grade": 4,
    "totalProblems": 10,
    "publishedProblems": 10
  }
]
```

- `totalProblems`: semua soal, termasuk draf.
- `publishedProblems`: hanya yang terbit.

### POST /api/teacher/levels

Menambah level baru.

Body:
- `number` (angka bulat, wajib, minimal 1): urutan level. Harus unik.
- `title` (teks, wajib).
- `description` (teks, opsional).
- `grade` (angka, opsional): 4, 5, atau 6.

Respons 201:

```json
{
  "id": "6b2789207286ea2938943a8b",
  "number": 4,
  "title": "Level Uji",
  "description": "hanya untuk uji",
  "grade": 4
}
```

Error:
- 400 `Data tidak valid` dengan `errors`.
- 409 `Nomor sudah terpakai`

### PUT /api/teacher/levels/:levelId

Mengubah level. **Mengganti seluruh data**: kirim keempat field. `description` dan `grade` yang tidak dikirim akan terhapus.

Parameter URL: `levelId`.

Body: sama seperti tambah level.

Respons 200: bentuk sama seperti respons tambah level.

Catatan: mengubah `number` mengubah urutan level untuk semua siswa. Minta konfirmasi di antarmuka sebelum menyimpan.

Error:
- 404 `Level tidak ditemukan`
- 400 `Data tidak valid` dengan `errors`.
- 409 `Nomor sudah terpakai`

Belum ada endpoint hapus level.

## Guru: soal

Semua endpoint di bagian ini hanya untuk token guru.

### GET /api/teacher/levels/:levelId/problems

Daftar soal satu level, **termasuk draf**, diurutkan menurut `order`. Isinya ringkas, tanpa kartu dan kunci jawaban.

Parameter URL: `levelId`.

Respons 200:

```json
[
  {
    "id": "6b20b7f0245ea60f49c3d9c5",
    "levelId": "6b20b302e8faa0cc64ba90b3",
    "order": 1,
    "instruction": "Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3",
    "expression": "5 + 3",
    "slotCount": 3,
    "published": true
  }
]
```

Error:
- 404 `Level tidak ditemukan`

### GET /api/teacher/problems/:problemId

Detail lengkap satu soal, termasuk jenis kartu dan kunci jawaban. Dipakai untuk mengisi form edit.

Parameter URL: `problemId`.

Respons 200:

```json
{
  "id": "6b20b7f0245ea60f49c3d9c5",
  "levelId": "6b20b302e8faa0cc64ba90b3",
  "order": 1,
  "instruction": "Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3",
  "expression": "5 + 3",
  "slotCount": 3,
  "published": true,
  "cards": [
    { "key": "c1", "text": "Rina punya 5 apel.", "type": "existence" },
    { "key": "c2", "text": "Ibu memberi Rina 3 apel lagi.", "type": "relation" },
    { "key": "c3", "text": "Berapa apel Rina sekarang?", "type": "question" },
    { "key": "c4", "text": "Rina punya 3 apel.", "type": "existence" }
  ],
  "answers": [["c1", "c2", "c3"]]
}
```

- `cards[].type`: `existence` (kalimat keberadaan), `relation` (kalimat hubungan atau perubahan), atau `question` (kalimat pertanyaan).
- `answers`: array berisi urutan `key` yang benar. Lebih dari satu elemen berarti ada jawaban alternatif.

Error:
- 404 `Soal tidak ditemukan`

### POST /api/teacher/levels/:levelId/problems

Menambah soal ke satu level. Soal baru **selalu berstatus draf**. Field `published`, `levelId`, dan `createdBy` di body diabaikan.

Parameter URL: `levelId`.

Body (enam field, semuanya wajib):
- `order` (angka bulat 1 sampai 10): nomor soal di dalam level. Unik per level.
- `instruction` (teks): tugas untuk siswa.
- `expression` (teks): contoh `5 + 3` atau `4 x 3 - 2`.
- `slotCount` (angka, minimal 1): jumlah slot.
- `cards` (array objek `{ key, text, type }`): semua kartu, termasuk pengecoh.
- `answers` (array dari array teks): minimal satu jawaban benar.

Aturan yang diperiksa server:
- `key` kartu tidak boleh ganda.
- `answers` minimal berisi satu jawaban.
- Panjang tiap jawaban sama dengan `slotCount`.
- Semua `key` di `answers` harus ada di `cards`.
- `type` kartu hanya `existence`, `relation`, atau `question`.

Contoh body:

```json
{
  "order": 1,
  "instruction": "Buatlah soal cerita yang dapat diselesaikan dengan 2 + 2",
  "expression": "2 + 2",
  "slotCount": 3,
  "cards": [
    { "key": "c1", "text": "Ada 2 apel.", "type": "existence" },
    { "key": "c2", "text": "Ibu memberi 2 apel lagi.", "type": "relation" },
    { "key": "c3", "text": "Berapa apel sekarang?", "type": "question" },
    { "key": "c4", "text": "Ada 5 jeruk.", "type": "existence" }
  ],
  "answers": [["c1", "c2", "c3"]]
}
```

Respons 201: bentuk sama seperti detail soal, dengan `published: false`.

Error:
- 404 `Level tidak ditemukan`
- 400 `Data tidak valid` dengan `errors` (satu entri per aturan yang dilanggar).
- 409 `Nomor sudah terpakai`: nomor `order` itu sudah ada di level ini.

### PUT /api/teacher/problems/:problemId

Mengubah soal. **Mengganti seluruh isi soal**: kirim keenam field, sama seperti tambah soal. `published`, `levelId`, dan `createdBy` tidak bisa diubah lewat endpoint ini.

Parameter URL: `problemId`.

Respons 200: bentuk sama seperti detail soal.

Catatan: mengubah `answers` tidak menghitung ulang percobaan lama siswa.

Error:
- 404 `Soal tidak ditemukan`
- 400 `Data tidak valid` dengan `errors`.
- 409 `Nomor sudah terpakai`

### PATCH /api/teacher/problems/:problemId/publish

Menerbitkan atau menarik soal.

Parameter URL: `problemId`.

Body:
- `published` (boolean, wajib): `true` untuk menerbitkan, `false` untuk menarik. Teks `"true"` atau angka `1` ditolak.

```json
{ "published": true }
```

Respons 200: ringkasan soal (tanpa kartu dan jawaban).

```json
{
  "id": "6b20b7f0245ea60f49c3d9c5",
  "levelId": "6b20b302e8faa0cc64ba90b3",
  "order": 1,
  "instruction": "Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3",
  "expression": "5 + 3",
  "slotCount": 3,
  "published": true
}
```

Error:
- 404 `Soal tidak ditemukan`
- 400 `Data tidak valid`: `published` bukan `true` atau `false`.

### DELETE /api/teacher/problems/:problemId

Menghapus soal. Soal yang sudah pernah dikerjakan siswa tidak boleh dihapus.

Parameter URL: `problemId`.

Respons 204: tanpa body.

Error:
- 404 `Soal tidak ditemukan`
- 409 `Soal sudah dikerjakan siswa, tarik soal (published: false) daripada menghapusnya`

## Guru: siswa

Semua endpoint di bagian ini hanya untuk token guru. Akun guru tidak pernah muncul sebagai siswa, dan id akun guru dibalas 404 di endpoint siswa.

### GET /api/teacher/students

Daftar siswa beserta ringkasan progres, diurutkan menurut nama.

Parameter query (opsional): `className` (satu teks), contoh `?className=4A`. Tanpa parameter, semua siswa tampil. Kelas yang tidak ada dibalas `[]` dengan status 200.

Respons 200:

```json
[
  {
    "id": "6b20e0fcc2695b66011855b6",
    "name": "Siswa Tes",
    "username": "siswa1",
    "grade": 4,
    "className": "4A",
    "createdAt": "2026-12-19T10:00:00.000Z",
    "totalProblems": 30,
    "solvedCount": 10,
    "attemptCount": 14,
    "lastAttemptAt": "2026-12-20T04:58:45.000Z"
  }
]
```

- `totalProblems`: jumlah semua soal terbit.
- `solvedCount`: jumlah soal terbit yang pernah dijawab benar oleh siswa itu.
- `attemptCount`: jumlah seluruh percobaan, benar maupun salah.
- `lastAttemptAt`: waktu percobaan terakhir, atau `null` kalau belum pernah mencoba.

Catatan: ringkasan di daftar ini hanya total. Progres per level ada di `GET /api/teacher/students/:userId`.

Error:
- 400 `Parameter className harus berupa satu teks`: parameter diulang atau bukan teks.

### GET /api/teacher/students/:userId

Profil satu siswa dan progres per level.

Parameter URL: `userId`.

Respons 200:

```json
{
  "student": {
    "id": "6b20e0fcc2695b66011855b6",
    "name": "Siswa Tes",
    "username": "siswa1",
    "grade": 4,
    "className": "4A",
    "createdAt": "2026-12-19T10:00:00.000Z"
  },
  "levels": [
    {
      "id": "6b20b302e8faa0cc64ba90b3",
      "number": 1,
      "title": "Penjumlahan dan Pengurangan",
      "description": "Soal cerita satu langkah dengan + dan -",
      "grade": 4,
      "total": 10,
      "solvedCount": 10,
      "unlocked": true
    }
  ]
}
```

`levels` berbentuk sama seperti `GET /api/levels` milik siswa.

Error:
- 404 `Siswa tidak ditemukan`

### GET /api/teacher/students/:userId/attempts

Riwayat jawaban satu siswa, terbaru dulu. Dibatasi 200 percobaan terakhir.

Parameter URL: `userId`.

Respons 200:

```json
[
  {
    "id": "6b2790a07286ea2938943b01",
    "levelId": "6b20b302e8faa0cc64ba90b3",
    "problemId": "6b20b7f0245ea60f49c3d9c6",
    "order": 2,
    "expression": "9 - 4",
    "selectedCards": ["c3", "c2", "c1"],
    "isCorrect": false,
    "createdAt": "2026-12-20T04:58:45.000Z"
  }
]
```

- `order` dan `expression` bernilai `null` kalau soalnya sudah tidak ada.

Error:
- 404 `Siswa tidak ditemukan`

## Guru: ringkasan

### GET /api/teacher/summary

Angka ringkasan untuk dashboard guru. Hanya untuk token guru.

Respons 200:

```json
{
  "studentCount": 2,
  "levelCount": 3,
  "problemCount": 30,
  "publishedProblemCount": 30,
  "attemptCount": 25,
  "correctAttemptCount": 12
}
```

- `studentCount`: hanya akun siswa, guru tidak dihitung.
- Jumlah draf = `problemCount - publishedProblemCount`.

## Ranking (belum dibuat)

Endpoint ranking siswa (`GET /api/ranking?className=`) **belum dibuat**. Bentuk respons akan ditambahkan di sini setelah selesai. Urutannya direncanakan menurut jumlah soal benar terbanyak, lalu jumlah percobaan paling sedikit.
