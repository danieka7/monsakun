// Kelola soal (/teacher/levels/:levelId/problems): daftar soal satu level, terbitkan/tarik, hapus
// useParams = membaca :levelId dari alamat
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

// .page-header, .page-title, .pill, .form-error dari TeacherLevels.css; .badge dari TeacherDashboard.css
import "./TeacherLevels.css";
import "./TeacherDashboard.css";
import "./TeacherProblems.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";
// data guru yang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";
// batas jumlah soal per level, dari frontend/src/constants.js
import { MAX_PROBLEMS } from "../constants";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

// halaman Kelola soal
export default function TeacherProblems() {
    // id level dari alamat /teacher/levels/:levelId/problems (frontend/src/App.jsx)
    const { levelId } = useParams();
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    // data level untuk judul, null = belum datang
    const [level, setLevel] = useState(null);
    // daftar soal level ini, null = belum datang
    const [problems, setProblems] = useState(null);
    // pesan gagal memuat halaman
    const [error, setError] = useState("");
    // pesan gagal terbitkan/hapus, contoh: soal yang sudah dikerjakan siswa tidak boleh dihapus
    const [actionError, setActionError] = useState("");
    // id soal yang sedang diproses, supaya tombolnya tidak ditekan dua kali
    const [busyId, setBusyId] = useState(null);

    // ambil daftar level (untuk judul) dan daftar soal level ini, dari backend/routes/teacher.js
    useEffect(() => {
        Promise.all([api("/teacher/levels"), api(`/teacher/levels/${levelId}/problems`)])
            .then(([levels, list]) => {
                setLevel(levels.find((l) => l.id === levelId));
                setProblems(list);
            })
            .catch((err) => setError(err.message)); // contoh "Level tidak ditemukan"
    }, [levelId]);

    // terbitkan atau tarik satu soal: PATCH /api/teacher/problems/:problemId/publish
    async function togglePublish(problem) {
        setActionError("");
        setBusyId(problem.id);
        try {
            const updated = await api(`/teacher/problems/${problem.id}/publish`, {
                method: "PATCH",
                body: { published: !problem.published },
            });
            // ganti soal itu saja dengan data terbaru dari server
            setProblems((list) => list.map((p) => (p.id === updated.id ? updated : p)));
        } catch (err) {
            setActionError(err.message);
        } finally {
            setBusyId(null);
        }
    }

    // hapus soal setelah dikonfirmasi: DELETE /api/teacher/problems/:problemId
    async function remove(problem) {
        if (!window.confirm(`Hapus soal ${problem.order} (${problem.expression})? Soal yang dihapus tidak bisa dikembalikan.`)) {
            return;
        }
        setActionError("");
        setBusyId(problem.id);
        try {
            await api(`/teacher/problems/${problem.id}`, { method: "DELETE" });
            // buang soal itu dari daftar tanpa memuat ulang halaman
            setProblems((list) => list.filter((p) => p.id !== problem.id));
        } catch (err) {
            setActionError(err.message); // contoh "Soal sudah dikerjakan siswa, tarik soal ..."
        } finally {
            setBusyId(null);
        }
    }

    // gagal memuat, tampilkan pesannya saja
    if (error) {
        return <StudentLayout user={user}><p role="alert">{error}</p></StudentLayout>;
    }
    // data belum datang
    if (!problems) {
        return <StudentLayout user={user}><p>Memuat...</p></StudentLayout>;
    }

    // judul halaman dan jumlah soal yang sudah terbit
    const title = level ? `Level ${level.number} · ${level.title}` : "Level";
    const publishedCount = problems.filter((p) => p.published).length;

    return (
        <StudentLayout user={user}>
            {/* jalur halaman: Kelola level › level ini */}
            <nav className="breadcrumb" aria-label="Lokasi halaman">
                <Link to="/teacher/levels">Kelola level</Link> › <span>{title}</span>
            </nav>

            {/* judul, jumlah soal terbit, dan tombol buat soal */}
            <header className="page-header">
                <div>
                    <h1 className="page-title">Soal {title}</h1>
                    <p>{publishedCount} dari {problems.length} soal terbit. Soal baru tersimpan sebagai draf.</p>
                </div>
                {/* order soal hanya 1-10, jadi level yang sudah penuh tidak bisa ditambah */}
                {problems.length < MAX_PROBLEMS && (
                    <Link to={`/teacher/levels/${levelId}/problems/new`} className="pill mint">+ Buat soal</Link>
                )}
            </header>

            {/* pesan gagal terbitkan atau hapus */}
            {actionError && <p className="form-error" role="alert">{actionError}</p>}

            {/* keterangan kalau kosong, atau tabel soal */}
            {problems.length === 0 ? (
                <p>Belum ada soal di level ini.</p>
            ) : (
                <div className="manage-table-wrap">
                    <table className="manage-table">
                        {/* judul kolom */}
                        <thead>
                            <tr>
                                <th scope="col">No</th>
                                <th scope="col">Operasi</th>
                                <th scope="col">Instruksi</th>
                                <th scope="col">Slot</th>
                                <th scope="col">Status</th>
                                <th scope="col">Aksi</th>
                            </tr>
                        </thead>
                        {/* satu baris untuk tiap soal */}
                        <tbody>
                            {problems.map((p) => (
                                <tr key={p.id}>
                                    <td className="table-big">{p.order}</td>
                                    <td className="table-big">{p.expression}</td>
                                    <td>{p.instruction}</td>
                                    <td>{p.slotCount} kartu</td>
                                    <td>
                                        {/* label Terbit / Draf */}
                                        <span className={`badge ${p.published ? "ready" : "draft"}`}>
                                            {p.published ? "Terbit" : "Draf"}
                                        </span>
                                    </td>
                                    <td>
                                        {/* tombol terbitkan/tarik, ubah, dan hapus */}
                                        <div className="table-actions">
                                            <button type="button" className="pill outline" disabled={busyId === p.id} onClick={() => togglePublish(p)}>
                                                {p.published ? "Tarik" : "Terbitkan"}
                                            </button>
                                            {/* membuka form ubah soal, frontend/src/pages/TeacherProblemForm.jsx */}
                                            <Link to={`/teacher/problems/${p.id}/edit`} className="pill outline">Ubah</Link>
                                            <button type="button" className="pill danger" disabled={busyId === p.id} onClick={() => remove(p)}>
                                                Hapus
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </StudentLayout>
    );
}