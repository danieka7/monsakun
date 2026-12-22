// BERANDA SISWA (/home): sapaan dan daftar level
import { useEffect, useState } from "react";
// Link = pindah halaman tanpa reload, Navigate = pindahkan halaman otomatis
import { Link, Navigate } from "react-router-dom";

// gaya beranda, dari frontend/src/pages/Home.css
import "./Home.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";

// data user yang sedang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

// ikon gembok untuk level terkunci, dari frontend/src/assets/icon-lock.svg
import iconLock from "../assets/icon-lock.svg";


// label tombol kartu sesuai progres level
function buttonLabel(level) {
    if (!level.unlocked) {
        return "Terkunci";
    }
    if (level.solvedCount === level.total){
        return "Ulangi";
    } 
    if (level.solvedCount > 0){
        return "Lanjutkan";
    } 
    return "Mulai";
}

// warna kartu bergantian; namanya sama dengan class di frontend/src/pages/Home.css
const cardColors = ["mint", "orange", "yellow"];

// satu kartu satu level. data level dari getLevelsWithProgress di backend/utils/progress.js
function LevelCard({ level, color, symbol }) {
    const label = buttonLabel(level);

    // level tanpa soal dianggap 0%, supaya tidak membagi nol
    const percent = level.total ? (level.solvedCount / level.total) * 100 : 0;

    return (
        // kartu berwarna kalau terbuka, abu-abu kalau terkunci
        <article className={`level-card ${level.unlocked ? color : "locked"}`}>
            {/* kiri: judul, nomor level, dan tombol */}
            <div className="level-info">
                <h3>{level.title}</h3>
                <p>Level {level.number}</p>
                
                {/* level terkunci tidak bisa dibuka, jadi tombolnya bukan link */}
                {level.unlocked ? (
                    <Link to ={`/levels/${level.id}`} className="level-button">{label}</Link>
                    ) : (
                    <span className="level-button">{label}</span>
                )}
            </div>
            
            {/* kalau level terbuka, tampilkan progress */}
            {level.unlocked ? (
                <div className="level-progress">
                    {/* jalur progress; atribut aria dibaca oleh pembaca layar */}
                    <div
                        className="progress-track"
                        role="progressbar"
                        aria-label={`Progres ${level.title}`}
                        aria-valuemin={0}
                        aria-valuemax={level.total}
                        aria-valuenow={level.solvedCount}
                    >
                        {/* bagian yang terisi, lebarnya sesuai persen */}
                        <div className="progress-fill" style={{width: `${percent}%` }}/>
                    </div>
                    {/* angka soal selesai / jumlah soal */}
                    <span>{level.solvedCount}/{level.total}</span>
                </div>
            ) 
            // kalau level belum terbuka, menampilkan ikon gembok
            : (
                <img src={iconLock} alt="" className="level-lock" />
            )}
        </article>
    )
} 

// halaman beranda siswa
export default function Home(){
    // data siswa yang login
    const { user, loading } = useAuth();
    // daftar level dari backend
    const [levels, setLevels] = useState([]);
    // pesan error dari backend
    const [error, setError] = useState("");

    // ambil level setelah user diketahui, dari GET /api/levels (backend/routes/student.js)
    useEffect(() => {
        if(!user) {
            return;
        }
        api("/levels")
            .then(setLevels)
            .catch((err) => setError(err.message));
    }, [user]);

    // token masih dicek ke GET /api/auth/me
    if (loading) {
        return <p>Memuat...</p>;
    }
    // belum login, lempar ke halaman masuk
    if (!user) {
        return <Navigate to="/login"/>;
    }

    // bintang = 10 poin untuk tiap soal benar. prop stars belum dibaca di StudentLayout.jsx
    const stars = levels.reduce((sum, level) => sum + level.solvedCount, 0) * 10;
    // kata pertama dari nama, huruf depannya dipakai di avatar
    const firstName = user.name.split(" ")[0];
    return (
      <StudentLayout user={user} stars={stars}>

        {/* sapaan dengan avatar huruf depan nama */}
        <h1 className="home-greeting">
            <span className="avatar big orange" aria-hidden="true">{firstName[0]}</span>
            Halo, {user.name}
        </h1>
        <h2 className="home-title">Pilih Level</h2>

        {/* pesan error, atau keterangan kalau level kosong */}
        {error && <p role="alert">{error}</p>}
        {levels.length === 0 && !error && <p>Belum ada level.</p>}
        {/* satu kartu untuk tiap level */}
        <div className="level-list">
          {levels.map((level, i) => (
            <LevelCard
              key={level.id}
              level={level}
              // warna diulang dari awal setelah warna terakhir
              color={cardColors[i % cardColors.length]}
            />
          ))}
        </div>
      </StudentLayout>
    );
}