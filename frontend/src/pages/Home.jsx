import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";

import "./Home.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";

// data user yang sedang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

import StudentLayout from "../components/StudentLayout";

import iconLock from "../assets/icon-lock.svg";


// labael tombol kartu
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

const cardColors = ["mint", "orange", "yellow"];
const cardSymbols = ["+", "−", "±"];

// satu kartu satu level
function LevelCard({ level, color, symbol }) {
    const label = buttonLabel(level);

    // level tanpa soal dianggap 0%, supaya tidak membagi nol
    const percent = level.total ? (level.solvedCount / level.total) * 100 : 0;

    return (
        <article className={`level-card ${level.unlocked ? color : "locked"}`}>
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
                <>
                    {/* <span className="level-symbol" aria-hidden="true">{symbol}</span> */}
                    <div className="level-progress">
                        <div
                            className="progress-track"
                            role="progressbar"
                            aria-label={`Progres ${level.title}`}
                            aria-valuemin={0}
                            aria-valuemax={level.total}
                            aria-valuenow={level.solvedCount}
                        >
                            <div className="progress-fill" style={{width: `${percent}%` }}/>
                        </div>
                        <span>{level.solvedCount}/{level.total}</span>
                    </div>
                </>
            ) 
            // kalau level belum terbuka, menampilkan ikon gembok
            : (
                <img src={iconLock} alt="" className="level-lock" />
            )}
        </article>
    )
} 

export default function Home(){
    const { user, loading } = useAuth();
    const [levels, setLevels] = useState([]);
    const [error, setError] = useState("");

    // ambil level setelah user diketeahui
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

    const stars = levels.reduce((sum, level) => sum + level.solvedCount, 0) * 10;
    const firstName = user.name.split(" ")[0];
    return (
      <StudentLayout user={user} stars={stars}>

        <h1 className="home-greeting">
            <span className="avatar big orange" aria-hidden="true">{firstName[0]}</span>
            Halo, {user.name}
        </h1>
        <h2 className="home-title">Pilih Level</h2>

        {error && <p role="alert">{error}</p>}
        {levels.length === 0 && !error && <p>Belum ada level.</p>}
        <div className="level-list">
          {levels.map((level, i) => (
            <LevelCard
              key={level.id}
              level={level}
              color={cardColors[i % cardColors.length]}
              symbol={cardSymbols[i % cardSymbols.length]}
            />
          ))}
        </div>
      </StudentLayout>
    );
}