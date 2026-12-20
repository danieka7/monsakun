# Panduan Membuat Tampilan Beranda Siswa

Beranda Siswa adalah halaman pertama yang dilihat siswa setelah login.
Panduan ini hanya membuat **tampilan**: datanya masih data contoh, belum diambil dari backend.
Menghubungkan ke API dikerjakan nanti, setelah `AuthProvider` dan endpoint ranking siap.

## Apa yang dibuat?

| Bagian | Isi |
|---|---|
| Sidebar | Logo, menu Beranda, Peringkat, Keluar |
| Topbar | Jumlah bintang, nama, dan kelas siswa |
| Sapaan | Avatar huruf depan + "Halo, Dani!" |
| Pilih level | Satu kartu per level: judul, tombol, progress bar, atau gembok |
| Peringkat kelas | 6 siswa teratas, baris milik siswa sendiri diberi latar kuning |

Aturan tombol kartu level:

| Kondisi level | Tombol |
|---|---|
| `unlocked: false` | "Terkunci" (abu-abu, tidak bisa diklik) + ikon gembok |
| `solvedCount === total` | "Ulangi" |
| `solvedCount > 0` | "Lanjutkan" |
| selain itu | "Mulai" |

Bintang = jumlah soal benar unik × 10. Aturan ini dipakai di topbar dan di peringkat.

## Cara kerja

```mermaid
flowchart TD
    A[App.jsx: route /] --> B[pages/Home.jsx]
    B --> C[components/StudentLayout.jsx<br/>sidebar + topbar]
    B --> D[LevelCard x jumlah level]
    B --> E[RankRow x 6]
    F[(data contoh<br/>levels, ranking, user)] --> B
```

`StudentLayout` dipisah dari `Home` karena sidebar dan topbar nanti dipakai juga oleh halaman Level, Soal, dan Peringkat.

Bentuk data contoh **sengaja dibuat sama** dengan balasan API:
- `levels` sama dengan `GET /api/levels` (lihat `backend/utils/progress.js`)
- `user` sama dengan `publicUser()` di `backend/routes/auth.js`
- `ranking` sama dengan rancangan `GET /api/ranking` (belum dibuat)

Jadi saat backend dihubungkan, isi komponen tidak perlu diubah. Cukup ganti sumber datanya.

Struktur file setelah selesai:

```
frontend/src/
├── index.css                       (diubah: tambah variabel warna)
├── App.jsx                         (diubah: tambah route /)
├── components/
│   ├── StudentLayout.jsx           (baru)
│   ├── StudentLayout.css           (baru)
│   ├── Home.jsx                    (dihapus, file kosong)
│   └── Home.css                    (dihapus, file kosong)
└── pages/
    ├── Home.jsx                    (diisi)
    └── Home.css                    (baru)
```

## Langkah 0: Hapus file kosong

`components/Home.jsx` dan `components/Home.css` masih kosong.
Isinya pindah ke `StudentLayout`, jadi hapus kedua file itu:

```powershell
Remove-Item frontend/src/components/Home.jsx, frontend/src/components/Home.css
```

## Langkah 1: Tambah variabel warna di `frontend/src/index.css`

Tambahkan baris ini di dalam `:root`, di bawah `--text`:

```css
  --orange: #f5c46a; /* kartu level dan avatar di beranda */
  --locked: #e4e7ec; /* kartu level terkunci */
  --locked-button: #d0d4db; /* tombol "Terkunci" */
  --dark-green: #0b5d50; /* simbol dekorasi di kartu level */
  --star: #f5b833; /* ikon bintang */
  --panel-grey: #f3f4f6; /* latar panel peringkat */
```

Warna disimpan sebagai variabel supaya halaman lain (Level, Peringkat) memakai warna yang sama persis.

## Langkah 2: Buat `frontend/src/components/StudentLayout.jsx`

