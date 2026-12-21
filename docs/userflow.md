# Rancangan User Flow Monsakun

Ada 2 peran: **siswa** (`student`) dan **guru** (`teacher`).
Aturan data dan akses mengikuti [database.md](database.md). Bentuk request dan respons ada di [api.md](api.md).
Terakhir diperbarui: 21 Desember 2026.

Asumsi yang dipakai di dokumen ini:
- Siswa mendaftar sendiri. Akun guru dibuat lewat script `backend/scripts/createTeacher.js`, tidak ada pendaftaran guru.
- Level 1 selalu terbuka. Level N terbuka jika semua soal terbit di level N-1 sudah dijawab benar.
- Di dalam level yang terbuka, siswa boleh memilih soal mana saja.
- Server hanya mengembalikan benar/salah. Kunci jawaban dan jenis kartu tidak pernah dikirim ke siswa.
- Kartu soal diacak server setiap kali soal dibuka. Jumlah slot mengikuti `slotCount` soal.

## Status implementasi

| Bagian | Backend | Frontend |
|---|---|---|
| Login dan daftar | selesai | selesai |
| Beranda siswa (daftar level) | selesai | selesai |
| Halaman level dan soal | selesai | belum |
| Ranking | selesai | belum (menu sudah ada) |
| Semua halaman guru | selesai | belum |
| Pengalihan per peran | - | belum: semua peran masuk ke `/home` |

## Gambaran umum

```mermaid
flowchart TD
    A([Buka aplikasi]) --> B{Token tersimpan dan valid?}
    B -- Tidak --> C[Halaman Masuk]
    C -- Belum punya akun --> D[Halaman Daftar]
    D -- Berhasil, langsung login --> E{Role?}
    C -- Login berhasil --> E
    B -- Ya --> E
    E -- student --> S[Beranda Siswa]
    E -- teacher --> T[Dashboard Guru]
    S --> L([Keluar])
    T --> L
    L --> C
```

Token dicek ulang lewat `GET /api/auth/me` saat halaman dibuka. Token rusak, kedaluwarsa, atau akun yang sudah dihapus membuat pemakai kembali ke halaman masuk.

## Flow 1: Masuk dan daftar

```mermaid
flowchart TD
    A[Halaman Masuk] --> B[Isi username + password]
    B --> C[Tekan Masuk]
    C --> D{Valid?}
    D -- Tidak --> E[Pesan: Username atau password salah] --> B
    D -- Ya --> F[Simpan token] --> G{Role}
    G -- student --> H[Beranda Siswa]
    G -- teacher --> I[Dashboard Guru]

    A -- Daftar --> J[Halaman Daftar]
    J --> K[Isi nama, username, kelas opsional, password]
    K --> M{Data valid?}
    M -- Username sudah dipakai --> N[Pesan: Username sudah dipakai] --> K
    M -- Password kurang dari 6 --> N2[Pesan: Password minimal 6 karakter] --> K
    M -- Ya --> O[Akun dibuat, role = student, token disimpan] --> H
```

Catatan:
- Selama memproses, tombol nonaktif dan bertuliskan "Memproses...".
- Form daftar belum punya pilihan tingkat kelas. Nilai `grade` sementara selalu 4.
- Username tidak membedakan huruf besar dan kecil. Nama kelas disimpan huruf besar, contoh `4a` menjadi `4A`.

## Flow 2: Siswa mengerjakan soal

```mermaid
flowchart TD
    A[Beranda Siswa] --> B[Kartu level: judul, progres solvedCount/total]
    B --> C{Level terbuka?}
    C -- Tidak --> D[Tombol Terkunci, tidak bisa dibuka] --> B
    C -- Ya --> E[Halaman Level: daftar soal, soal benar ditandai]
    E --> F[Pilih soal]
    F --> G[Halaman Soal: instruksi, ekspresi, slot kosong, kartu kalimat]
    G --> H[Ketuk kartu untuk mengisi slot berikutnya]
    H --> I{Ingin ubah?}
    I -- Ya --> J[Ketuk kartu di slot untuk mengembalikannya] --> H
    I -- Tidak --> K{Semua slot terisi?}
    K -- Tidak --> H
    K -- Ya --> L[Tekan Periksa]
    L --> M[Server cek jawaban + simpan attempt]
    M --> N{Benar?}
    N -- Tidak --> O[Pesan: belum tepat, coba lagi] --> H
    N -- Ya --> P[Pesan: benar]
    P --> Q{levelCompleted?}
    Q -- Tidak --> R[Tombol: soal berikutnya] --> E
    Q -- Ya --> S[Pesan: level selesai, level berikutnya terbuka] --> A
```

Catatan beranda:
- Label tombol kartu level: **Mulai** (belum ada soal benar), **Lanjutkan** (sebagian benar), **Ulangi** (semua benar), **Terkunci**.
- Bintang di header = jumlah soal benar di semua level x 10.

Catatan halaman soal:
- Tombol **Periksa** nonaktif selama masih ada slot kosong.
- Tombol **Ulangi** mengosongkan semua slot.
- Soal yang sudah benar tetap boleh dikerjakan ulang. Progres tidak berkurang dan tidak bertambah lagi.
- Membuka level atau soal yang masih terkunci lewat URL dibalas pesan "Selesaikan level sebelumnya dulu".

## Flow 3: Siswa melihat ranking (bonus)

