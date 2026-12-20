// Kerangka halaman siswa: sidebar menu di kiri + panel putih di kanan

import { Link, NavLink } from "react-router-dom";

// logout() hapus token, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

import "./StudentLayout.css";

import logo from "../assets/monsakun-logo.svg";

export default function StudentLayout({ user, stars, children }) {
    const { logout } = useAuth();

    return(
        <div className="student-page">
            <aside className="student-sidebar">
                <img src={logo} alt="" className="student-logo"/>
                
                <nav className="student-nav">
                    <NavLink to="/home" end>Beranda</NavLink>
                    <NavLink to="/ranking" end>Peringkat</NavLink>
                    <Link to="/login" onClick={logout}>Keluar</Link>
                </nav>
            </aside>

            <main className="student-main">
                <header className="student-topbar">
                    <span>
                        <span className="star" aria-hidden="true">★</span> {stars}
                        <span className="sr-only"> bintang</span>
                    </span>
                    <span>{user.name} | Kelas {user.grade}</span>
                </header>

                {children}
            </main>
        </div>
    );
}