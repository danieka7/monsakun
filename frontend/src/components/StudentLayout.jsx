// Kerangka halaman siswa dan guru: sidebar menu di kiri + panel putih di kanan

// NavLink = link yang otomatis diberi class "active" kalau alamatnya sedang dibuka
import { Link, NavLink } from "react-router-dom";

// logout() hapus token, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

// gaya kerangka, dari frontend/src/components/StudentLayout.css
import "./StudentLayout.css";

// logo monsakun, dari frontend/src/assets/monsakun-logo.svg
import logo from "../assets/monsakun-logo.svg";

// menu sidebar tiap peran, isinya [alamat, label]. alamatnya terdaftar di frontend/src/App.jsx
const menus = {
    student: [["/home", "Beranda"], ["/ranking", "Peringkat"]],
    teacher: [["/teacher", "Dashboard"], ["/teacher/levels", "Kelola level"], ["/teacher/students", "Siswa"], ["/ranking", "Peringkat"]],
}

// user = data yang login, hideSidebar = sembunyikan menu (dipakai Level.jsx), children = isi halaman
export default function StudentLayout({ user, hideSidebar, children }) {
    const { logout } = useAuth();

    return(
        // class no-sidebar membuat panel putih selebar layar (StudentLayout.css)
        <div className={`student-page ${hideSidebar ? "no-sidebar" : ""}`}>
            {/* sidebar, hanya tampil kalau hideSidebar tidak diisi */}
            {!hideSidebar && (
            <aside className="student-sidebar">
                <img src={logo} alt="" className="student-logo"/>
                
                {/* menu sesuai peran user yang login */}
                <nav className="student-nav">
                    {menus[user.role].map(([to, label]) => (
                        // end: menu Dashboard (/teacher) tidak ikut aktif di halaman /teacher/...
                        <NavLink key={to} to={to} end={to === "/teacher"}>{label}</NavLink>
                    ))}
                    {/* keluar: hapus data login, lalu pindah ke halaman masuk */}
                    <Link to="/login" onClick={logout}>Keluar</Link>
                </nav>
            </aside>
            )}
            {/* panel putih berisi halaman yang memakai kerangka ini */}
            <main className="student-main">
                {children}
            </main>
        </div>
    );
}