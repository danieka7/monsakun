// Kerangka halaman siswa: sidebar menu di kiri + panel putih di kanan

import { Link, NavLink } from "react-router-dom";

// logout() hapus token, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

import "./StudentLayout.css";

import logo from "../assets/monsakun-logo.svg";

// menu sidebar tiap peran, isinya [alamat, label]
const menus = {
    student: [["/home", "Beranda"], ["/ranking", "Peringkat"]],
    teacher: [["/teacher", "Dashboard"], ["/teacher/levels", "Kelola level"], ["/teacher/students", "Siswa"], ["/ranking", "Peringkat"]],
}

export default function StudentLayout({ user, hideSidebar, children }) {
    const { logout } = useAuth();

    return(
        <div className={`student-page ${hideSidebar ? "no-sidebar" : ""}`}>
            {!hideSidebar && (
            <aside className="student-sidebar">
                <img src={logo} alt="" className="student-logo"/>
                
                <nav className="student-nav">
                    {menus[user.role].map(([to, label]) => (
                        // end: menu Dashboard (/teacher) tidak ikut aktif di halaman /teacher/...
                        <NavLink key={to} to={to} end={to === "/teacher"}>{label}</NavLink>
                    ))}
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