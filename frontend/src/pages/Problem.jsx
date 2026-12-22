// HALAMAN MENGERJAKAN SOAL (/problems/:problemId): susun kartu lalu periksa jawaban
import { useEffect, useState } from "react";
// useParams = membaca :problemId dari alamat
import { Link, Navigate, useParams } from "react-router-dom";

// header (tombol kembali, judul, progress) memakai class dari Level.css, sisanya dari Problem.css
import "./Level.css";
import "./Problem.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";

// data user yang sedang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// latar pola + panel putih, dipakai semua keadaan halaman
function Frame({ children }) {
    return (
    <div className="story-page">
        <main className="story-panel">{children}</main>
    </div>
    );
}

// halaman soal. key={problemId} membuat semua state kembali kosong
// saat pindah ke soal lain lewat "Soal berikutnya" / "Soal sebelumnya"
export default function ProblemPage() {
    // id soal dari alamat /problems/:problemId (frontend/src/App.jsx)
    const { problemId } = useParams();
    return <Problem key={problemId} problemId={problemId} />;
}

// isi halaman satu soal
function Problem({ problemId }) {
    // data siswa yang login
    const { user, loading } = useAuth();
    // isi soal dari backend, null = belum datang
    const [problem, setProblem] = useState(null);
    // { level, problems } dari backend, null = belum datang
    const [levelData, setLevelData] = useState(null);
    // pesan error dari backend
    const [error, setError] = useState("");
    // key kartu yang sudah dipilih, urut dari slot 1
    const [selected, setSelected] = useState([]);
    // balasan POST /api/attempts, null kalau belum diperiksa
    const [result, setResult] = useState(null);
    // true = jawaban sedang diperiksa, tombol nonaktif
    const [checking, setChecking] = useState(false);

  // ambil soal dari GET /api/problems/:problemId, lalu daftar soal levelnya
  // dari GET /api/levels/:levelId/problems (backend/routes/student.js)
  // daftar soal dipakai untuk total soal, progress, dan soal sebelum/berikutnya
    useEffect(() => {
        if (!user) {
            return;
        }
        // soal diambil dulu karena levelId-nya dibutuhkan request kedua
        async function load() {
            const p = await api(`/problems/${problemId}`);
            const data = await api(`/levels/${p.levelId}/problems`);
            setProblem(p);
            setLevelData(data);
        }
        load().catch((err) => setError(err.message));
    }, [user, problemId]);

  // token masih dicek ke GET /api/auth/me
    if (loading) {
        return <p>Memuat...</p>;
    }
    // belum login, lempar ke halaman masuk
    if (!user) {
        return <Navigate to="/login" />;
    }
    // data belum datang, atau soal terkunci / tidak ada
    if (!problem || !levelData) {
        return (
            <Frame>
                {error ? <p role="alert">{error}</p> : <p>Memuat soal...</p>}
            </Frame>
        );
    }

    // posisi soal ini di daftar, untuk mencari soal sebelum dan sesudahnya
    const { level, problems } = levelData;
    const index = problems.findIndex((p) => p.id === problem.id);
    // undefined kalau ini soal pertama (prev) atau soal terakhir (next)
    const prev = problems[index - 1];
    const next = problems[index + 1];
    // setelah diperiksa, pakai angka terbaru dari POST /api/attempts
    const solvedCount = result ? result.solvedCount : level.solvedCount;
    // level tanpa soal dianggap 0%, supaya tidak membagi nol
    const percent = level.total ? (solvedCount / level.total) * 100 : 0;
    // true = semua slot sudah terisi
    const full = selected.length === problem.slotCount;
    // jawaban benar mengunci slot dan kartu supaya tidak diubah lagi
    const locked = result?.isCorrect === true;
    // isi tiap slot: key kartu, atau undefined kalau masih kosong
    const slots = Array.from(
        { length: problem.slotCount },
        (_, i) => selected[i],
    );

    // teks kartu dari key-nya
    function textOf(key) {
        return problem.cards.find((c) => c.key === key).text;
    }

    // klik kartu kanan: isi slot kosong berikutnya
    function pickCard(key) {
        if (locked || full) {
            return;
        }
        // hasil pemeriksaan lama dihapus karena susunannya berubah
        setSelected([...selected, key]);
        setResult(null);
    }

  // klik kartu di slot: kembalikan ke daftar kanan, slot di bawahnya naik
    function removeCard(slot) {
        if (locked) {
            return;
        }
        setSelected(selected.filter((_, i) => i !== slot));
        setResult(null);
    }

  // kosongkan semua slot
    function reset() {
        setSelected([]);
        setResult(null);
    }

    // kirim susunan ke POST /api/attempts, backend yang menilai benar/salah
    async function check() {
        setChecking(true);
        setError("");
        try {
        // backend/routes/student.js membalas { isCorrect, solvedCount, total, levelCompleted }
        const res = await api("/attempts", {
            method: "POST",
            body: { problemId: problem.id, selectedCards: selected },
        });
        setResult(res);
        } catch (err) {
        setError(err.message);
        } finally {
        setChecking(false);
        }
    }

    // isi bar bawah: hasil benar, hasil salah, atau tombol biasa
    let bar;
    // jawaban benar: bar hijau
    if (result?.isCorrect) {
        bar = (
        <div className="story-bar correct">
            <span className="story-bar-icon" aria-hidden="true">
            ✓
            </span>
            <div className="story-bar-text">
                <strong>Hebat! Soal ceritamu benar</strong>
                <p>
                {result.levelCompleted
                    ? "Semua soal di level ini sudah selesai."
                    : "Ayo lanjut ke soal berikutnya."}
                </p>
            </div>
            {/* ke soal berikutnya, atau kembali ke level kalau ini soal terakhir */}
            {next ? (
                <Link to={`/problems/${next.id}`} className="story-button dark">
                    Soal berikutnya ›
                </Link>
            ) : (
                <Link to={`/levels/${level.id}`} className="story-button dark">
                    Kembali ke level
                </Link>
            )}
        </div>
        );
    } else if (result) {
        // jawaban salah: bar oranye dengan tombol mulai lagi
        bar = (
        <div className="story-bar wrong">
            <span className="story-bar-icon" aria-hidden="true">
                ✕
            </span>
            <div className="story-bar-text">
                <strong>Belum tepat, coba susun lagi</strong>
                <p>Klik kartu di kotak untuk menukarnya, atau mulai dari awal.</p>
            </div>
            <button type="button" className="story-button dark" onClick={reset}>
                Ulangi
            </button>
        </div>
        );
    } else {
        // belum diperiksa: tombol soal sebelumnya, ulangi, dan periksa
        bar = (
        <div className="story-bar">
            {/* soal pertama tidak punya soal sebelumnya */}
            {prev && (
                <Link to={`/problems/${prev.id}`} className="story-button">
                    ‹ Soal sebelumnya
                </Link>
            )}
            <div className="story-bar-actions">
                {/* kosongkan slot, nonaktif kalau belum ada kartu */}
                <button
                    type="button"
                    className="story-button"
                    onClick={reset}
                    disabled={selected.length === 0}
                >
                Ulangi
                </button>
                {/* baru bisa diperiksa kalau semua slot terisi */}
                <button
                    type="button"
                    className="story-button primary"
                    onClick={check}
                    disabled={!full || checking}
                >
                {checking ? "Memeriksa..." : "Periksa jawaban"}
                </button>
            </div>
        </div>
        );
    }

    return (
        <Frame>
            {/* baris atas: tombol kembali, judul, progress (gaya dari Level.css) */}
            <header className="detail-header">
                <Link
                    to={`/levels/${level.id}`}
                    className="back-button"
                    aria-label="Kembali ke daftar soal"
                >
                    <span aria-hidden="true">‹</span>
                </Link>

                <div className="detail-heading">
                    <h1>Level {level.number} - {level.title}</h1>
                    <p>Soal {problem.order} dari {level.total}</p>
                </div>

                {/* progress level, bertambah setelah jawaban benar */}
                <div className="detail-progress">
                    <div
                        className="detail-track"
                        role="progressbar"
                        aria-label={`Progres ${level.title}`}
                        aria-valuemin={0}
                        aria-valuemax={level.total}
                        aria-valuenow={solvedCount}
                    >
                        <div className="detail-fill" style={{ width: `${percent}%` }} />
                    </div>
                    <span>{solvedCount} / {level.total}</span>
                </div>
            </header>

            {/* isi tengah dua kolom */}
            <div className="story-body">
                {/* kolom kiri: tugas + slot jawaban */}
                <section>
                    {/* kotak kuning: tugas dan operasi hitungnya */}
                    <div className="story-task">
                        <div>
                            <h2>Susun kartu menjadi soal cerita untuk:</h2>
                            <p>Pilih {problem.slotCount} kartu, lalu urutkan dari atas ke bawah.</p>
                        </div>
                        <span className="story-expression">{problem.expression}</span>
                    </div>

                    {/* judul dan petunjuk slot */}
                    <h2 className="story-title">Soal ceritamu</h2>
                    <p className="story-hint">
                        Klik kartu di kanan untuk mengisi kotak berikutnya. Klik kartu di
                        kotak untuk mengembalikannya.
                    </p>

                    {/* slot jawaban bernomor */}
                    <ol className="story-slots">
                        {slots.map((key, i) => (
                            <li key={i} className="story-slot-row">
                                <span className="story-slot-number">{i + 1}</span>
                                {/* terisi: tombol untuk mengembalikan kartu, kosong: kotak putus-putus */}
                                {key ? (
                                    <button
                                        type="button"
                                        className="story-slot"
                                        onClick={() => removeCard(i)}
                                        disabled={locked}
                                    >
                                        {textOf(key)}
                                    </button>
                                ) : (
                                    <div className="story-slot empty">Pilih kartu...</div>
                                )}
                            </li>
                        ))}
                    </ol>
                </section>

                {/* kolom kanan: semua kartu, termasuk pengecoh */}
                <section>
                    {/* judul dan jumlah kartu pengecoh */}
                    <h2 className="story-title first">Pilih kartu kalimat</h2>
                    <p className="story-hint">
                        Ada {problem.cards.length - problem.slotCount} kartu pengecoh. Pilih
                        dengan teliti!
                    </p>
                    {/* klik kartu untuk mengisi slot; kartu yang sudah dipakai nonaktif */}
                    <div className="story-cards">
                        {problem.cards.map((card) => (
                            <button
                                key={card.key}
                                type="button"
                                className="story-card"
                                onClick={() => pickCard(card.key)}
                                disabled={locked || selected.includes(card.key)}
                            >
                                {card.text}
                            </button>
                        ))}
                    </div>
                </section>
            </div>

            {/* pesan error dari backend */}
            {error && (<p role="alert" className="story-error">{error}</p>)}

            {/* bar bawah dari variabel bar di atas. role="status": pembaca layar membacakan hasil pemeriksaan */}
            <footer role="status">{bar}</footer>
        </Frame>
    );
}