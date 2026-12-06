# Rancangan User Flow Monsakun

Ada 2 peran: **siswa** (`student`) dan **guru** (`teacher`).
Aturan data dan akses mengikuti [database.md](database.md).

Asumsi yang dipakai di dokumen ini:
- Siswa mendaftar sendiri. Akun guru dibuat lewat seed, tidak ada pendaftaran guru.
- Level 1 selalu terbuka. Level N terbuka jika 10 soal level N-1 sudah dijawab benar.
- Di dalam level yang terbuka, siswa boleh memilih soal mana saja.
- Server hanya mengembalikan benar/salah. Kunci jawaban tidak pernah dikirim ke siswa.

## Gambaran umum

```mermaid
flowchart TD
    A([Buka aplikasi]) --> B{Sudah login?}
    B -- Tidak --> C[Halaman Login]
    C -- Belum punya akun --> D[Halaman Daftar Siswa]
    D -- Berhasil --> C
    C -- Login berhasil --> E{Role?}
    B -- Ya --> E
    E -- student --> S[Beranda Siswa]
    E -- teacher --> T[Dashboard Guru]
    S --> L([Logout])
    T --> L
    L --> C
```

## Flow 1: Login dan daftar

```mermaid
flowchart TD
    A[Halaman Login] --> B[Isi username + password]
    B --> C[Tekan Masuk]
    C --> D{Valid?}
    D -- Tidak --> E[Pesan: username atau password salah] --> B
    D -- Ya --> F[Simpan token] --> G{Role}
    G -- student --> H[Beranda Siswa]
    G -- teacher --> I[Dashboard Guru]

    A -- Daftar --> J[Halaman Daftar]
    J --> K[Isi nama, username, password, kelas 4/5/6, nama kelas]
    K --> M{Username sudah dipakai?}
    M -- Ya --> N[Pesan: username sudah dipakai] --> K
    M -- Tidak --> O[Akun dibuat, role = student] --> A
```

## Flow 2: Siswa mengerjakan soal

```mermaid
flowchart TD
    A[Beranda Siswa] --> B[Lihat daftar level + progres x/10]
    B --> C{Level terbuka?}
    C -- Tidak --> D[Tampil gembok: selesaikan level sebelumnya] --> B
    C -- Ya --> E[Halaman Level: daftar soal 1-10, soal benar ditandai]
    E --> F[Pilih soal]
    F --> G[Halaman Soal: instruksi, slot kosong, kartu kalimat]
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
    P --> Q{Level selesai 10/10?}
    Q -- Tidak --> R[Tombol: soal berikutnya] --> E
    Q -- Ya --> S[Pesan: level selesai, level berikutnya terbuka] --> A
```

Catatan halaman soal:
- Tombol **Periksa** nonaktif selama masih ada slot kosong.
- Tombol **Ulangi** mengosongkan semua slot.
- Soal yang sudah benar tetap boleh dikerjakan ulang. Progres tidak berkurang.

## Flow 3: Siswa melihat ranking (bonus)

```mermaid
flowchart LR
    A[Beranda Siswa] --> B[Menu Ranking]
    B --> C[Top 20: nama, kelas, soal benar, jumlah percobaan]
    C --> D{Filter}
    D -- Semua --> C
    D -- Kelasku --> E[Ranking satu kelas]
```

## Flow 4: Guru membuat dan menerbitkan soal

```mermaid
flowchart TD
    A[Dashboard Guru] --> B[Menu Kelola Soal]
    B --> C[Pilih level]
    C --> D[Daftar soal level: nomor, instruksi, status draft/terbit]
    D --> E{Aksi}
    E -- Tambah / Edit --> F[Form Soal]
    E -- Hapus --> G{Yakin hapus?}
    G -- Ya --> H[Soal dihapus] --> D
    G -- Tidak --> D
    E -- Terbitkan / Tarik --> I[Ubah published] --> D

    F --> F1[Isi nomor 1-10, instruksi, ekspresi, jumlah slot]
    F1 --> F2[Tambah kartu: teks + jenis existence / relation / question]
    F2 --> F3[Susun minimal 1 jawaban benar dari kartu]
    F3 --> F4[Tekan Simpan]
    F4 --> F5{Valid?}
    F5 -- Tidak --> F6[Tampil pesan error di field terkait] --> F1
    F5 -- Ya --> F7[Tersimpan sebagai draft] --> D
```

Validasi form soal (sama dengan model `Problem`):
- nomor soal belum dipakai di level yang sama;
- key kartu tidak ganda;
- panjang setiap jawaban sama dengan jumlah slot;
- jawaban hanya memakai kartu yang ada.

Guru juga bisa menambah atau mengubah level dari menu **Kelola Level** (nomor, judul, deskripsi, kelas sasaran).

## Flow 5: Guru memantau siswa

```mermaid
flowchart TD
    A[Dashboard Guru] --> B[Menu Siswa]
    B --> C[Filter nama kelas]
    C --> D[Tabel siswa: nama, kelas, progres per level]
    D --> E[Pilih siswa]
    E --> F[Detail: riwayat attempt per soal, benar/salah, waktu]
```

## Daftar halaman

| Halaman | Route | Peran | API |
|---|---|---|---|
| Login | `/login` | publik | `POST /api/auth/login` |
| Daftar | `/register` | publik | `POST /api/auth/register` |
| Beranda Siswa | `/` | siswa | `GET /api/levels` (dengan progres) |
| Halaman Level | `/levels/:levelId` | siswa | `GET /api/levels/:levelId/problems` |
| Halaman Soal | `/problems/:problemId` | siswa | `GET /api/problems/:problemId`, `POST /api/attempts` |
| Ranking | `/ranking` | siswa | `GET /api/ranking?className=` |
| Dashboard Guru | `/teacher` | guru | ringkasan jumlah siswa, soal, attempt |
| Kelola Level | `/teacher/levels` | guru | `GET/POST/PUT /api/levels` |
| Kelola Soal | `/teacher/levels/:levelId/problems` | guru | `GET/POST/PUT/DELETE /api/problems` |
| Form Soal | `/teacher/problems/new`, `/teacher/problems/:id/edit` | guru | `POST/PUT /api/problems` |
| Siswa | `/teacher/students` | guru | `GET /api/students?className=` |
| Detail Siswa | `/teacher/students/:userId` | guru | `GET /api/students/:userId/attempts` |

Route siswa yang dibuka guru, atau sebaliknya, dialihkan ke beranda peran masing-masing.
Route tanpa login dialihkan ke `/login`.