```jsx
// KERANGKA HALAMAN SISWA: sidebar menu di kiri + panel putih berisi topbar dan isi halaman
// dipakai oleh frontend/src/pages/Home.jsx, nanti juga halaman Level, Soal, dan Peringkat

// NavLink = Link yang otomatis diberi class "active" saat rutenya sedang dibuka
import { Link, NavLink } from "react-router-dom";

import "./StudentLayout.css";

// logo monsakun, sama dengan di halaman login
import logo from "../assets/monsakun-logo.svg";

// user: { name, grade } dari useAuth() di frontend/src/AuthContext.jsx
// stars: jumlah bintang siswa, dihitung oleh halaman yang memakai layout ini
export default function StudentLayout({ user, stars, children }) {
  return (
    <div className="student-page">
      <aside className="student-sidebar">
        <img src={logo} alt="Monsakun" className="student-logo" />

        <nav className="student-nav" aria-label="Menu utama">
          {/* end: Beranda hanya aktif di "/" persis, bukan di semua rute */}
          <NavLink to="/" end>Beranda</NavLink>
          <NavLink to="/ranking">Peringkat</NavLink>
          {/* shortcut: belum memanggil logout() dari frontend/src/AuthContext.jsx, sambungkan saat backend dihubungkan */}
          <Link to="/login">Keluar</Link>
        </nav>
      </aside>

      <main className="student-main">
        {/* bintang dan nama siswa di kanan atas */}
        <header className="student-topbar">
          <span>
            <span className="star" aria-hidden="true">★</span> {stars}
            <span className="sr-only"> bintang</span>
          </span>
          <span>{user.name} · Kelas {user.grade}</span>
        </header>

        {children}
      </main>
    </div>
  );
}
```

Penjelasan:
- `children` adalah isi yang ditulis di antara `<StudentLayout>` dan `</StudentLayout>`. Setiap halaman mengisi bagian ini dengan isinya sendiri.
- `NavLink` menambah class `active` ke menu yang sedang dibuka. CSS memakai class ini untuk membuat pil putih bertulisan merah.
- `aria-hidden="true"` menyembunyikan ★ dari pembaca layar. Sebagai gantinya, `sr-only` membacakan kata "bintang".

## Langkah 3: Buat `frontend/src/components/StudentLayout.css`

```css
/* GAYA KERANGKA HALAMAN SISWA */
/* diimport di frontend/src/components/StudentLayout.jsx */
/* warna dan font memakai variabel dari frontend/src/index.css */

/* latar layar penuh: kolom sidebar + kolom panel putih */
.student-page {
  min-height: 100vh;
  display: grid;
  grid-template-columns: 270px 1fr; /* lebar sidebar sesuai desain */
  padding: 20px 20px 20px 0; /* sidebar menempel tepi kiri agar menu aktif menyatu */
  /* latar sama dengan halaman login, lihat frontend/src/components/AuthLayout.css */
  background: var(--mint) url("../assets/texturebackground-pattern.svg") center / cover;
}

/* sidebar: logo di atas, menu di bawahnya */
.student-sidebar {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 36px;
}

.student-logo {
  width: 150px;
}

/* daftar menu disusun vertikal */
.student-nav {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-top: 48px;
}

/* satu item menu */
.student-nav a {
  margin-right: 24px; /* pil putih berhenti sebelum panel putih */
  padding: 20px 0;
  border-radius: 0 999px 999px 0; /* bulat di kanan saja, kiri menempel tepi layar */
  font-size: 22px;
  text-align: center;
  text-decoration: none;
  color: var(--text);
}

/* menu halaman yang sedang dibuka, class "active" dari NavLink */
.student-nav a.active {
  background: #fff;
  color: var(--red);
}

/* penanda fokus saat pindah menu dengan tombol Tab */
.student-nav a:focus-visible {
  outline: 3px solid var(--red);
  outline-offset: -3px;
}

/* panel putih tempat isi halaman */
.student-main {
  min-width: 0; /* supaya isi grid bisa mengecil, tidak melebar keluar layar */
  padding: 40px 56px;
  background: #fff;
  border-radius: 60px;
}

/* baris bintang + nama di kanan atas */
.student-topbar {
  display: flex;
  justify-content: flex-end;
  gap: 36px;
  font-size: 18px;
}

/* warna ikon bintang, dipakai juga di frontend/src/pages/Home.css */
.star {
  color: var(--star);
}

/* teks khusus pembaca layar, tidak terlihat di layar */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

/* layar HP dan tablet kecil: sidebar jadi menu bawah yang menempel */
@media (max-width: 768px) {
  .student-page {
    grid-template-columns: 1fr;
    padding: 12px 12px 96px; /* ruang bawah untuk menu yang menempel */
  }
  .student-sidebar {
    position: fixed;
    left: 12px;
    right: 12px;
    bottom: 12px;
    z-index: 10;
    padding: 8px;
    background: #fff;
    border-radius: 999px;
    box-shadow: 0 4px 16px rgb(0 0 0 / 0.12);
  }
  .student-logo {
    display: none;
  }
  .student-nav {
    flex-direction: row;
    margin-top: 0;
  }
  .student-nav a {
    flex: 1;
    margin-right: 0;
    padding: 14px 0;
    border-radius: 999px;
    font-size: 18px;
  }
  .student-nav a.active {
    background: var(--yellow);
  }
  .student-main {
    padding: 24px;
    border-radius: 32px;
  }
  .student-topbar {
    gap: 20px;
    font-size: 16px;
  }
}
```

