// Kerangka halaman siswa: sidebar menu di kiri + panel putih di kanan

import { Link, NavLink } from "react-router-dom";

import "./StudentLayout.css";

import logo from "../assets/monsakun-logo.svg";

export default function StudentLayout({ user, stars, children }) {
    return(
        <div className="student-page">
            <aside className="student-sidebar">
                <img src={logo} alt="" className="student-logo"/>
                
                <nav className="student-nav">
                    <NavLink to="/" end>Beranda</NavLink>
                    <NavLink to="/rank" end>Peringkat</NavLink>
                    <NavLink to="/login" end>Keluar</NavLink>
                </nav>
            </aside>

            <main className="student-main">
                <header className="student-topbar">
                    <span>
                        <span className="star" aria-hidden="true">A</span> {stars}
                        <span className="sr-only"> bintang</span>
                    </span>
                    <span>{user.name} | Kelas {user.grade}</span>
                </header>

                {children}
            </main>
        </div>
    );
}