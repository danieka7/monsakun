# Panduan Seed Data Monsakun

## Apa itu seed data?

**Seed data** adalah data awal yang dimasukkan ke database lewat script, bukan diketik satu per satu.
Tanpa seed, database masih kosong. Akibatnya siswa tidak punya soal untuk dikerjakan, dan frontend tidak bisa dicoba.

Tugas mewajibkan minimal **3 level** dengan **10 soal** per level.
Ketiga level ini dimasukkan lewat seed:

| Level | Judul | Jenis soal | Slot |
|---|---|---|---|
| 1 | Penjumlahan dan Pengurangan | satu langkah, `+` dan `-` | 3 |
| 2 | Perkalian dan Pembagian | satu langkah, `x` dan `:` | 3 |
| 3 | Soal Dua Langkah | operasi campuran, contoh `4 x 3 - 2` | 4 |

Keuntungan memakai script:
- Semua anggota kelompok bisa mengisi database yang sama dengan satu perintah.
- Kalau ada soal yang salah, perbaiki di file, lalu jalankan ulang.
- Data soal tersimpan di git, jadi tidak hilang.

## Cara kerja

```mermaid
flowchart LR
    A[seed/levels.js<br/>data 3 level + 30 soal] --> B[scripts/seed.js]
    C[(akun guru<br/>di Atlas)] --> B
    B -->|level sudah ada?<br/>perbarui, kalau belum buat| D[(levels)]
    B -->|soal sudah ada?<br/>perbarui, kalau belum buat| E[(problems)]
```

Script mencari level berdasarkan `number`, dan soal berdasarkan `levelId` + `order`.
Kalau sudah ada, datanya diperbarui. Kalau belum ada, dibuat baru.
Karena itu script **aman dijalankan berulang**: tidak ada level atau soal dobel, dan data `attempts` siswa tidak terhapus.

Semua soal seed langsung diterbitkan (`published: true`) dan dicatat sebagai buatan guru pertama di database.

## Mengenal bentuk satu soal

Contoh soal nomor 1 di level 1:

```js
{
  order: 1,                 // nomor soal di dalam level (1-10)
  expression: "5 + 3",      // operasi yang harus dibuat siswa
  slotCount: 3,             // jumlah slot yang harus diisi
  cards: [
    { key: "c1", type: "existence", text: "Rina punya 5 apel." },
    { key: "c2", type: "relation", text: "Ibu memberi Rina 3 apel lagi." },
    { key: "c3", type: "question", text: "Berapa apel Rina sekarang?" },
    { key: "c4", type: "existence", text: "Rina punya 3 apel." },          // pengecoh
    { key: "c5", type: "relation", text: "Rina memakan 3 apel." },         // pengecoh
    { key: "c6", type: "question", text: "Berapa apel yang dimakan Rina?" }, // pengecoh
  ],
  answers: [["c1", "c2", "c3"]], // urutan kartu yang benar
}
```

- `instruction` tidak perlu ditulis. Script membuatnya otomatis: *"Buatlah soal cerita yang dapat diselesaikan dengan 5 + 3"*.
- Jenis kartu: `existence` = kalimat keberadaan ("Rina punya 5 apel"), `relation` = kalimat hubungan atau perubahan ("Ibu memberi 3 apel lagi"), `question` = kalimat pertanyaan.
- Kartu yang tidak dipakai di jawaban mana pun adalah **pengecoh**. Pengecoh dibuat mirip, misalnya angka tertukar, operasi terbalik, atau pertanyaan yang salah.
- Kalau ada lebih dari satu susunan yang benar, tulis semuanya di `answers`. Contohnya soal `7 + 6` (siswa laki-laki dan perempuan): dua kalimat keberadaan boleh ditukar urutannya, jadi ada 2 jawaban.

Aturan yang dipakai di data ini:
- Urutan cerita mengikuti urutan operasi. Untuk `5 + 7 - 3`, kartu "7 datang" harus sebelum "3 pergi".
- Perkalian `4 x 6` berarti **4 kelompok, masing-masing 6**, sesuai cara SD di Indonesia. Jadi "Ada 6 kotak, setiap kotak berisi 4 pensil" dianggap salah untuk `4 x 6`.
- Soal dua langkah memakai 4 slot: keberadaan, hubungan, hubungan, pertanyaan.