Dua hal yang mudah terlewat:
- `padding-left` halaman dibuat `0`, supaya pil putih menu aktif menempel ke tepi kiri layar seperti di desain.
- `min-width: 0` di `.student-main` wajib ada. Tanpa ini, isi yang lebar (progress bar, tabel) bisa mendorong panel putih keluar layar.

## Langkah 4: Isi `frontend/src/pages/Home.jsx`

Ganti seluruh isi file dengan kode ini:

```jsx
// BERANDA SISWA: daftar level dengan progres + peringkat kelas
// shortcut: masih memakai data contoh di bawah; ganti dengan api("/levels") dan api("/ranking")
// dari frontend/src/api.js, dan user dari useAuth(), saat backend dihubungkan

// Link = pindah halaman tanpa reload
import { Link } from "react-router-dom";

// sidebar + topbar, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

import "./Home.css";

// ikon gembok untuk level terkunci
import iconLock from "../assets/icon-lock.svg";

// data contoh, bentuknya sama dengan data user dari publicUser() di backend/routes/auth.js
const user = { id: "u4", name: "Dani Eka", grade: 4, className: "4A" };

// data contoh, bentuknya sama dengan balasan GET /api/levels (backend/utils/progress.js)
const levels = [
  { id: "l1", number: 1, title: "Penjumlahan", total: 10, solvedCount: 10, unlocked: true },
  { id: "l2", number: 2, title: "Pengurangan", total: 10, solvedCount: 2, unlocked: true },
  { id: "l3", number: 3, title: "Campuran", total: 10, solvedCount: 0, unlocked: false },
];

// data contoh untuk GET /api/ranking (endpoint belum dibuat di backend)
// bintang = jumlah soal benar unik × 10
const ranking = {
  top: [
    { rank: 1, userId: "u1", name: "Rani", stars: 180 },
    { rank: 2, userId: "u2", name: "Bima", stars: 160 },
    { rank: 3, userId: "u3", name: "Sinta", stars: 150 },
    { rank: 4, userId: "u4", name: "Dani", stars: 120 },
    { rank: 5, userId: "u5", name: "Andi", stars: 110 },
    { rank: 6, userId: "u6", name: "Putri", stars: 90 },
  ],
  me: { rank: 4, userId: "u4", name: "Dani", stars: 120 },
};

// warna kartu dan simbol dekorasi dipakai bergantian, karena guru bisa menambah level
const cardColors = ["mint", "orange", "yellow"];
const cardSymbols = ["+", "−", "±"];
const avatarColors = ["orange", "mint", "yellow"];

// label tombol kartu level, sesuai aturan unlock di backend/utils/progress.js
function buttonLabel(level) {
  if (!level.unlocked) return "Terkunci";
  if (level.solvedCount === level.total) return "Ulangi";
  if (level.solvedCount > 0) return "Lanjutkan";
  return "Mulai";
}

// satu kartu level: judul, tombol, dan progress bar (atau gembok kalau terkunci)
function LevelCard({ level, color, symbol }) {
  const label = buttonLabel(level);
  // level tanpa soal terbit dianggap 0%, supaya tidak membagi dengan nol
  const percent = level.total ? (level.solvedCount / level.total) * 100 : 0;

  return (
    <article className={`level-card ${level.unlocked ? color : "locked"}`}>
      <div className="level-info">
        <h3>{level.title}</h3>
        <p>Level {level.number}</p>
        {/* level terkunci tidak bisa dibuka, jadi tombolnya bukan link */}
        {level.unlocked ? (
          <Link to={`/levels/${level.id}`} className="level-button">{label}</Link>
        ) : (
          <span className="level-button">{label}</span>
        )}
      </div>

      {level.unlocked ? (
        <>
          <span className="level-symbol" aria-hidden="true">{symbol}</span>
          <div className="level-progress">
            <div
              className="progress-track"
              role="progressbar"
              aria-label={`Progres ${level.title}`}
              aria-valuemin={0}
              aria-valuemax={level.total}
              aria-valuenow={level.solvedCount}
            >
              <div className="progress-fill" style={{ width: `${percent}%` }} />
            </div>
            <span>{level.solvedCount}/{level.total}</span>
          </div>
        </>
      ) : (
        <img src={iconLock} alt="" className="level-lock" />
      )}
    </article>
  );
}

// satu baris peringkat; baris milik siswa yang login diberi latar kuning
function RankRow({ row, isMe, color }) {
  return (
    <li className={`rank-row ${isMe ? "me" : ""}`}>
      {/* siswa yang belum menjawab benar belum punya peringkat */}
      <span className="rank-num">{row.rank ?? "-"}</span>
      <span className={`avatar ${isMe ? "white" : color}`} aria-hidden="true">{row.name[0]}</span>
      <span className="rank-name">{row.name}{isMe && " (kamu)"}</span>
      <span className="rank-stars">
        <span className="star" aria-hidden="true">★</span> {row.stars}
        <span className="sr-only"> bintang</span>
      </span>
    </li>
  );
}

export default function Home() {
  // bintang di topbar memakai aturan yang sama dengan ranking: soal benar × 10
  const stars = levels.reduce((sum, level) => sum + level.solvedCount, 0) * 10;
  const firstName = user.name.split(" ")[0];
  // kalau siswa di luar top 6, barisnya tetap ditampilkan di bawah daftar
  const meInTop = ranking.top.some((row) => row.userId === user.id);

  return (
    <StudentLayout user={user} stars={stars}>
      <h1 className="home-greeting">
        <span className="avatar big orange" aria-hidden="true">{firstName[0]}</span>
        Halo, {firstName}!
      </h1>

      <div className="home-grid">
        <section aria-labelledby="level-title">
          <h2 id="level-title" className="home-title">Pilih level · Kelas {user.grade}</h2>
          <div className="level-list">
            {levels.map((level, i) => (
              <LevelCard
                key={level.id}
                level={level}
                color={cardColors[i % cardColors.length]}
                symbol={cardSymbols[i % cardSymbols.length]}
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="rank-title">
          <div className="home-title-row">
            <h2 id="rank-title" className="home-title">Peringkat Kelas {user.grade}</h2>
            <Link to="/ranking" className="home-more" aria-label="Lihat semua peringkat">›</Link>
          </div>
          <ol className="rank-list">
            {ranking.top.map((row, i) => (
              <RankRow
                key={row.userId}
                row={row}
                isMe={row.userId === user.id}
                color={avatarColors[i % avatarColors.length]}
              />
            ))}
            {!meInTop && <RankRow row={ranking.me} isMe />}
          </ol>
        </section>
      </div>
    </StudentLayout>
  );
}
```

