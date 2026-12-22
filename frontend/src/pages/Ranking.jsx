// HALAMAN PERINGKAT (/ranking), untuk siswa dan guru
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";

// gaya halaman, dari frontend/src/pages/Ranking.css
import "./Ranking.css";
// data user yang sedang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

// halaman peringkat siswa: top 20, bisa difilter semua siswa atau satu kelas
export default function Ranking() {
    // data user yang login
    const { user, loading } = useAuth();
    // true = hanya teman sekelas, false = semua siswa
    const [myClass, setMyClass] = useState(false);
    // null = masih memuat
    const [rows, setRows] = useState(null);
    // pesan error dari backend
    const [error, setError] = useState("");

  // ambil peringkat dari GET /api/ranking (backend/routes/ranking.js)
  // dipanggil ulang setiap filter berubah
    useEffect(() => {
        if (!user) {
            return;
        }
        // nama kelas di-encode supaya aman dipakai di URL
        const query = myClass ? `?className=${encodeURIComponent(user.className)}` : "";
        // kosongkan data lama supaya tulisan "Memuat" tampil
        setRows(null);
        setError("");
        api(`/ranking${query}`)
            .then(setRows)
            .catch((err) => setError(err.message));
    }, [user, myClass]);

    // token masih dicek ke GET /api/auth/me
    if (loading) {
        return <p>Memuat...</p>;
    }
    // belum login, lempar ke halaman masuk
    if (!user) {
        return <Navigate to="/login" />;
    }

    return (
        <StudentLayout user={user}>
            <h1 className="ranking-title">Peringkat</h1>

            {/* filter; Kelasku hanya muncul kalau user punya kelas (guru tidak punya) */}
            <div className="ranking-filter">
                {/* aria-pressed menandai filter yang aktif, dipakai juga oleh Ranking.css untuk warnanya */}
                <button
                    type="button"
                    aria-pressed={!myClass}
                    onClick={() => setMyClass(false)}
                >
                    Semua
                </button>
                {user.className && (
                <button
                    type="button"
                    aria-pressed={myClass}
                    onClick={() => setMyClass(true)}
                >
                    Kelasku ({user.className})
                </button>
                )}
            </div>

            {/* pesan error, sedang memuat, atau peringkat kosong */}
            {error && <p role="alert">{error}</p>}
            {!rows && !error && <p>Memuat peringkat...</p>}
            {rows?.length === 0 && <p>Belum ada siswa yang menjawab benar.</p>}

            {/* daftar peringkat */}
            {rows?.length > 0 && (
                <ol className="rank-list">
                    {rows.map((row) => (
                    // baris milik siswa yang login diberi warna kuning
                        <li key={row.userId} className={`rank-row ${row.userId === user.id ? "me" : ""}`}>
                            {/* nomor, nama + kelas, jumlah soal benar, jumlah percobaan */}
                            <span className="rank-num">{row.rank}</span>
                            <span className="rank-name">{row.name} {row.className && <small> · {row.className}</small>}</span>
                            <span>{row.solvedCount} soal benar</span>
                            <span className="rank-tries">{row.tries} percobaan</span>
                        </li>
                    ))}
                </ol>
            )}
        </StudentLayout>
    );
}