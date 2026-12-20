import { Navigate } from "react-router-dom";

// data user yang sedang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";

import StudentLayout from "../components/StudentLayout";

// import iconLock from "../assets/icon-lock.svg";

export default function Home(){
    const { user, loading } = useAuth();

    // token masih dicek ke GET /api/auth/me
    if (loading) {
        return <p>Memuat...</p>;
    }
    // belum login, lempar ke halaman masuk
    if (!user) {
        return <Navigate to="/login"/>;
    }
    return (
        <StudentLayout user={user} stars={0}>
            <h1 className="home-greeting">Halo, {user.name}</h1>
        </StudentLayout>
    );
}