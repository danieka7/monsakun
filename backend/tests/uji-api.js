// Uji kotak hitam API Monsakun untuk skenario TC-API-01 sampai TC-API-11 (Table 8 di artikel).
// Simpan sebagai backend/tests/uji-api.js, lalu jalankan dari folder backend saat server uji sudah hidup:
//   node --env-file=.env.test tests/uji-api.js
// PENTING: pakai database uji terpisah. Skrip ini membuat akun siswa dan percobaan baru,
// dan TC-API-09 benar-benar mengirim permintaan hapus soal.
import { mkdir, writeFile } from "node:fs/promises";
import { execSync } from "node:child_process"; // membaca commit yang sedang diuji

// ---------- Konfigurasi, dibaca dari .env.test ----------
const { GURU_USERNAME, GURU_PASSWORD, PORT = "3000" } = process.env;
const BASE_URL = process.env.BASE_URL || `http://localhost:${PORT}`;
const JUMLAH_SISWA_TAMBAHAN = 22; // ditambah siswa A dan B menjadi 24, supaya batas 20 baris pada ranking ikut teruji
const FOLDER_HASIL = new URL("./hasil/", import.meta.url); // backend/tests/hasil/

if (!GURU_USERNAME || !GURU_PASSWORD) {
  console.error("Isi GURU_USERNAME dan GURU_PASSWORD di .env.test");
  process.exit(1);
}

// Versi yang diuji, disimpan di log supaya hasil bisa ditelusuri.
const bacaCommit = () => {
  try {
    return execSync("git rev-parse --short HEAD", { encoding: "utf8" }).trim();
  } catch {
    return "tidak diketahui"; // folder bukan repositori git
  }
};
const versi = { commit: bacaCommit(), node: process.version };

// ---------- Pencatat hasil ----------
const hasilUji = []; // satu elemen untuk satu skenario
let logSkenario = []; // semua request dan respons pada skenario yang sedang berjalan

// Menyamarkan password dan token supaya log aman dilampirkan.
const samarkan = (data) =>
  data === undefined
    ? undefined
    : JSON.parse(
        JSON.stringify(data, (kunci, nilai) =>
          ["password", "token"].includes(kunci) ? "[disamarkan]" : nilai,
        ),
      );