> **Penting:** semua 30 soal di bawah ditulis sebagai contoh.
> Baca dan periksa dulu, terutama kalimat pengecoh, sebelum dipakai ke siswa.
> Kalau ada pengecoh yang ternyata juga benar, tambahkan susunannya ke `answers`, atau ubah kalimatnya.

## Langkah 1: Pastikan akun guru sudah ada

Script seed butuh akun guru untuk mengisi `createdBy`.
Kalau belum pernah membuat akun guru, jalankan dari folder `backend`:

```powershell
node --env-file=.env scripts/createTeacher.js guru1 passwordguru "Bu Sari"
```

Ganti username, password, dan nama sesuai kebutuhan.

## Langkah 2: Buat file data `backend/seed/levels.js`

Buat folder `seed` di dalam `backend`, lalu buat file `levels.js` berisi:

```js
// Data awal: 3 level, masing-masing 10 soal.
// Aturan menulis soal:
// - key kartu berurutan c1, c2, c3, ...
// - setiap jawaban di `answers` adalah urutan key kartu, panjangnya sama dengan slotCount
// - kalau ada lebih dari satu susunan yang benar, tulis semuanya di `answers`
// - kartu yang tidak ada di jawaban mana pun adalah pengecoh
export default [
  {
    number: 1,
    title: "Penjumlahan dan Pengurangan",
    description: "Soal cerita satu langkah dengan + dan -",
    grade: 4,
    problems: [
      {
        order: 1,
        expression: "5 + 3",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Rina punya 5 apel." },
          { key: "c2", type: "relation", text: "Ibu memberi Rina 3 apel lagi." },
          { key: "c3", type: "question", text: "Berapa apel Rina sekarang?" },
          { key: "c4", type: "existence", text: "Rina punya 3 apel." },
          { key: "c5", type: "relation", text: "Rina memakan 3 apel." },
          { key: "c6", type: "question", text: "Berapa apel yang dimakan Rina?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 2,
        expression: "9 - 4",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 9 burung di pohon." },
          { key: "c2", type: "relation", text: "4 burung terbang pergi." },
          { key: "c3", type: "question", text: "Berapa burung yang masih di pohon?" },
          { key: "c4", type: "relation", text: "4 burung lagi datang ke pohon." },
          { key: "c5", type: "existence", text: "Ada 4 burung di pohon." },
          { key: "c6", type: "question", text: "Berapa burung yang terbang pergi?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 3,
        expression: "7 + 6",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Di kelas ada 7 siswa laki-laki." },
          { key: "c2", type: "existence", text: "Di kelas ada 6 siswa perempuan." },
          { key: "c3", type: "question", text: "Berapa jumlah semua siswa di kelas?" },
          { key: "c4", type: "question", text: "Berapa lebih banyak siswa laki-laki daripada siswa perempuan?" },
          { key: "c5", type: "existence", text: "Di kelas ada 13 meja." },
        ],
        // Dua kalimat keberadaan boleh ditukar urutannya.
        answers: [["c1", "c2", "c3"], ["c2", "c1", "c3"]],
      },
      {
        order: 4,
        expression: "12 - 5",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Dimas punya 12 kelereng." },
          { key: "c2", type: "relation", text: "Dimas memberikan 5 kelereng kepada Andi." },
          { key: "c3", type: "question", text: "Berapa kelereng Dimas sekarang?" },
          { key: "c4", type: "relation", text: "Andi memberikan 5 kelereng kepada Dimas." },
          { key: "c5", type: "question", text: "Berapa kelereng Dimas dan Andi semuanya?" },
          { key: "c6", type: "existence", text: "Andi punya 5 kelereng." },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 5,
        expression: "15 + 8",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Di rak ada 15 buku." },
          { key: "c2", type: "relation", text: "Bu Guru menaruh 8 buku lagi di rak." },
          { key: "c3", type: "question", text: "Berapa buku di rak sekarang?" },
          { key: "c4", type: "relation", text: "Siswa meminjam 8 buku dari rak." },
          { key: "c5", type: "existence", text: "Di rak ada 8 buku." },
          { key: "c6", type: "question", text: "Berapa buku yang ditaruh Bu Guru?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 6,
        expression: "20 - 7",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Kakak punya 20 stiker." },
          { key: "c2", type: "existence", text: "Adik punya 7 stiker." },
          { key: "c3", type: "question", text: "Berapa lebih banyak stiker Kakak daripada stiker Adik?" },
          { key: "c4", type: "question", text: "Berapa stiker Kakak dan Adik semuanya?" },
          { key: "c5", type: "existence", text: "Adik punya 13 stiker." },
        ],
        answers: [["c1", "c2", "c3"], ["c2", "c1", "c3"]],
      },
      {
        order: 7,
        expression: "6 + 9",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 6 ikan di akuarium." },
          { key: "c2", type: "relation", text: "Ayah memasukkan 9 ikan lagi ke akuarium." },
          { key: "c3", type: "question", text: "Berapa ikan di akuarium sekarang?" },
          { key: "c4", type: "relation", text: "6 ikan diambil dari akuarium." },
          { key: "c5", type: "existence", text: "Ada 15 ikan di akuarium." },
          { key: "c6", type: "question", text: "Berapa ikan yang dimasukkan Ayah?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 8,
        expression: "25 - 10",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Di parkiran ada 25 sepeda." },
          { key: "c2", type: "relation", text: "10 sepeda keluar dari parkiran." },
          { key: "c3", type: "question", text: "Berapa sepeda di parkiran sekarang?" },
          { key: "c4", type: "relation", text: "10 sepeda masuk ke parkiran." },
          { key: "c5", type: "existence", text: "Di parkiran ada 10 sepeda." },
          { key: "c6", type: "question", text: "Berapa sepeda yang keluar dari parkiran?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 9,
        expression: "14 + 9",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Pak Tani memetik 14 jeruk." },
          { key: "c2", type: "existence", text: "Bu Tani memetik 9 jeruk." },
          { key: "c3", type: "question", text: "Berapa jeruk yang mereka petik semuanya?" },
          { key: "c4", type: "question", text: "Berapa selisih jeruk Pak Tani dan Bu Tani?" },
          { key: "c5", type: "existence", text: "Bu Tani memetik 5 jeruk." },
        ],
        answers: [["c1", "c2", "c3"], ["c2", "c1", "c3"]],
      },
      {
        order: 10,
        expression: "30 - 12",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ibu membuat 30 kue." },
          { key: "c2", type: "relation", text: "Ibu menjual 12 kue." },
          { key: "c3", type: "question", text: "Berapa kue yang tersisa?" },
          { key: "c4", type: "relation", text: "Adik dan teman-temannya memakan 12 kue." },
          { key: "c5", type: "relation", text: "Ibu membuat 12 kue lagi." },
          { key: "c6", type: "existence", text: "Ibu membuat 18 kue." },
        ],
        // Dua kalimat hubungan yang berbeda sama-sama mengurangi 12 kue.
        answers: [["c1", "c2", "c3"], ["c1", "c4", "c3"]],
      },
    ],
  },
  {
    number: 2,
    title: "Perkalian dan Pembagian",
    description: "Soal cerita satu langkah dengan x dan :",
    grade: 4,
    problems: [
      {
        order: 1,
        expression: "4 x 6",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 4 kotak pensil." },
          { key: "c2", type: "relation", text: "Setiap kotak berisi 6 pensil." },
          { key: "c3", type: "question", text: "Berapa pensil semuanya?" },
          { key: "c4", type: "existence", text: "Ada 6 kotak pensil." },
          { key: "c5", type: "relation", text: "Setiap kotak berisi 4 pensil." },
          { key: "c6", type: "question", text: "Berapa kotak pensil semuanya?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 2,
        expression: "24 : 4",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 24 kue." },
          { key: "c2", type: "relation", text: "Kue dibagikan sama rata kepada 4 anak." },
          { key: "c3", type: "question", text: "Berapa kue yang didapat setiap anak?" },
          { key: "c4", type: "relation", text: "Setiap anak mendapat 4 kue." },
          { key: "c5", type: "question", text: "Berapa anak yang mendapat kue?" },
          { key: "c6", type: "existence", text: "Ada 4 kue." },
        ],
        // Dua jenis pembagian: dibagi ke 4 anak, atau setiap anak dapat 4.
        answers: [["c1", "c2", "c3"], ["c1", "c4", "c5"]],
      },
      {
        order: 3,
        expression: "5 x 3",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 5 piring." },
          { key: "c2", type: "relation", text: "Di setiap piring ada 3 roti." },
          { key: "c3", type: "question", text: "Berapa roti semuanya?" },
          { key: "c4", type: "relation", text: "Di setiap piring ada 5 roti." },
          { key: "c5", type: "existence", text: "Ada 3 piring." },
          { key: "c6", type: "question", text: "Berapa piring semuanya?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 4,
        expression: "18 : 3",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 18 kelereng." },
          { key: "c2", type: "relation", text: "Setiap kantong diisi 3 kelereng." },
          { key: "c3", type: "question", text: "Berapa kantong yang dibutuhkan?" },
          { key: "c4", type: "relation", text: "Setiap kantong diisi 6 kelereng." },
          { key: "c5", type: "question", text: "Berapa kelereng semuanya?" },
          { key: "c6", type: "existence", text: "Ada 3 kantong." },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 5,
        expression: "7 x 4",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 7 mobil mainan." },
          { key: "c2", type: "relation", text: "Setiap mobil mainan punya 4 roda." },
          { key: "c3", type: "question", text: "Berapa roda semuanya?" },
          { key: "c4", type: "existence", text: "Ada 4 mobil mainan." },
          { key: "c5", type: "relation", text: "Kakak membeli 4 mobil mainan lagi." },
          { key: "c6", type: "question", text: "Berapa mobil mainan semuanya?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 6,
        expression: "30 : 5",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 30 buku tulis." },
          { key: "c2", type: "relation", text: "Buku tulis dibagikan sama rata kepada 5 siswa." },
          { key: "c3", type: "question", text: "Berapa buku tulis yang didapat setiap siswa?" },
          { key: "c4", type: "relation", text: "Setiap siswa mendapat 5 buku tulis." },
          { key: "c5", type: "question", text: "Berapa siswa yang mendapat buku tulis?" },
          { key: "c6", type: "existence", text: "Ada 5 buku tulis." },
        ],
        answers: [["c1", "c2", "c3"], ["c1", "c4", "c5"]],
      },
      {
        order: 7,
        expression: "6 x 8",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 6 tim." },
          { key: "c2", type: "relation", text: "Setiap tim terdiri dari 8 anak." },
          { key: "c3", type: "question", text: "Berapa anak semuanya?" },
          { key: "c4", type: "relation", text: "Setiap tim terdiri dari 6 anak." },
          { key: "c5", type: "existence", text: "Ada 8 tim." },
          { key: "c6", type: "question", text: "Berapa tim semuanya?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 8,
        expression: "36 : 9",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 36 telur." },
          { key: "c2", type: "relation", text: "Setiap wadah diisi 9 telur." },
          { key: "c3", type: "question", text: "Berapa wadah yang dibutuhkan?" },
          { key: "c4", type: "relation", text: "9 telur pecah." },
          { key: "c5", type: "question", text: "Berapa telur yang tersisa?" },
          { key: "c6", type: "existence", text: "Ada 9 telur." },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 9,
        expression: "3 x 9",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Rina membeli 3 bungkus permen." },
          { key: "c2", type: "relation", text: "Setiap bungkus berisi 9 permen." },
          { key: "c3", type: "question", text: "Berapa permen yang dibeli Rina?" },
          { key: "c4", type: "relation", text: "Rina memakan 9 permen." },
          { key: "c5", type: "existence", text: "Rina membeli 9 bungkus permen." },
          { key: "c6", type: "question", text: "Berapa bungkus permen yang dibeli Rina?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
      {
        order: 10,
        expression: "40 : 8",
        slotCount: 3,
        cards: [
          { key: "c1", type: "existence", text: "Ada 40 balon." },
          { key: "c2", type: "relation", text: "Balon dibagikan sama rata kepada 8 anak." },
          { key: "c3", type: "question", text: "Berapa balon yang didapat setiap anak?" },
          { key: "c4", type: "relation", text: "8 balon meletus." },
          { key: "c5", type: "existence", text: "Ada 8 balon." },
          { key: "c6", type: "question", text: "Berapa balon yang meletus?" },
        ],
        answers: [["c1", "c2", "c3"]],
      },
    ],
  },
  {
    number: 3,
    title: "Soal Dua Langkah",
    description: "Soal cerita dua langkah dengan operasi campuran",
    grade: 4,
    problems: [
      {
        order: 1,
        expression: "4 x 3 - 2",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Ibu membeli 4 kotak kue." },
          { key: "c2", type: "relation", text: "Setiap kotak berisi 3 kue." },
          { key: "c3", type: "relation", text: "Adik memakan 2 kue." },
          { key: "c4", type: "question", text: "Berapa kue yang tersisa?" },
          { key: "c5", type: "relation", text: "Kakak membeli 2 kue lagi." },
          { key: "c6", type: "relation", text: "Setiap kotak berisi 4 kue." },
          { key: "c7", type: "existence", text: "Ibu membeli 3 kotak kue." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 2,
        expression: "5 + 7 - 3",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Di kolam ada 5 bebek." },
          { key: "c2", type: "relation", text: "7 bebek datang ke kolam." },
          { key: "c3", type: "relation", text: "Lalu 3 bebek pergi dari kolam." },
          { key: "c4", type: "question", text: "Berapa bebek di kolam sekarang?" },
          { key: "c5", type: "relation", text: "Lalu 3 bebek lagi datang ke kolam." },
          { key: "c6", type: "relation", text: "7 bebek pergi dari kolam." },
          { key: "c7", type: "existence", text: "Di kolam ada 7 bebek." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 3,
        expression: "20 - 6 - 4",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Andi punya 20 kelereng." },
          { key: "c2", type: "relation", text: "Andi memberikan 6 kelereng kepada Budi." },
          { key: "c3", type: "relation", text: "Lalu Andi memberikan 4 kelereng kepada Cici." },
          { key: "c4", type: "question", text: "Berapa kelereng Andi sekarang?" },
          { key: "c5", type: "relation", text: "Lalu Cici memberikan 4 kelereng kepada Andi." },
          { key: "c6", type: "existence", text: "Andi punya 6 kelereng." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 4,
        expression: "3 x 5 + 4",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Ada 3 vas bunga." },
          { key: "c2", type: "relation", text: "Di setiap vas ada 5 bunga." },
          { key: "c3", type: "relation", text: "Kakak membawa 4 bunga lagi." },
          { key: "c4", type: "question", text: "Berapa bunga semuanya?" },
          { key: "c5", type: "relation", text: "4 bunga layu dan dibuang." },
          { key: "c6", type: "relation", text: "Di setiap vas ada 4 bunga." },
          { key: "c7", type: "existence", text: "Ada 5 vas bunga." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 5,
        expression: "24 : 4 + 2",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Ada 24 jeruk." },
          { key: "c2", type: "relation", text: "Jeruk dibagikan sama rata kepada 4 anak." },
          { key: "c3", type: "relation", text: "Lalu Ibu memberi setiap anak 2 jeruk lagi." },
          { key: "c4", type: "question", text: "Berapa jeruk yang didapat setiap anak sekarang?" },
          { key: "c5", type: "relation", text: "Lalu setiap anak memakan 2 jeruk." },
          { key: "c6", type: "relation", text: "Jeruk dibagikan sama rata kepada 2 anak." },
          { key: "c7", type: "question", text: "Berapa jeruk semuanya?" },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 6,
        expression: "15 - 9 + 6",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Di bus ada 15 penumpang." },
          { key: "c2", type: "relation", text: "Di halte, 9 penumpang turun." },
          { key: "c3", type: "relation", text: "Lalu 6 penumpang naik." },
          { key: "c4", type: "question", text: "Berapa penumpang di bus sekarang?" },
          { key: "c5", type: "relation", text: "Di halte, 9 penumpang naik." },
          { key: "c6", type: "relation", text: "Lalu 6 penumpang turun." },
          { key: "c7", type: "existence", text: "Di bus ada 9 penumpang." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 7,
        expression: "6 x 4 - 5",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Di aula ada 6 baris kursi." },
          { key: "c2", type: "relation", text: "Setiap baris ada 4 kursi." },
          { key: "c3", type: "relation", text: "Lalu 5 kursi dipindahkan ke kelas lain." },
          { key: "c4", type: "question", text: "Berapa kursi yang masih ada di aula?" },
          { key: "c5", type: "relation", text: "Lalu 5 kursi lagi dibawa ke aula." },
          { key: "c6", type: "relation", text: "Setiap baris ada 6 kursi." },
          { key: "c7", type: "existence", text: "Di aula ada 4 baris kursi." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 8,
        expression: "(12 + 8) : 4",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Rina punya 12 pensil." },
          { key: "c2", type: "relation", text: "Ayah memberi Rina 8 pensil lagi." },
          { key: "c3", type: "relation", text: "Lalu Rina membagikan semua pensilnya sama rata kepada 4 temannya." },
          { key: "c4", type: "question", text: "Berapa pensil yang didapat setiap teman?" },
          { key: "c5", type: "relation", text: "Rina memberikan 8 pensil kepada Adik." },
          { key: "c6", type: "existence", text: "Rina punya 8 pensil." },
          { key: "c7", type: "question", text: "Berapa pensil Rina sekarang?" },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 9,
        expression: "2 x 9 + 7",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Ada 2 keranjang mangga." },
          { key: "c2", type: "relation", text: "Setiap keranjang berisi 9 mangga." },
          { key: "c3", type: "relation", text: "Lalu Paman membawa 7 mangga lagi." },
          { key: "c4", type: "question", text: "Berapa mangga semuanya?" },
          { key: "c5", type: "relation", text: "Lalu 7 mangga busuk dan dibuang." },
          { key: "c6", type: "existence", text: "Ada 9 keranjang mangga." },
          { key: "c7", type: "relation", text: "Setiap keranjang berisi 2 mangga." },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
      {
        order: 10,
        expression: "50 - 4 x 5",
        slotCount: 4,
        cards: [
          { key: "c1", type: "existence", text: "Ibu punya 50 butir telur." },
          { key: "c2", type: "relation", text: "Ibu membuat 4 loyang kue." },
          { key: "c3", type: "relation", text: "Setiap loyang kue memakai 5 butir telur." },
          { key: "c4", type: "question", text: "Berapa butir telur yang tersisa?" },
          { key: "c5", type: "relation", text: "Setiap loyang kue memakai 4 butir telur." },
          { key: "c6", type: "relation", text: "Ibu membuat 5 loyang kue." },
          { key: "c7", type: "question", text: "Berapa butir telur yang dipakai?" },
        ],
        answers: [["c1", "c2", "c3", "c4"]],
      },
    ],
  },
];
```

