// Dashboard guru (/teacher): ringkasan angka, daftar level, dan siswa yang terakhir mencoba
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// .home-greeting, .avatar, warna, dan progress bar dipakai bersama dari beranda siswa
import "./Home.css";
import "./TeacherDashboard.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";
// data guru yang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// batas jumlah soal per level, dari frontend/src/constants.js
import { MAX_PROBLEMS } from "../constants";


// sidebar + panel putih, menunya mengikuti peran (frontend/src/components/StudentLayout.jsx)
import StudentLayout from "../components/StudentLayout";

const colors = ["mint", "orange", "yellow"];
// jumlah siswa di "Hasil terbaru"
const RECENT_LIMIT = 5;

// satu kotak angka di baris atas, dipakai juga di TeacherStudentDetail.jsx
export function StatCard({ color, label, value, note }) {
    return (
        <div className={`stat-card ${color}`}>
            <h2>{label}</h2>
            <p className="stat-value">{value}</p>
            <p>{note}</p>
        </div>
    );
}

// satu baris level: nomor, judul, jumlah soal, status terbit
// halaman Kelola soal (/teacher/levels/:levelId/problems) dibuat di langkah berikutnya
function LevelRow({ level, color }) {
    // "Siap" kalau semua soal sudah terbit, selain itu masih ada draf
    const ready = level.totalProblems > 0 && level.publishedProblems === level.totalProblems;
    const percent = (Math.min(level.totalProblems, MAX_PROBLEMS) / MAX_PROBLEMS) * 100;

    return (
        <Link to={`/teacher/levels/${level.id}/problems`} className="dash-level">
            <span className={`dash-level-num ${color}`}>{level.number}</span>
            <span className="dash-level-info">
                <strong>{level.title}</strong>
                <small>Level {level.number} · {level.publishedProblems} dari {level.totalProblems} soal terbit</small>
            </span>
            <span className="dash-progress">
                <span
                    className="progress-track"
                    role="progressbar"
                    aria-label={`Jumlah soal ${level.title}`}
                    aria-valuemin={0}
                    aria-valuemax={MAX_PROBLEMS}
                    aria-valuenow={level.totalProblems}
                >
                    <span className="progress-fill" style={{ width: `${percent}%` }} />
                </span>
                {level.totalProblems}/{MAX_PROBLEMS}
            </span>
            <span className={`badge ${ready ? "ready" : "draft"}`}>{ready ? "Siap" : "Draf"}</span>
            <span aria-hidden="true">›</span>
        </Link>
    );
}

export default function TeacherDashboard() {
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    const [data, setData] = useState(null);
    const [error, setError] = useState("");

    // ambil 3 data sekaligus dari backend/routes/teacher.js
    useEffect(() => {
        Promise.all([api("/teacher/summary"), api("/teacher/levels"), api("/teacher/students")])
            .then(([summary, levels, students]) => setData({ summary, levels, students }))
            .catch((err) => setError(err.message));
    }, []);

    return (
        <StudentLayout user={user}>
            <h1 className="home-greeting">
                <span className="avatar big orange" aria-hidden="true">{user.name[0]}</span>
                Halo, {user.name}!
            </h1>

            {error && <p role="alert">{error}</p>}
            {!data && !error && <p>Memuat...</p>}
            {data && <DashboardBody {...data} />}
        </StudentLayout>
    );
}

// isi dashboard setelah data datang
function DashboardBody({ summary, levels, students }) {
    const s = summary;
    // persen jawaban benar; 0 kalau belum ada percobaan, supaya tidak membagi nol
    const correctPercent = s.attemptCount ? Math.round((s.correctAttemptCount / s.attemptCount) * 100) : 0;
    const triedCount = students.filter((st) => st.lastAttemptAt).length;
    // siswa yang pernah mencoba, terbaru dulu (tanggal ISO bisa dibandingkan sebagai teks)
    const recent = students
        .filter((st) => st.lastAttemptAt)
        .sort((a, b) => b.lastAttemptAt.localeCompare(a.lastAttemptAt))
        .slice(0, RECENT_LIMIT);

    return (
        <div className="dash-body">
            <div className="stat-row">
                <StatCard color="mint" label="Siswa" value={s.studentCount} note={`${triedCount} sudah pernah mencoba`} />
                <StatCard
                    color="orange"
                    label="Soal terbit"
                    value={`${s.publishedProblemCount}/${s.problemCount}`}
                    note={`${s.levelCount} level · ${s.problemCount - s.publishedProblemCount} draf`}
                />
                <StatCard
                    color="yellow"
                    label="Jawaban benar"
                    value={`${correctPercent}%`}
                    note={`${s.correctAttemptCount} dari ${s.attemptCount} percobaan`}
                />
            </div>

            <div className="dash-columns">
                <section>
                    <h2 className="dash-title">Level &amp; soal</h2>
                    {levels.length === 0 && <p>Belum ada level.</p>}
                    <div className="dash-list">
                        {levels.map((level, i) => (
                            <LevelRow key={level.id} level={level} color={colors[i % colors.length]} />
                        ))}
                    </div>
                </section>

                <section>
                    <h2 className="dash-title">Hasil terbaru</h2>
                    {recent.length === 0 && <p>Belum ada siswa yang mencoba.</p>}
                    <ul className="dash-list">
                        {recent.map((st, i) => (
                            <li key={st.id} className="dash-recent">
                                <span className={`avatar ${colors[i % colors.length]}`} aria-hidden="true">{st.name[0]}</span>
                                <span className="dash-level-info">
                                    <strong>{st.name}</strong>
                                    <small>
                                        Kelas {st.className || "-"} ·{" "}
                                        {new Date(st.lastAttemptAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}
                                    </small>
                                </span>
                                <span className="dash-score">{st.solvedCount}/{st.totalProblems}</span>
                            </li>
                        ))}
                    </ul>
                </section>
            </div>
        </div>
    );
}