Penjelasan bagian yang penting:
- **`i % cardColors.length`** mengambil warna bergantian: level 1 mint, level 2 oranye, level 3 kuning, level 4 mint lagi. Kartu tetap rapi berapa pun jumlah level yang dibuat guru.
- **`percent`** dicek dulu `level.total ? ... : 0`. Level yang belum punya soal terbit punya `total = 0`, dan membagi dengan nol menghasilkan `NaN`.
- **Tombol terkunci berupa `<span>`, bukan `<Link>`.** Jadi kartu itu memang tidak bisa diklik atau dibuka dengan tombol Tab.
- **`role="progressbar"`** dan `aria-value...` membuat pembaca layar membacakan progres, misalnya "Progres Pengurangan, 2 dari 10".
- **`meInTop`**: kalau siswa ada di peringkat 25, barisnya tetap muncul di bawah daftar top 6. Untuk mencobanya, ganti `ranking.me` menjadi `{ rank: 25, userId: "u4", name: "Dani", stars: 20 }` lalu hapus Dani dari `top`.

## Langkah 5: Buat `frontend/src/pages/Home.css`

```css
/* GAYA BERANDA SISWA */
/* diimport di frontend/src/pages/Home.jsx */
/* warna dan font memakai variabel dari frontend/src/index.css */

/* sapaan "Halo, Dani!" dengan avatar inisial */
.home-greeting {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-top: 8px;
  font-family: var(--heading-font);
  font-size: 48px;
  color: var(--red);
}

/* lingkaran berisi huruf depan nama */
.avatar {
  flex-shrink: 0; /* jangan gepeng di baris yang sempit */
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  font-size: 14px;
  font-weight: 600;
  color: var(--text);
}

/* avatar besar di sapaan */
.avatar.big {
  width: 76px;
  height: 76px;
  font-size: 32px;
}

/* warna latar avatar dan kartu level */
.orange {
  background: var(--orange);
}
.mint {
  background: var(--mint);
}
.yellow {
  background: var(--yellow);
}
.white {
  background: #fff;
}

/* dua kolom: level di kiri, peringkat di kanan */
.home-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 430px;
  gap: 56px;
  margin-top: 36px;
}

/* judul section "Pilih level" dan "Peringkat" */
.home-title {
  margin-bottom: 20px;
  font-family: var(--heading-font);
  font-size: 30px;
}

/* judul peringkat + panah ke halaman peringkat */
.home-title-row {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

/* panah merah ke /ranking */
.home-more {
  padding: 0 8px; /* area klik lebih besar dari karakter panahnya */
  font-size: 36px;
  line-height: 1;
  text-decoration: none;
  color: var(--red);
}

/* kartu level disusun vertikal */
.level-list {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

/* satu kartu level */
.level-card {
  position: relative; /* acuan posisi simbol dan progress bar */
  overflow: hidden;
  display: flex;
  justify-content: space-between;
  min-height: 210px;
  padding: 36px;
  border-radius: 28px;
}

/* kartu level yang belum terbuka */
.level-card.locked {
  background: var(--locked);
}

/* judul level, contoh "Penjumlahan" */
.level-info h3 {
  font-family: var(--heading-font);
  font-size: 30px;
}

/* teks "Level 1" */
.level-info p {
  margin-top: 6px;
  font-size: 18px;
}

/* tombol putih Mulai / Lanjutkan / Ulangi / Terkunci */
.level-button {
  display: inline-block;
  margin-top: 32px;
  padding: 16px 34px;
  border-radius: 999px;
  background: #fff;
  font-size: 18px;
  text-decoration: none;
  color: var(--text);
}

/* penanda fokus saat pindah dengan tombol Tab */
.level-button:focus-visible,
.home-more:focus-visible {
  outline: 3px solid var(--text);
  outline-offset: 3px;
}

/* tombol "Terkunci" berwarna abu-abu, bukan tombol sungguhan */
.locked .level-button {
  background: var(--locked-button);
}

/* simbol besar sebagai hiasan di kanan atas kartu */
.level-symbol {
  position: absolute;
  top: 0;
  right: 160px;
  font-family: var(--heading-font);
  font-size: 150px;
  font-weight: 600;
  line-height: 1;
  color: var(--dark-green);
  transform: rotate(-12deg);
}

/* progress bar + angka x/10 di kanan bawah kartu */
.level-progress {
  position: absolute;
  right: 32px;
  bottom: 30px;
  width: min(420px, 45%);
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 20px;
}

/* jalur putih progress bar */
.progress-track {
  flex: 1;
  height: 16px;
  overflow: hidden;
  background: #fff;
  border-radius: 999px;
}

/* bagian terisi, lebarnya diatur dari Home.jsx */
.progress-fill {
  height: 100%;
  background: var(--red);
  border-radius: 999px;
}

/* gembok besar di kartu terkunci */
.level-lock {
  align-self: center;
  width: 130px;
  margin-right: 40px;
}

/* panel abu-abu daftar peringkat */
.rank-list {
  padding: 16px 8px;
  list-style: none;
  background: var(--panel-grey);
  border-radius: 28px;
}

/* satu baris peringkat */
.rank-row {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 14px 20px;
  border-radius: 16px;
  font-size: 18px;
}

/* baris milik siswa yang login */
.rank-row.me {
  background: var(--yellow);
  font-weight: 600;
}

/* nomor peringkat */
.rank-num {
  width: 20px;
  text-align: center;
}

/* nama mengisi sisa ruang, bintang terdorong ke kanan */
.rank-name {
  flex: 1;
}

.rank-stars {
  font-size: 15px;
}

/* layar laptop kecil dan tablet: peringkat pindah ke bawah daftar level */
@media (max-width: 1200px) {
  .home-grid {
    grid-template-columns: 1fr;
    gap: 36px;
  }
}

/* layar HP: isi kartu disusun vertikal, hiasan disembunyikan */
@media (max-width: 600px) {
  .home-greeting {
    font-size: 34px;
  }
  .avatar.big {
    width: 56px;
    height: 56px;
    font-size: 24px;
  }
  .level-card {
    flex-direction: column;
    min-height: auto;
    padding: 24px;
  }
  .level-symbol {
    display: none;
  }
  .level-progress {
    position: static;
    width: 100%;
    margin-top: 20px;
  }
  .level-lock {
    display: none;
  }
}
```

