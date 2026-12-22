// penjaga rute: hanya peran tertentu yang boleh membuka rute di dalamnya, dipakai di frontend/src/App.jsx
// Navigate = pindahkan ke alamat lain, Outlet = tempat halaman di dalam rute ditampilkan
import { Navigate, Outlet } from "react-router-dom";

// data login dan homePath(), dari frontend/src/AuthContext.jsx
import { homePath, useAuth } from "../AuthContext";

// role = "student" atau "teacher"; tanpa role = semua yang sudah login boleh masuk
export default function RoleRoute({ role }){
    // user = data yang login, loading = token masih dicek
    const { user, loading } = useAuth();

    // token masih dicek ke GET /api/auth/me
    if(loading) {
        return <p>Memuat...</p>;
    }
    // belum login, lempar ke halaman masuk
    if(!user) {
        return <Navigate to="/login" replace />;
    }
    // peran lain dikembalikan ke berandanya sendiri
    if (role && user.role !== role) {
        return <Navigate to={homePath(user.role)} replace/>;
    }
    // lolos semua pengecekan, tampilkan halamannya
    return <Outlet/>;
}