// Mengirim satu request HTTP dan mencatat respons aktualnya.
async function kirim(metode, alamat, { token, body } = {}) {
  const respons = await fetch(BASE_URL + alamat, {
    method: metode,
    headers: {
      ...(body && { "Content-Type": "application/json" }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const teks = await respons.text(); // bisa kosong, misalnya HTTP 204
  let data = null;
  try {
    data = teks ? JSON.parse(teks) : null;
  } catch {
    data = teks; // respons bukan JSON tetap dicatat apa adanya
  }
  logSkenario.push({
    permintaan: { metode, alamat, body: samarkan(body) },
    respons: { status: respons.status, body: samarkan(data) },
  });
  return { status: respons.status, data };
}

// Menjalankan satu skenario. `fungsi` mengembalikan { lulus, aktual }.
// Error di satu skenario dicatat sebagai GAGAL dan tidak menghentikan skenario lain.
async function skenario(id, nama, fungsi) {
  logSkenario = [];
  let hasil;
  try {
    hasil = await fungsi();
  } catch (error) {
    hasil = { lulus: false, aktual: `Error: ${error.message}` };
  }
  const status = hasil.lulus ? "Lulus" : "Gagal";
  hasilUji.push({ id, nama, status, aktual: hasil.aktual, log: logSkenario });
  console.log(`${id} ${status.toUpperCase()} - ${hasil.aktual}`);
}

// Menghentikan program kalau persiapan gagal, karena skenario tidak bisa dijalankan.
function wajib(kondisi, pesan) {
  if (!kondisi) {
    console.error(`Persiapan gagal: ${pesan}`);
    process.exit(1);
  }
}

// ---------- Persiapan data ----------
const kode = Date.now().toString(36); // pembeda, supaya username tidak bentrok saat skrip diulang
const KELAS_A = `UJI-A-${kode}`.toUpperCase(); // server menyimpan nama kelas dengan huruf besar
const KELAS_B = `UJI-B-${kode}`.toUpperCase();
const PASSWORD_SISWA = "siswa-uji-123"; // hanya untuk akun uji

const akunSiswa = (huruf, className) => ({
  name: `Siswa Uji ${huruf}`,
  username: `uji_${huruf.toLowerCase()}_${kode}`,
  password: PASSWORD_SISWA,
  grade: 4,
  className,
});

// Login guru: dipakai untuk membaca kunci jawaban dan memeriksa data yang tersimpan.
const loginGuru = await kirim("POST", "/api/auth/login", {
  body: { username: GURU_USERNAME, password: GURU_PASSWORD },
});
wajib(loginGuru.status === 200, `login guru menghasilkan HTTP ${loginGuru.status}`);
wajib(loginGuru.data.user.role === "teacher", "akun GURU_USERNAME bukan guru");
const guru = loginGuru.data;

// Siswa B: pembanding untuk TC-API-11 (kelas lain).
const daftarB = await kirim("POST", "/api/auth/register", { body: akunSiswa("B", KELAS_B) });
wajib(daftarB.status === 201, `pendaftaran siswa B menghasilkan HTTP ${daftarB.status}`);
const siswaB = daftarB.data;

// Ambil level 1, level 2, dan soal terbit di level 1 beserta kunci jawabannya.
const levels = (await kirim("GET", "/api/levels", { token: siswaB.token })).data;
const level1 = levels.find((l) => l.number === 1);
const level2 = levels.find((l) => l.number === 2);
wajib(level1?.total > 0 && level2, "level 1 dan 2 belum ada, jalankan scripts/seed.js dulu");
const daftarSoal = (
  await kirim("GET", `/api/teacher/levels/${level1.id}/problems`, { token: guru.token })
).data.filter((s) => s.published);
const soalLengkap = [];
for (const s of daftarSoal) {
  soalLengkap.push(
    (await kirim("GET", `/api/teacher/problems/${s.id}`, { token: guru.token })).data,
  );
}
const soalUtama = soalLengkap[0]; // untuk TC-API-03, 05, 06, 07, 09
const soalAlternatif = soalLengkap.find((s) => s.answers.length > 1); // untuk TC-API-08
wajib(soalAlternatif, "tidak ada soal level 1 dengan lebih dari satu jawaban valid");

// Susunan salah: kunci jawaban dibalik, dan dipastikan tidak terdaftar sebagai jawaban valid.
const susunanSalah = [...soalUtama.answers[0]].reverse();
wajib(
  !soalUtama.answers.some((a) => a.join() === susunanSalah.join()),
  "susunan salah ternyata terdaftar sebagai jawaban valid",
);

let progresA; // jumlah soal benar siswa A setelah TC-API-06
let siswaA; // diisi oleh TC-API-01, dipakai skenario berikutnya
// Riwayat percobaan satu siswa menurut server (terbaru dulu), dibaca lewat akun guru.
const riwayat = async (idSiswa) =>
  (await kirim("GET", `/api/teacher/students/${idSiswa}/attempts`, { token: guru.token })).data;

// Riwayat akun mana pun, lengkap dengan status HTTP (dipakai untuk memeriksa userId palsu).
const responsRiwayat = (id) =>
  kirim("GET", `/api/teacher/students/${id}/attempts`, { token: guru.token });
// Satu soal terbit di level 2 beserta kuncinya, untuk menguji level terkunci pada TC-API-10.
const [ringkasLevel2] = (
  await kirim("GET", `/api/teacher/levels/${level2.id}/problems`, { token: guru.token })
).data.filter((s) => s.published);
const soalLevel2 = (
  await kirim("GET", `/api/teacher/problems/${ringkasLevel2.id}`, { token: guru.token })
).data;
// Membandingkan dua himpunan nama field tanpa memedulikan urutan.
const samaPersis = (a, b) => [...a].sort().join() === [...b].sort().join();

// ---------- Skenario Table 8 ----------
await skenario("TC-API-01", "Pendaftaran dan login siswa kelas IV", async () => {
  const akun = akunSiswa("A", KELAS_A);
  const daftar = await kirim("POST", "/api/auth/register", { body: akun });
  const login = await kirim("POST", "/api/auth/login", {
    body: { username: akun.username, password: akun.password },
  });
  siswaA = login.data;
  // /me membuktikan token hasil login benar-benar diterima server
  const profil = await kirim("GET", "/api/auth/me", { token: siswaA.token });
  return {
    lulus:
      daftar.status === 201 &&
      login.status === 200 &&
      profil.status === 200 &&
      profil.data.user.username === akun.username &&
      profil.data.user.role === "student",
    aktual: `Pendaftaran HTTP ${daftar.status} (peran ${daftar.data.user.role}, kelas ${daftar.data.user.className}); login HTTP ${login.status} dengan token; profil dengan token HTTP ${profil.status}.`,
  };
});

await skenario("TC-API-02", "Token siswa mengakses endpoint guru", async () => {
  const r = await kirim("GET", "/api/teacher/students", { token: siswaA.token });
  return { lulus: r.status === 403, aktual: `HTTP ${r.status}, pesan "${r.data.message}".` };
});

await skenario("TC-API-03", "userId dan isCorrect palsu pada attempt", async () => {
  // Siswa A mengirim jawaban SALAH, tetapi mengaku benar dan memakai userId akun guru.
  const r = await kirim("POST", "/api/attempts", {
    token: siswaA.token,
    body: {
      problemId: soalUtama.id,
      selectedCards: susunanSalah,
      userId: guru.user.id,
      isCorrect: true,
    },
  });
  const milikA = await riwayat(siswaA.user.id);
  const milikPalsu = await responsRiwayat(guru.user.id); // akun guru tidak punya riwayat siswa
  return {
    lulus:
      r.status === 201 &&
      r.data.isCorrect === false &&
      milikA.length === 1 &&
      milikA[0].isCorrect === false &&
      milikPalsu.status === 404,
    aktual: `HTTP ${r.status}; isCorrect: ${r.data.isCorrect}; attempt pada pemilik token: ${milikA.length}; riwayat userId palsu: HTTP ${milikPalsu.status}.`,
  };
});

await skenario("TC-API-04", "ID guru diminta lewat endpoint profil siswa", async () => {
  const r = await kirim("GET", `/api/teacher/students/${guru.user.id}`, { token: guru.token });
  return { lulus: r.status === 404, aktual: `HTTP ${r.status}, pesan "${r.data.message}".` };
});

await skenario("TC-API-05", "Detail soal untuk siswa tidak memuat kunci", async () => {
  const r = await kirim("GET", `/api/problems/${soalUtama.id}`, { token: siswaA.token });
  const fieldSoal = Object.keys(r.data);
  const fieldKartu = [...new Set(r.data.cards.flatMap((kartu) => Object.keys(kartu)))];
  return {
    lulus:
      r.status === 200 &&
      r.data.cards.length > 0 &&
      !fieldSoal.includes("answers") &&
      samaPersis(fieldKartu, ["key", "text"]), // type tidak boleh ikut terkirim
    aktual: `HTTP ${r.status}; field soal: ${fieldSoal.join(", ")}; field kartu: ${fieldKartu.join(", ")} (${r.data.cards.length} kartu).`,
  };
});

await skenario("TC-API-06", "Urutan kartu valid", async () => {
  const r = await kirim("POST", "/api/attempts", {
    token: siswaA.token,
    body: { problemId: soalUtama.id, selectedCards: soalUtama.answers[0] },
  });
  const [terbaru] = await riwayat(siswaA.user.id); // bukti attempt tersimpan
  progresA = r.data.solvedCount; // pembanding untuk TC-API-07 dan TC-API-08
  return {
    lulus:
      r.status === 201 &&
      r.data.isCorrect === true &&
      terbaru.isCorrect === true &&
      r.data.solvedCount === 1,
    aktual: `HTTP ${r.status}; isCorrect: ${r.data.isCorrect}; progres ${r.data.solvedCount}/${r.data.total}; levelCompleted: ${r.data.levelCompleted}; status tersimpan: ${terbaru.isCorrect}.`,
  };
});

await skenario("TC-API-07", "Urutan kartu tidak valid", async () => {
  // Soal berbeda dari TC-API-06, supaya progres yang tidak naik benar-benar bermakna.
  const soalLain = soalLengkap.find((s) => s.id !== soalUtama.id && s.id !== soalAlternatif.id);
  const salah = [...soalLain.answers[0]].reverse();
  wajib(!soalLain.answers.some((a) => a.join() === salah.join()), "susunan salah TC-API-07 ternyata valid");
  const r = await kirim("POST", "/api/attempts", {
    token: siswaA.token,
    body: { problemId: soalLain.id, selectedCards: salah },
  });
  const [terbaru] = await riwayat(siswaA.user.id);
  return {
    lulus:
      r.status === 201 &&
      r.data.isCorrect === false &&
      terbaru.isCorrect === false &&
      r.data.solvedCount === progresA,
    aktual: `HTTP ${r.status}; isCorrect: ${r.data.isCorrect}; attempt tersimpan; progres tetap ${r.data.solvedCount}/${r.data.total}.`,
  };
});

await skenario("TC-API-08", "Alternatif urutan valid", async () => {
  // Memakai jawaban kedua (indeks 1), bukan jawaban pertama.
  const r = await kirim("POST", "/api/attempts", {
    token: siswaA.token,
    body: { problemId: soalAlternatif.id, selectedCards: soalAlternatif.answers[1] },
  });
  return {
    lulus: r.status === 201 && r.data.isCorrect === true,
    aktual: `Soal ${soalAlternatif.order} punya ${soalAlternatif.answers.length} urutan valid; urutan kedua ${soalAlternatif.answers[1].join("-")}: HTTP ${r.status}; isCorrect: ${r.data.isCorrect}; progres ${r.data.solvedCount}/${r.data.total}.`,
  };
});

await skenario("TC-API-09", "Hapus soal yang punya riwayat attempt", async () => {
  // soalUtama sudah dikerjakan siswa A pada skenario sebelumnya
  const hapus = await kirim("DELETE", `/api/teacher/problems/${soalUtama.id}`, { token: guru.token });
  const cek = await kirim("GET", `/api/teacher/problems/${soalUtama.id}`, { token: guru.token });
  return {
    lulus: hapus.status === 409 && cek.status === 200,
    aktual: `HTTP ${hapus.status}, pesan "${hapus.data?.message}"; soal ${cek.status === 200 ? "tetap tersimpan" : "tidak ditemukan lagi"}.`,
  };
});

await skenario("TC-API-10", "Akses level yang masih terkunci", async () => {
  // Siswa A baru menyelesaikan sebagian soal level 1, jadi tiga jalur ke level 2 harus ditolak.
  const daftar = await kirim("GET", `/api/levels/${level2.id}/problems`, { token: siswaA.token });
  const detail = await kirim("GET", `/api/problems/${soalLevel2.id}`, { token: siswaA.token });
  const jawab = await kirim("POST", "/api/attempts", {
    token: siswaA.token,
    body: { problemId: soalLevel2.id, selectedCards: soalLevel2.answers[0] },
  });
  const status = (await kirim("GET", "/api/levels", { token: siswaA.token })).data;
  return {
    lulus: [daftar, detail, jawab].every((r) => r.status === 403),
    aktual: `Daftar soal HTTP ${daftar.status}, detail soal HTTP ${detail.status}, kirim jawaban HTTP ${jawab.status} ("${daftar.data.message}"). ${status.map((l) => `Level ${l.number} ${l.unlocked ? "terbuka" : "terkunci"} (${l.solvedCount}/${l.total})`).join(", ")}.`,
  };
});

await skenario("TC-API-11", "Pemeringkatan tanpa dan dengan filter kelas", async () => {
  // Siswa B dan siswa tambahan masing-masing menjawab satu soal dengan benar.
  const pengisi = [siswaB];
  for (let i = 1; i <= JUMLAH_SISWA_TAMBAHAN; i++) {
    const akun = { ...akunSiswa("C", `UJI-C-${kode}`), name: `Siswa Uji C${i}`, username: `uji_c${i}_${kode}` };
    pengisi.push((await kirim("POST", "/api/auth/register", { body: akun })).data);
  }
  for (const siswa of pengisi) {
    await kirim("POST", "/api/attempts", {
      token: siswa.token,
      body: { problemId: soalUtama.id, selectedCards: soalUtama.answers[0] },
    });
  }
  const minta = (query = "") => kirim("GET", `/api/ranking${query}`, { token: siswaA.token });
  const semua = await minta();
  const kelasA = await minta(`?className=${encodeURIComponent(KELAS_A)}`);
  const kecil = await minta(`?className=${encodeURIComponent(KELAS_B.toLowerCase())}`); // huruf kecil
  const ganda = await minta(`?className=${KELAS_A}&className=${KELAS_B}`); // parameter dikirim dua kali
  // Urutan benar: soal benar terbanyak dulu; kalau sama, percobaan paling sedikit dulu
  const terurut = semua.data.every((baris, i, daftar) => {
    if (i === 0) return true;
    const atas = daftar[i - 1];
    return (
      atas.solvedCount > baris.solvedCount ||
      (atas.solvedCount === baris.solvedCount && atas.tries <= baris.tries)
    );
  });
  const hanya = (r, siswa) => r.data.length === 1 && r.data[0].userId === siswa.user.id;
  return {
    lulus:
      semua.status === 200 &&
      semua.data.length === 20 && // 24 siswa memenuhi syarat, tetapi batasnya 20
      terurut &&
      kelasA.status === 200 &&
      hanya(kelasA, siswaA) &&
      kecil.status === 200 &&
      hanya(kecil, siswaB) &&
      ganda.status === 400,
    aktual: `Tanpa filter: HTTP ${semua.status}, ${semua.data.length} baris dari ${pengisi.length + 1} siswa uji, urutan ${terurut ? "sesuai" : "tidak sesuai"}, baris pertama solvedCount ${semua.data[0]?.solvedCount} dan tries ${semua.data[0]?.tries}. Filter kelas A: ${kelasA.data.length} baris. Filter kelas B huruf kecil: ${kecil.data.length} baris. className ganda: HTTP ${ganda.status}.`,
  };
});

// ---------- Rekap dan penyimpanan ----------
const jumlahLulus = hasilUji.filter((h) => h.status === "Lulus").length; // P pada Persamaan (4)
const jumlahSkenario = hasilUji.length; // T pada Persamaan (4)
const sr = ((jumlahLulus / jumlahSkenario) * 100).toFixed(2);
const waktu = new Date().toISOString();
const rekap = `P = ${jumlahLulus}, gagal = ${jumlahSkenario - jumlahLulus}, T = ${jumlahSkenario}, SR = ${sr}%`;

const tabel = [
  "# Hasil uji API (Table 11)",
  "",
  `Waktu: ${waktu}`,
  `Commit: ${versi.commit}; Node.js: ${versi.node}; server: ${BASE_URL}`,
  "",
  "| ID | Hasil aktual | Status |",
  "| :---: | ----- | :---: |",
  ...hasilUji.map((h) => `| ${h.id} | ${h.aktual} | ${h.status} |`),
  "",
  rekap,
  "",
].join("\n");

await mkdir(FOLDER_HASIL, { recursive: true });
await writeFile(new URL("tabel-11.md", FOLDER_HASIL), tabel); // untuk disalin ke artikel
await writeFile(
  new URL("log-uji-api.json", FOLDER_HASIL), // bukti lengkap request dan respons
  JSON.stringify({ waktu, versi, server: BASE_URL, rekap, hasilUji }, null, 2),
);
console.log(`\n${rekap}`);
console.log("Hasil tersimpan di tests/hasil/tabel-11.md dan tests/hasil/log-uji-api.json");
process.exitCode = jumlahLulus === jumlahSkenario ? 0 : 1;