Penjelasan:
- **`minmax(0, 1fr)`**, bukan `1fr` saja. `1fr` tidak mau lebih kecil dari isinya, jadi kartu bisa meluber di layar sempit.
- **`.level-card` memakai `position: relative`**, sedangkan simbol dan progress bar memakai `position: absolute`. Jadi keduanya diposisikan terhadap kartu, bukan terhadap halaman.
- **Di layar HP**, progress bar kembali ke `position: static` dan simbol disembunyikan, supaya tidak menimpa judul.

## Langkah 6: Daftarkan route di `frontend/src/App.jsx`

Tambahkan import di bawah import `Register`:

```jsx
// beranda siswa, dari frontend/src/pages/Home.jsx
import Home from "./pages/Home";
```

Tambahkan route di bawah route `/register`:

```jsx
        {/* shortcut: belum dijaga login dan role, tambahkan penjaga saat AuthProvider dipakai */}
        <Route path="/" element={<Home />} />
```

Route `*` biarkan tetap di paling bawah. Route ini hanya dipakai kalau tidak ada route lain yang cocok.

## Langkah 7: Uji coba

Jalankan frontend:

```powershell
npm --prefix frontend run dev
```

Buka `http://localhost:5173/`, lalu cek:

| Cek | Hasil yang benar |
|---|---|
| Kartu Penjumlahan | Mint, tombol "Ulangi", progress penuh 10/10 |
| Kartu Pengurangan | Oranye, tombol "Lanjutkan", progress 2/10 |
| Kartu Campuran | Abu-abu, tombol "Terkunci", ikon gembok, tidak bisa diklik |
| Topbar | ★ 120 · Dani Eka · Kelas 4 |
| Peringkat | Baris ke-4 "Dani (kamu)" berlatar kuning |
| Menu Beranda | Pil putih bertulisan merah |
| Tekan Tab berulang kali | Ada garis fokus di menu, tombol kartu, dan panah peringkat |