## Langkah 3: Buat script `backend/scripts/seed.js`

```js
// Mengisi database dengan data awal dari seed/levels.js.
// Aman dijalankan berulang: level dan soal yang sudah ada akan diperbarui, bukan dibuat dobel.
// Cara pakai (dari folder backend): node --env-file=.env scripts/seed.js
import mongoose from "mongoose";
import dns from "node:dns";
import User from "../models/User.js";
import Level from "../models/Level.js";
import Problem from "../models/Problem.js";
import levels from "../seed/levels.js";

dns.setServers(["1.1.1.1", "8.8.8.8"]);
await mongoose.connect(process.env.MONGODB_URI);

// Soal seed dicatat sebagai buatan guru pertama di database.
const teacher = await User.findOne({ role: "teacher" });
if (!teacher) {
  console.log("Belum ada akun guru. Buat dulu dengan scripts/createTeacher.js");
  await mongoose.disconnect();
  process.exit(1);
}

for (const { problems, ...levelData } of levels) {
  // Cari level berdasarkan nomornya; kalau belum ada, buat baru.
  const level = (await Level.findOne({ number: levelData.number })) ?? new Level();
  level.set(levelData);
  await level.save();

  for (const data of problems) {
    // Cari soal berdasarkan level + nomor soal; kalau belum ada, buat baru.
    const problem = (await Problem.findOne({ levelId: level._id, order: data.order })) ?? new Problem();
    problem.set({
      ...data,
      levelId: level._id,
      instruction: `Buatlah soal cerita yang dapat diselesaikan dengan ${data.expression}`,
      createdBy: teacher._id,
      published: true,
    });
    // save() menjalankan validasi di model Problem (key ganda, panjang jawaban, dll).
    await problem.save();
  }

  console.log(`Level ${level.number} (${level.title}): ${problems.length} soal`);
}

console.log("Seed selesai");
await mongoose.disconnect();
```

