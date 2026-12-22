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

// warna avatar bergantian; namanya sama dengan class di frontend/src/pages/Home.css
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

// halaman daftar siswa
export default function TeacherStudents() {
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    // daftar siswa dari backend, null = belum datang
    const [students, setStudents] = useState(null);
    // pesan error dari backend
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

    // gagal memuat, tampilkan pesannya saja
    if (error) {
        return <StudentLayout user={user}><p role="alert">{error}</p></StudentLayout>;
    }
    // data belum datang
    if (!students) {
        return <StudentLayout user={user}><p>Memuat...</p></StudentLayout>;
    }

    // daftar kelas unik untuk pilihan filter, urut abjad; siswa tanpa kelas tidak masuk pilihan
    const classes = [...new Set(students.map((s) => s.className).filter(Boolean))].sort();
    // siswa yang ditampilkan sesuai filter
    const shown = className ? students.filter((s) => s.className === className) : students;

    return (
        <StudentLayout user={user}>
            {/* judul, jumlah siswa, dan filter kelas */}
            <header className="page-header">
                <div>
                    <h1 className="page-title">Siswa</h1>
                    <p>{className ? `Kelas ${className}` : "Semua kelas"} · {shown.length} siswa</p>
                </div>
                {/* pilihan kelas; memilih mengubah state className di atas */}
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

            {/* keterangan kalau kosong, atau tabel siswa */}
            {shown.length === 0 ? (
                <p>Belum ada siswa.</p>
            ) : (
                <div className="manage-table-wrap">
                    <table className="manage-table">
                        {/* judul kolom */}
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
                        {/* satu baris untuk tiap siswa */}
                        <tbody>
                            {shown.map((st, i) => {
                                // class dan label badge dari studentStatus() di atas
                                const [statusClass, statusLabel] = studentStatus(st);
                                return (
                                    <tr key={st.id}>
                                        <td>
                                            {/* avatar dan nama siswa */}
                                            <div className="student-cell">
                                                <span className={`avatar ${colors[i % colors.length]}`} aria-hidden="true">
                                                    {st.name[0]}
                                                </span>
                                                {/* membuka frontend/src/pages/TeacherStudentDetail.jsx */}
                                                <Link to={`/teacher/students/${st.id}`}>{st.name}</Link>
                                            </div>
                                        </td>
                                        <td>{st.className || "-"}</td>
                                        {/* soal benar / jumlah soal terbit */}
                                        <td className="table-big">{st.solvedCount}/{st.totalProblems}</td>
                                        <td>{st.attemptCount}</td>
                                        {/* waktu terakhir mencoba, "-" kalau belum pernah */}
                                        <td>
                                            {st.lastAttemptAt
                                                ? new Date(st.lastAttemptAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })
                                                : "-"}
                                        </td>
                                        {/* label status */}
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