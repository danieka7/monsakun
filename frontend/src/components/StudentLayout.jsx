// Kerangka halaman siswa: sidebar menu di kiri + panel putih di kanan

import { Link, NavLink } from "react-router-dom";

// logout() hapus token, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

import "./StudentLayout.css";

import logo from "../assets/monsakun-logo.svg";

export default function StudentLayout({ user, hideSidebar, children }) {
    const { logout } = useAuth();

    return(
        <div className={`student-page ${hideSidebar ? "no-sidebar" : ""}`}>
            {!hideSidebar && (
            <aside className="student-sidebar">
                <img src={logo} alt="" className="student-logo"/>
                
                <nav className="student-nav">
                    <NavLink to="/home">Beranda</NavLink>
                    <NavLink to="/ranking">Peringkat</NavLink>
                    <Link to="/login" onClick={logout}>Keluar</Link>
                </nav>
            </aside>
            )}
            <main className="student-main">
                {children}
            </main>
        </div>
    );
}