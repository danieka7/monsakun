// DAFTAR SOAL SATU LEVEL (/levels/:levelId)
import { useEffect, useState } from "react";
// useParams = membaca bagian alamat seperti :levelId
import { Link, Navigate, useParams } from "react-router-dom";

// gaya halaman, dari frontend/src/pages/Level.css
import "./Level.css";
// data user yang sedang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";

// panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

// teks di bawah soal sesuai statusnya; nama statusnya juga dipakai sebagai class di Level.css
const statusLabel = {
    done: "Selesai",
    current: "Kerjakan Sekarang",
    locked: "Terkunci"
}

// status satu soal, "done", "current", atau "locked"
function problemStatus(problem, index, currentIndex) {
    // sudah pernah dijawab benar
    if(problem.solved) {
        return "done";
    }
    // soal pertama yang belum selesai
    if(index === currentIndex){
        return "current";
    }
    // soal setelahnya belum boleh dikerjakan
    return "locked";
}

// satu kartu soal di grid
function ProblemCard({ problem, status }){
    // isi kartu sama untuk semua status, hanya pembungkusnya yang berbeda
    const content = (
        <>
            <span className="problem-number">Soal {problem.order}</span>
            <span className="problem-expression">{problem.expression}</span>
            <span className="problem-status">{statusLabel[status]}</span>
        </>
    );
    
    // soal terkunci tidak bisa dibuka, jadi kartunya bukan link
    if (status === "locked") {
        return <div className="problem-card locked">{content}</div>
    }
    // soal selesai dan soal saat ini membuka frontend/src/pages/Problem.jsx
    return (
        <Link to={`/problems/${problem.id}`} className={`problem-card ${status}`}>
            {content}
        </Link>
    );
}

// halaman daftar soal satu level
export default function Level(){
    // id level dari alamat /levels/:levelId (frontend/src/App.jsx)
    const { levelId } = useParams();
    // data siswa yang login
    const { user, loading } = useAuth();
    // { level, problems } dari backend, null = belum datang
    const [data, setData] = useState(null);
    // pesan error, contoh "Selesaikan level sebelumnya dulu"
    const [error, setError] = useState("");

    // ambil level dan daftar soal dari GET /api/levels/:levelId/problems
    // backend/routes/student.js
    useEffect(() => {
        if(!user) {
            return;
        }
        api(`/levels/${levelId}/problems`)
            .then(setData)
            .catch((err) => setError(err.message));
    }, [user, levelId]);

    // token masih dicek ke GET /api/auth/me
    if (loading) {
        return <p>Memuat...</p>
    }
    // belum login, lempar ke halaman masuk
    if(!user) {
        return <Navigate to="/login" />;
    }
    // data belum datang, atau level masih terkunci 
    if(!data) {
        return (
            <StudentLayout user={user}>
                {error ? <p role="alert">{error}</p> 
                : <p>Memuat soal...</p>}
            </StudentLayout>
        );
    }

    // pisahkan data level dan daftar soalnya
    const { level, problems } = data;
    // posisi soal pertama yang belum selesai, -1 kalau semua soal sudah selesai
    const currentIndex = problems.findIndex((p) => !p.solved);
    // level tanpa soal dianggap 0%, supaya tidak membagi nol
    const percent = level.total ? (level.solvedCount / level.total) * 100 : 0;

    // hideSidebar: halaman ini tampil tanpa menu samping
    return (
        <StudentLayout user={user} hideSidebar>
            {/* baris atas: tombol kembali, judul, progress */}
            <header className="detail-header">
                {/* tombol kembali ke beranda */}
                <Link to="/home" className="back-button" aria-label="Kembali ke beranda">
                    <span aria-hidden="true">‹</span>
                </Link>

                {/* judul level dan jumlah soal selesai, di sebelah tombol kembali */}
                <div className="detail-heading">
                    <h1>
                        Level {level.number} - {level.title}
                    </h1>
                    <p>
                        {level.solvedCount} dari {level.total} soal selesai
                    </p>
                </div>

                {/* progress bar kanan atas */}
                <div className="detail-progress">
                    <div 
                        className="detail-track"
                        role="progressbar"
                        aria-label={`Progres ${level.title}`}
                        aria-valuemin={0}
                        aria-valuemax={level.total}
                        aria-valuenow={level.solvedCount}
                    >
                        {/* bagian yang terisi, lebarnya sesuai persen */}
                        <div className="detail-fill" style={{ width: `${percent}%` }} />
                    </div>
                    <span>{level.solvedCount}/{level.total}</span>
                </div>


            </header>

            <h2 className="detail-title">
                Daftar soal
            </h2>

            {/* kalau soal kosong */}
            {problems.length === 0 && <p>Belum ada soal</p>}
            {/* satu kartu untuk tiap soal */}
            <div className="problem-grid">
                {problems.map((problem, i) => (
                    <ProblemCard
                        key={problem.id}
                        problem={problem}
                        status={problemStatus(problem, i, currentIndex)}
                    />
                ))}
            </div>
        </StudentLayout>
    );
}