// Detail siswa (/teacher/students/:userId): profil, progres per level, dan riwayat jawaban
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";

// .avatar, warna, progress bar dari Home.css; .detail-header, .back-button dari Level.css;
// .stat-*, .dash-*, .badge dari TeacherDashboard.css; .badge.idle dari TeacherStudents.css
import "./Home.css";
import "./Level.css";
import "./TeacherDashboard.css";
import "./TeacherStudents.css";
import "./TeacherStudentDetail.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";
// data guru yang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";
// kotak angka, dari frontend/src/pages/TeacherDashboard.jsx
import { StatCard } from "./TeacherDashboard";

const colors = ["mint", "orange", "yellow"];

// format tanggal + jam, contoh "21 Des 2026, 09.12"
function formatTime(iso) {
    return new Date(iso).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" });
}

// status satu level untuk siswa ini: [kelas css badge, label]
function levelStatus(level) {
    if (!level.unlocked) {
        return ["idle", "Terkunci"];
    }
    if (level.total > 0 && level.solvedCount === level.total) {
        return ["ready", "Selesai"];
    }
    if (level.solvedCount > 0) {
        return ["draft", "Berjalan"];
    }
    return ["idle", "Belum mulai"];
}

export default function TeacherStudentDetail() {
    // id siswa dari alamat /teacher/students/:userId (frontend/src/App.jsx)
    const { userId } = useParams();
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    // profil + progres per level dan riwayat jawaban, dari backend/routes/teacher.js
    useEffect(() => {
        Promise.all([api(`/teacher/students/${userId}`), api(`/teacher/students/${userId}/attempts`)])
            .then(([detail, attempts]) => setData({ ...detail, attempts }))
            .catch((err) => setError(err.message)); // contoh "Siswa tidak ditemukan"
    }, [userId]);

    if (error) {
        return <StudentLayout user={user}><p role="alert">{error}</p></StudentLayout>;
    }
    if (!data) {
        return <StudentLayout user={user}><p>Memuat...</p></StudentLayout>;
    }

    const { student, levels, attempts } = data;
    const solved = levels.reduce((sum, l) => sum + l.solvedCount, 0);
    const total = levels.reduce((sum, l) => sum + l.total, 0);
    const correct = attempts.filter((a) => a.isCorrect).length;
    // persen benar; 0 kalau belum ada percobaan, supaya tidak membagi nol
    const correctPercent = attempts.length ? Math.round((correct / attempts.length) * 100) : 0;
    // riwayat terbaru ada di urutan pertama
    const last = attempts[0];
    // nama level untuk tiap baris riwayat, dicari dari levelId
    const levelTitles = Object.fromEntries(levels.map((l) => [l.id, `Level ${l.number} · ${l.title}`]));

    return (
        <StudentLayout user={user}>
            <header className="detail-header">
                <Link to="/teacher/students" className="back-button" aria-label="Kembali ke daftar siswa">
                    <span aria-hidden="true">‹</span>
                </Link>
                <span className="avatar big orange" aria-hidden="true">{student.name[0]}</span>
                <div className="detail-heading">
                    <h1 className="student-name">{student.name}</h1>
                    {/* poin = soal benar x 10, sama seperti bintang di beranda siswa */}
                    <p>Kelas {student.className || "-"} · {student.username} · {solved * 10} poin</p>
                </div>
            </header>

            <div className="dash-body">
                <div className="stat-row">
                    <StatCard
                        color="mint"
                        label="Soal selesai"
                        value={`${solved}/${total}`}
                        note={`${levels.filter((l) => l.unlocked).length} dari ${levels.length} level terbuka`}
                    />
                    <StatCard
                        color="orange"
                        label="Jawaban benar"
                        value={`${correctPercent}%`}
                        note={`${correct} dari ${attempts.length} percobaan terakhir`}
                    />
                    <StatCard
                        color="yellow"
                        label="Terakhir aktif"
                        value={last ? new Date(last.createdAt).toLocaleDateString("id-ID", { day: "numeric", month: "short" }) : "-"}
                        note={last ? formatTime(last.createdAt) : "Belum pernah mencoba"}
                    />
                </div>

                <div className="dash-columns">
                    <section>
                        <h2 className="dash-title">Progres per level</h2>
                        <ul className="dash-list">
                            {levels.map((level, i) => {
                                const [statusClass, statusLabel] = levelStatus(level);
                                // level tanpa soal dianggap 0%, supaya tidak membagi nol
                                const percent = level.total ? (level.solvedCount / level.total) * 100 : 0;
                                return (
                                    <li key={level.id} className="dash-level">
                                        <span className={`dash-level-num ${level.unlocked ? colors[i % colors.length] : "locked"}`}>
                                            {level.number}
                                        </span>
                                        <span className="dash-level-info">
                                            <strong>{level.title}</strong>
                                            <small>Level {level.number} · {level.solvedCount} dari {level.total} soal benar</small>
                                        </span>
                                        <span className="dash-progress">
                                            <span
                                                className="progress-track"
                                                role="progressbar"
                                                aria-label={`Progres ${level.title}`}
                                                aria-valuemin={0}
                                                aria-valuemax={level.total}
                                                aria-valuenow={level.solvedCount}
                                            >
                                                <span className="progress-fill" style={{ width: `${percent}%` }} />
                                            </span>
                                            {level.solvedCount}/{level.total}
                                        </span>
                                        <span className={`badge ${statusClass}`}>{statusLabel}</span>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    <section>
                        <h2 className="dash-title">Riwayat jawaban</h2>
                        {attempts.length === 0 && <p>Belum pernah mencoba soal.</p>}
                        <ul className="dash-list">
                            {attempts.map((a) => (
                                <li key={a.id} className="dash-recent">
                                    <span className={`avatar ${a.isCorrect ? "mint" : "yellow"}`} aria-hidden="true">
                                        {a.order ?? "?"}
                                    </span>
                                    <span className="dash-level-info">
                                        {/* order dan expression null kalau soalnya sudah dihapus (docs/api.md) */}
                                        <strong>{a.order ? `Soal ${a.order} · ${a.expression}` : "Soal sudah dihapus"}</strong>
                                        <small>{levelTitles[a.levelId] ?? "-"} · {formatTime(a.createdAt)}</small>
                                    </span>
                                    <span className={`attempt-result ${a.isCorrect ? "correct" : "wrong"}`}>
                                        {a.isCorrect ? "Benar" : "Salah"}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </section>
                </div>
            </div>
        </StudentLayout>
    );
}