Penjelasan bagian penting:
- `const { problems, ...levelData } of levels` memisahkan daftar soal dari data level. `levelData` berisi `number`, `title`, `description`, dan `grade`.
- `(await Level.findOne(...)) ?? new Level()` artinya: pakai level yang sudah ada, atau buat objek baru kalau belum ada. Pola yang sama dipakai untuk soal.
- `set()` lalu `save()`, bukan `findOneAndUpdate()`, karena validasi di `problemSchema.pre("validate")` hanya berjalan saat `save()`. Jadi soal yang salah tulis (key ganda, jawaban memakai kartu yang tidak ada, panjang jawaban tidak sama dengan `slotCount`) akan ditolak dengan pesan error.

## Langkah 4: Tambah perintah `seed` di `backend/package.json`

Tambahkan satu baris di bagian `scripts`:

```json
"scripts": {
  "test": "echo \"Error: no test specified\" && exit 1",
  "dev": "node --watch --env-file=.env index.js",
  "start": "node index.js",
  "seed": "node --env-file=.env scripts/seed.js"
},
```

Jangan lupa tanda koma setelah baris `"start"`.

## Langkah 5: Jalankan seed

Dari folder `backend`:

```powershell
npm run seed
```

Hasil yang benar:

```
Level 1 (Penjumlahan dan Pengurangan): 10 soal
Level 2 (Perkalian dan Pembagian): 10 soal
Level 3 (Soal Dua Langkah): 10 soal
Seed selesai
```

