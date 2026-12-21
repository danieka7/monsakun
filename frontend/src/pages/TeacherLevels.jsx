// Kelola level (/teacher/levels): daftar level, buat level baru, ubah level
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// warna dan progress bar dipakai bersama dari beranda siswa
import "./Home.css";
import "./TeacherLevels.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";
// data guru yang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// batas jumlah soal per level, dari frontend/src/constants.js
import { MAX_PROBLEMS } from "../constants";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";


// satu kartu level: judul, keterangan, jumlah soal, tombol aksi
function LevelCard({ level, onEdit }) {
    const percent = (Math.min(level.totalProblems, MAX_PROBLEMS) / MAX_PROBLEMS) * 100;

    return (
        <article className="manage-card">
            <h2>{level.title}</h2>
            <p>
                Level {level.number} · Kelas {level.grade ?? "-"} · {level.publishedProblems} dari {level.totalProblems} soal terbit
            </p>

            <div className="manage-progress">
                <div
                    className="progress-track"
                    role="progressbar"
                    aria-label={`Jumlah soal ${level.title}`}
                    aria-valuemin={0}
                    aria-valuemax={MAX_PROBLEMS}
                    aria-valuenow={level.totalProblems}
                >
                    <div className="progress-fill" style={{ width: `${percent}%` }} />
                </div>
                <span>{level.totalProblems}/{MAX_PROBLEMS} soal</span>
            </div>

            <div className="manage-actions">
                {/* halaman Kelola soal dibuat di langkah berikutnya */}
                <Link to={`/teacher/levels/${level.id}/problems`} className="pill mint">Kelola soal</Link>
                <button type="button" className="pill outline" onClick={() => onEdit(level)}>Ubah</button>
            </div>
        </article>
    );
}

// form buat level (level kosong) atau ubah level (level berisi data lama)
// POST /api/teacher/levels atau PUT /api/teacher/levels/:levelId, di backend/routes/teacher.js
function LevelForm({ level, onSaved, onCancel }) {
    // PUT mengganti seluruh data, jadi keempat field selalu dikirim
    const [form, setForm] = useState({
        number: level?.number ?? "",
        title: level?.title ?? "",
        description: level?.description ?? "",
        grade: level?.grade ?? 4,
    });
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    // membuat fungsi onChange untuk satu field, sama seperti di Register.jsx
    const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

    // dipanggil saat tombol Simpan ditekan
    async function handleSubmit(e) {
        e.preventDefault();
        // nomor level menentukan urutan untuk semua siswa, jadi minta konfirmasi dulu
        if (
            level &&
            Number(form.number) !== level.number &&
            !window.confirm("Mengubah nomor level akan mengubah urutan level untuk semua siswa. Lanjutkan?")
        ) {
            return;
        }
        setError("");
        setBusy(true);
        // isi input selalu teks, backend butuh angka untuk number dan grade
        const body = { ...form, number: Number(form.number), grade: Number(form.grade) };
        try {
            await api(level ? `/teacher/levels/${level.id}` : "/teacher/levels", {
                method: level ? "PUT" : "POST",
                body,
            });
            onSaved();
        } catch (err) {
            setError(err.message); // contoh "Nomor sudah terpakai"
        } finally {
            setBusy(false);
        }
    }

    return (
        <form className="manage-card level-form" onSubmit={handleSubmit}>
            <h2>{level ? "Ubah level" : "Level baru"}</h2>
            <label>
                Nomor level
                <input type="number" min={1} step={1} value={form.number} onChange={update("number")} required />
            </label>
            <label>
                Judul
                <input value={form.title} onChange={update("title")} required />
            </label>
            <label>
                Deskripsi (opsional)
                <input value={form.description} onChange={update("description")} />
            </label>
            <label>
                Kelas
                <select value={form.grade} onChange={update("grade")}>
                    <option value={4}>Kelas 4</option>
                    <option value={5}>Kelas 5</option>
                    <option value={6}>Kelas 6</option>
                </select>
            </label>

            {error && <p className="form-error" role="alert">{error}</p>}

            <div className="manage-actions">
                <button type="submit" className="pill mint" disabled={busy}>
                    {busy ? "Memproses..." : "Simpan"}
                </button>
                <button type="button" className="pill outline" onClick={onCancel}>Batal</button>
            </div>
        </form>
    );
}

export default function TeacherLevels() {
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    const [levels, setLevels] = useState(null);
    const [error, setError] = useState("");
    // null = form tertutup, "new" = buat level, objek level = ubah level itu
    const [editing, setEditing] = useState(null);
    // dinaikkan setelah simpan, supaya daftar level diambil ulang
    const [version, setVersion] = useState(0);

    // ambil daftar level dari GET /api/teacher/levels (backend/routes/teacher.js)
    useEffect(() => {
        api("/teacher/levels")
            .then(setLevels)
            .catch((err) => setError(err.message));
    }, [version]);

    // setelah level tersimpan: tutup form dan muat ulang daftar
    function handleSaved() {
        setEditing(null);
        setVersion((v) => v + 1);
    }

    return (
        <StudentLayout user={user}>
            <header className="page-header">
                <div>
                    <h1 className="page-title">Kelola level</h1>
                    <p>Tiap level berisi paling banyak {MAX_PROBLEMS} soal.</p>
                </div>
                {editing === null && (
                    <button type="button" className="pill mint" onClick={() => setEditing("new")}>
                        + Buat level
                    </button>
                )}
            </header>

            {error && <p role="alert">{error}</p>}
            {!levels && !error && <p>Memuat...</p>}
            {levels?.length === 0 && editing !== "new" && <p>Belum ada level.</p>}

            {levels && (
                <div className="manage-grid">
                    {editing === "new" && <LevelForm onSaved={handleSaved} onCancel={() => setEditing(null)} />}
                    {levels.map((level) =>
                        // kartu yang sedang diubah berganti jadi form di tempat yang sama
                        editing?.id === level.id ? (
                            <LevelForm key={level.id} level={level} onSaved={handleSaved} onCancel={() => setEditing(null)} />
                        ) : (
                            <LevelCard key={level.id} level={level} onEdit={setEditing} />
                        )
                    )}
                </div>
            )}
        </StudentLayout>
    );
}