```mermaid
flowchart LR
    A[Beranda Siswa] --> B[Menu Peringkat]
    B --> C[Top 20: peringkat, nama, kelas, soal benar, jumlah percobaan]
    C --> D{Filter}
    D -- Semua --> C
    D -- Kelasku --> E[Ranking satu kelas]
```

Catatan:
- Urutan: soal benar terbanyak, lalu jumlah percobaan paling sedikit.
- Hanya siswa yang sudah menjawab benar minimal 1 soal yang tampil.
- Hanya soal terbit yang dihitung.

## Flow 4: Guru membuat dan menerbitkan soal

```mermaid
flowchart TD
    A[Dashboard Guru] --> B[Menu Kelola Soal]
    B --> C[Pilih level]
    C --> D[Daftar soal level: nomor, instruksi, status draf/terbit]
    D --> E{Aksi}
    E -- Tambah / Edit --> F[Form Soal]
    E -- Hapus --> G{Yakin hapus?}
    G -- Tidak --> D
    G -- Ya --> G2{Sudah pernah dikerjakan siswa?}
    G2 -- Tidak --> H[Soal dihapus] --> D
    G2 -- Ya --> G3[Pesan: tarik soal, jangan dihapus] --> D
    E -- Terbitkan / Tarik --> I[Ubah published] --> D

    F --> F1[Isi nomor 1-10, instruksi, ekspresi, jumlah slot]
    F1 --> F2[Tambah kartu: teks + jenis existence / relation / question]
    F2 --> F3[Susun minimal 1 jawaban benar dari kartu]
    F3 --> F4[Tekan Simpan]
    F4 --> F5{Valid?}
    F5 -- Tidak --> F6[Tampil pesan error di field terkait] --> F1
    F5 -- Ya, soal baru --> F7[Tersimpan sebagai draf] --> D
    F5 -- Ya, edit --> F8[Perubahan tersimpan, status tidak berubah] --> D
```

Validasi form soal (sama dengan model `Problem`):
- nomor soal belum dipakai di level yang sama (409 `Nomor sudah terpakai`);
- key kartu tidak ganda;
- minimal 1 jawaban benar;
- panjang setiap jawaban sama dengan jumlah slot;
- jawaban hanya memakai kartu yang ada.

Form edit harus mengirim semua field, karena `PUT` mengganti seluruh isi soal. Isian awal form diambil dari detail soal.

Guru juga bisa menambah atau mengubah level dari menu **Kelola Level** (nomor, judul, deskripsi, kelas sasaran). Mengubah nomor level mengubah urutan level untuk semua siswa, jadi minta konfirmasi dulu. Level belum bisa dihapus.

## Flow 5: Guru memantau siswa

```mermaid
flowchart TD
    A[Dashboard Guru] --> B[Menu Siswa]
    B --> C[Filter nama kelas]
    C --> D[Tabel siswa: nama, kelas, soal benar/total, jumlah percobaan, terakhir mencoba]
    D --> E[Pilih siswa]
    E --> F[Detail: progres per level]
    F --> G[Riwayat attempt: soal, benar/salah, waktu, 200 terakhir]
```

Dashboard guru menampilkan ringkasan: jumlah siswa, level, soal (terbit dan draf), dan percobaan (benar dan total).

## Daftar halaman

| Halaman | Route | Peran | API | Frontend |
|---|---|---|---|---|
| Masuk | `/login` | publik | `POST /api/auth/login` | selesai |
| Daftar | `/register` | publik | `POST /api/auth/register` | selesai |
| Beranda Siswa | `/home` | siswa | `GET /api/levels` | selesai |
| Halaman Level | `/levels/:levelId` | siswa | `GET /api/levels/:levelId/problems` | belum |
| Halaman Soal | `/problems/:problemId` | siswa | `GET /api/problems/:problemId`, `POST /api/attempts` | belum |
| Peringkat | `/ranking` | siswa | `GET /api/ranking?className=` | belum |
| Dashboard Guru | `/teacher` | guru | `GET /api/teacher/summary` | belum |
| Kelola Level | `/teacher/levels` | guru | `GET/POST /api/teacher/levels`, `PUT /api/teacher/levels/:levelId` | belum |
| Kelola Soal | `/teacher/levels/:levelId/problems` | guru | `GET /api/teacher/levels/:levelId/problems`, `PATCH /api/teacher/problems/:problemId/publish`, `DELETE /api/teacher/problems/:problemId` | belum |
| Form Soal | `/teacher/levels/:levelId/problems/new`, `/teacher/problems/:problemId/edit` | guru | `POST /api/teacher/levels/:levelId/problems`, `GET/PUT /api/teacher/problems/:problemId` | belum |
| Siswa | `/teacher/students` | guru | `GET /api/teacher/students?className=` | belum |
| Detail Siswa | `/teacher/students/:userId` | guru | `GET /api/teacher/students/:userId`, `GET /api/teacher/students/:userId/attempts` | belum |

Semua halaman selain Masuk dan Daftar memakai `GET /api/auth/me` untuk memastikan token masih berlaku.

Aturan pengalihan:
- Route tanpa login dialihkan ke `/login`.
- Route yang tidak dikenal dialihkan ke `/login`.
- Rencana: route siswa yang dibuka guru, atau sebaliknya, dialihkan ke beranda peran masing-masing. Ini belum dibuat.
