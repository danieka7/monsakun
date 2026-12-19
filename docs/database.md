# Rancangan Database Monsakun

Database: **MongoDB Atlas** (cloud), diakses lewat API Express + Mongoose (`backend/`).

Ada 4 collection: `users`, `levels`, `problems`, `attempts`.
Progres siswa dan ranking tidak disimpan terpisah, tetapi dihitung dari `attempts` (lihat bagian Query).

## Diagram relasi

```mermaid
erDiagram
    users ||--o{ attempts : "mengerjakan"
    users ||--o{ problems : "membuat (guru)"
    levels ||--o{ problems : "berisi 10"
    problems ||--o{ attempts : "dijawab di"

    users {
        ObjectId _id
        string name
        string username UK
        string passwordHash
        string role "student | teacher"
        number grade "4"
        string className
        date createdAt
    }
    levels {
        ObjectId _id
        number number UK "1, 2, 3, ..."
        string title
        string description
        number grade
    }
    problems {
        ObjectId _id
        ObjectId levelId FK
        number order "1-10 di dalam level"
        string instruction
        string expression
        number slotCount
        array cards "embedded"
        array answers "embedded, >= 1 alternatif"
        ObjectId createdBy FK
        boolean published
    }
    attempts {
        ObjectId _id
        ObjectId userId FK
        ObjectId problemId FK
        ObjectId levelId FK
        array selectedCards
        boolean isCorrect
        date createdAt
    }
```

## Cara kerja soal Monsakun

Siswa diberi tugas, misalnya *"Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3"*.
Siswa memilih kartu kalimat dan menyusunnya ke dalam slot.
Sebagian kartu adalah pengecoh.
Jawaban benar disimpan sebagai daftar urutan kartu, sehingga satu soal bisa punya lebih dari satu jawaban benar.

## Collection

### `users`

| Field | Tipe | Keterangan |
|---|---|---|
| `_id` | ObjectId | |
| `name` | String, wajib | Nama tampilan |
| `username` | String, wajib, unik | Untuk login |
| `passwordHash` | String, wajib | Hash bcrypt, jangan simpan password asli |
| `role` | String, enum `student`, `teacher` | `teacher` = admin/pembuat soal |
| `grade` | Number, enum 4 | Hanya untuk siswa; selalu 4, diisi server saat register |
| `className` | String | Contoh `4A`, untuk uji coba satu kelas dan filter ranking |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

### `levels`

| Field | Tipe | Keterangan |
|---|---|---|
| `_id` | ObjectId | |
| `number` | Number, wajib, unik | Urutan level; level N terbuka jika level N-1 selesai |
| `title` | String, wajib | Contoh `Penjumlahan` |
| `description` | String | |
| `grade` | Number, enum 4 | Kelas sasaran |

Minimal 3 level: 1 = penjumlahan & pengurangan, 2 = perkalian & pembagian, 3 = soal dua langkah (campuran).

### `problems`

| Field | Tipe | Keterangan |
|---|---|---|
| `_id` | ObjectId | |
| `levelId` | ObjectId -> `levels`, wajib | |
| `order` | Number 1-10, wajib | Unik bersama `levelId` |
| `instruction` | String, wajib | Tugas untuk siswa |
| `expression` | String, wajib | Contoh `5 + 3` atau `4 x 3 - 2` |
| `slotCount` | Number, wajib | 3 untuk soal satu langkah, 4 untuk dua langkah |
| `cards` | Array subdokumen, wajib | Semua kartu, termasuk pengecoh |
| `cards[].key` | String | ID kartu di dalam soal, contoh `c1` |
| `cards[].text` | String | Kalimat kartu |
| `cards[].type` | String, enum `existence`, `relation`, `question` | Jenis kalimat |
| `answers` | Array of array of String, minimal 1 | Setiap elemen = satu urutan `key` yang benar |
| `createdBy` | ObjectId -> `users` | Guru pembuat |
| `published` | Boolean, default `false` | Soal draft tidak tampil ke siswa |
| `createdAt`, `updatedAt` | Date | |