## Langkah 6: Cek di MongoDB Atlas

1. Buka cluster di Atlas, lalu klik **Browse Collections**.
2. Collection `levels` harus berisi 3 dokumen.
3. Collection `problems` harus berisi 30 dokumen, masing-masing dengan `published: true`.
4. Jalankan `npm run seed` sekali lagi. Jumlah dokumen harus tetap 3 dan 30, tidak bertambah.

## Mengubah atau menambah soal nanti

- **Ubah soal:** edit di `seed/levels.js`, lalu jalankan `npm run seed` lagi.
- **Tambah level:** tambahkan objek level baru dengan `number: 4` dan 10 soal.
- **Hati-hati:** menjalankan seed akan menimpa soal dengan `number` level dan `order` yang sama. Kalau guru sudah mengubah soal itu lewat aplikasi, perubahannya hilang. Setelah aplikasi guru dipakai, ubah soal lewat aplikasi saja.

## Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
|---|---|---|
| `Belum ada akun guru` | Akun guru belum dibuat | Jalankan langkah 1 |
| `Cannot find module '.../seed/levels.js'` | File atau folder salah nama | Pastikan path `backend/seed/levels.js` |
| `jawaban memakai key kartu yang tidak ada` | Salah ketik key di `answers` | Cek key di `answers` sama dengan key di `cards` |
| `panjang jawaban harus sama dengan slotCount` | Jumlah kartu di jawaban tidak sama dengan `slotCount` | Samakan jumlahnya |
| `key kartu tidak boleh ganda` | Dua kartu memakai key yang sama | Beri nomor key berurutan `c1`, `c2`, ... |
| `querySrv ECONNREFUSED` | Gagal menghubungi Atlas | Cek koneksi internet dan `MONGODB_URI` di `.env` |

Kalau error muncul di tengah jalan, level dan soal sebelumnya sudah tersimpan.
Perbaiki datanya, lalu jalankan `npm run seed` lagi.

## Langkah 7: Commit

```powershell
git add backend/seed backend/scripts/seed.js backend/package.json docs
```

```powershell
git commit -m "feat: add seed data for 3 levels and 30 problems"
```
