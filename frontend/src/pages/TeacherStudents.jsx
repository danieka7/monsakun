// Daftar siswa (/teacher/students): progres semua siswa, bisa difilter per kelas
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

// .avatar dan warna dari Home.css; .page-header, .page-title dari TeacherLevels.css;
// .badge dari TeacherDashboard.css; .manage-table dan .table-big dari TeacherProblems.css
import "./Home.css";
import "./TeacherLevels.css";
import "./TeacherDashboard.css";
import "./TeacherProblems.css";
import "./TeacherStudents.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";
// data guru yang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

const colors = ["mint", "orange", "yellow"];

// status progres satu siswa: [kelas css badge, label]
function studentStatus(student) {
    if (student.attemptCount === 0) {
        return ["idle", "Belum mulai"];
    }
    if (student.totalProblems > 0 && student.solvedCount === student.totalProblems) {
        return ["ready", "Selesai"];
    }
    return ["draft", "Berjalan"];
}

export default function TeacherStudents() {
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    const [students, setStudents] = useState(null);
    const [error, setError] = useState("");
    // kelas yang dipilih di filter; "" = semua kelas
    const [className, setClassName] = useState("");

    // ambil semua siswa sekali dari GET /api/teacher/students (backend/routes/teacher.js)
    // filter kelas dilakukan di sini, supaya pilihan kelas di dropdown tetap lengkap
    useEffect(() => {
        api("/teacher/students")
            .then(setStudents)
            .catch((err) => setError(err.message));
    }, []);

    if (error) {
        return <StudentLayout user={user}><p role="alert">{error}</p></StudentLayout>;
    }
    if (!students) {
        return <StudentLayout user={user}><p>Memuat...</p></StudentLayout>;
    }

    // daftar kelas unik untuk pilihan filter, urut abjad; siswa tanpa kelas tidak masuk pilihan
    const classes = [...new Set(students.map((s) => s.className).filter(Boolean))].sort();
    const shown = className ? students.filter((s) => s.className === className) : students;

    return (
        <StudentLayout user={user}>
            <header className="page-header">
                <div>
                    <h1 className="page-title">Siswa</h1>
                    <p>{className ? `Kelas ${className}` : "Semua kelas"} · {shown.length} siswa</p>
                </div>
                <select
                    className="filter-select"
                    aria-label="Filter kelas"
                    value={className}
                    onChange={(e) => setClassName(e.target.value)}
                >
                    <option value="">Semua kelas</option>
                    {classes.map((c) => (
                        <option key={c} value={c}>Kelas {c}</option>
                    ))}
                </select>
            </header>

            {shown.length === 0 ? (
                <p>Belum ada siswa.</p>
            ) : (
                <div className="manage-table-wrap">
                    <table className="manage-table">
                        <thead>
                            <tr>
                                <th scope="col">Siswa</th>
                                <th scope="col">Kelas</th>
                                <th scope="col">Soal benar</th>
                                <th scope="col">Percobaan</th>
                                <th scope="col">Terakhir mencoba</th>
                                <th scope="col">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {shown.map((st, i) => {
                                const [statusClass, statusLabel] = studentStatus(st);
                                return (
                                    <tr key={st.id}>
                                        <td>
                                            <div className="student-cell">
                                                <span className={`avatar ${colors[i % colors.length]}`} aria-hidden="true">
                                                    {st.name[0]}
                                                </span>
                                                {/* halaman detail siswa dibuat di langkah berikutnya */}
                                                <Link to={`/teacher/students/${st.id}`}>{st.name}</Link>
                                            </div>
                                        </td>
                                        <td>{st.className || "-"}</td>
                                        <td className="table-big">{st.solvedCount}/{st.totalProblems}</td>
                                        <td>{st.attemptCount}</td>
                                        <td>
                                            {st.lastAttemptAt
                                                ? new Date(st.lastAttemptAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
                                                : "-"}
                                        </td>
                                        <td><span className={`badge ${statusClass}`}>{statusLabel}</span></td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}
        </StudentLayout>
    );
}