Contoh dokumen:

```json
{
  "levelId": "ObjectId(level 1)",
  "order": 1,
  "instruction": "Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3",
  "expression": "5 + 3",
  "slotCount": 3,
  "cards": [
    { "key": "c1", "text": "Rina punya 5 apel.", "type": "existence" },
    { "key": "c2", "text": "Ibu memberi Rina 3 apel lagi.", "type": "relation" },
    { "key": "c3", "text": "Berapa apel Rina sekarang?", "type": "question" },
    { "key": "c4", "text": "Budi punya 3 apel.", "type": "existence" },
    { "key": "c5", "text": "Rina memberi Budi 3 apel.", "type": "relation" },
    { "key": "c6", "text": "Berapa apel mereka semua?", "type": "question" }
  ],
  "answers": [
    ["c1", "c2", "c3"],
    ["c1", "c4", "c6"]
  ],
  "published": true
}
```

Validasi saat guru menyimpan soal:
- setiap `answers[i]` panjangnya sama dengan `slotCount`;
- setiap `key` di `answers` ada di `cards`.

### `attempts`

Satu dokumen untuk setiap kali siswa menekan "Periksa".

| Field | Tipe | Keterangan |
|---|---|---|
| `_id` | ObjectId | |
| `userId` | ObjectId -> `users`, wajib | |
| `problemId` | ObjectId -> `problems`, wajib | |
| `levelId` | ObjectId -> `levels`, wajib | Disalin dari soal agar query per level tidak perlu join |
| `selectedCards` | Array of String | Urutan `key` yang dipilih siswa |
| `isCorrect` | Boolean | Dihitung di server, bukan dikirim oleh klien |
| `createdAt` | Date | |

Pemeriksaan jawaban di server: benar jika `selectedCards` sama persis (urutan dan isi) dengan salah satu elemen `answers`.
`answers` tidak boleh dikirim ke klien siswa.

## Index

| Collection | Index | Kegunaan |
|---|---|---|
| `users` | `{ username: 1 }` unik | Login |
| `levels` | `{ number: 1 }` unik | Urutan level |
| `problems` | `{ levelId: 1, order: 1 }` unik | Daftar soal per level, cegah nomor ganda |
| `attempts` | `{ userId: 1, problemId: 1 }` | Progres siswa |
| `attempts` | `{ isCorrect: 1, userId: 1 }` | Ranking |

## Query penting

**Soal yang sudah diselesaikan siswa di satu level** (untuk progres dan membuka level berikutnya):

```js
Attempt.distinct("problemId", { userId, levelId, isCorrect: true });
// level selesai jika hasilnya berisi 10 soal
```

**Ranking** (bonus): urut berdasarkan jumlah soal benar, lalu jumlah percobaan paling sedikit.

```js
Attempt.aggregate([
  { $group: {
      _id: "$userId",
      solved: { $addToSet: { $cond: ["$isCorrect", "$problemId", null] } },
      tries: { $sum: 1 } } },
  { $project: { solvedCount: { $size: { $setDifference: ["$solved", [null]] } }, tries: 1 } },
  { $sort: { solvedCount: -1, tries: 1 } },
  { $limit: 20 },
  { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
  { $unwind: "$user" },
  { $project: { name: "$user.name", className: "$user.className", solvedCount: 1, tries: 1 } }
]);
```

Untuk ranking per kelas, tambahkan `$match` pada `user.className` setelah `$unwind` dan pindahkan `$limit` ke akhir.

## Akses per peran

| Data | Siswa | Guru |
|---|---|---|
| `levels` | baca | baca, tulis |
| `problems` | baca yang `published`, tanpa `answers` | baca, tulis, hapus |
| `attempts` | buat & baca milik sendiri | baca semua |
| `users` | baca diri sendiri | baca semua siswa |