Cek juga di ukuran layar lain. Buka DevTools (`F12`), klik ikon HP (Toggle device toolbar), lalu coba:

| Lebar | Hasil yang benar |
|---|---|
| 1920px | Level di kiri, peringkat di kanan |
| 1024px | Peringkat pindah ke bawah daftar level |
| 375px | Sidebar jadi menu bawah, isi kartu tersusun vertikal |

Ubah juga data contoh untuk menguji tombol, lalu kembalikan:
- `solvedCount: 0` di level 2 harus menampilkan "Mulai".
- `unlocked: false` di level 2 harus menampilkan kartu abu-abu dengan gembok.

Lalu jalankan lint:

```powershell
npm --prefix frontend run lint
```

## Masalah yang sering muncul

| Gejala | Penyebab | Solusi |
|---|---|---|
| Buka `/` malah ke halaman login | Route `/` belum ditambahkan, atau ditulis di bawah route `*` | Ulangi langkah 6 |
| `Failed to resolve import "./Home.css"` | `Home.css` belum dibuat atau salah folder | File harus ada di `frontend/src/pages/` |
| Warna kartu tidak muncul | Variabel warna belum ditambahkan | Ulangi langkah 1 |
| Menu Beranda tidak pernah putih | Memakai `Link`, bukan `NavLink` | Ganti dengan `NavLink` |
| Beranda selalu aktif di semua halaman | Prop `end` tidak dipasang | Tulis `<NavLink to="/" end>` |
| Kartu meluber keluar layar di HP | `1fr` tanpa `minmax`, atau `min-width: 0` hilang | Cek langkah 3 dan 5 |
| Progress bar kosong padahal ada progres | `style={{ width: ... }}` lupa `%` | Tulis `` `${percent}%` `` |

## Langkah 8: Commit

```powershell
git status
```

```powershell
git add frontend docs
```

```powershell
git commit -m "feat: tambah tampilan beranda siswa dengan data contoh"
```

## Berikutnya: menghubungkan ke backend

Ini tidak dikerjakan di panduan ini, hanya catatan:
1. Aktifkan `AuthProvider` di `main.jsx`, lalu ambil `user` dari `useAuth()`.
2. Ganti `levels` dengan `api("/levels")` di dalam `useEffect`.
3. Buat `GET /api/ranking` di backend, lalu ganti `ranking` dengan `api("/ranking?className=...")`.
4. Bungkus route `/` dengan penjaga yang mengalihkan pengguna yang belum login ke `/login`.
