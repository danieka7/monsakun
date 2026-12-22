// Menyimpan data login dan menyediakan fungsi login, daftar, dan keluar untuk semua halaman
import { createContext, useContext, useEffect, useState } from "react";
// fungsi pemanggil backend, dari frontend/src/api.js
import { api } from "./api";

// wadah data login yang bisa dibaca dari komponen mana pun
const AuthContext = createContext(null);

// pembungkus aplikasi yang menyimpan siapa yang sedang login

// saat halaman dibuka atau direfresh, token di localStorage dicek ke GET /api/auth/me
// supaya pengguna tidak perlu login ulang
export function AuthProvider({ children }){
    // data user dari backend
    // bentuk data dari fungsi publicUser() di backend/routes/auth.js
    const [user, setUser] = useState(null);
    // true selama token masih dicek, supaya halaman tidak sempat melempar ke /login
    const [loading, setLoading] = useState(true);

    // jalan sekali saat aplikasi pertama dibuka
    useEffect(() =>{
        // tidak ada token berarti belum pernah login, tidak perlu tanya backend
        if(!localStorage.getItem("token")){
            setLoading(false);
            return;
        }

        // GET /api/auth/me, endpointnya di backend/routes/auth.js
        // token dikirim otomatis oleh api() di frontend/src/api.js
        // lalu diperiksa oleh requireAuth di backend/middleware/auth.js
        api("/auth/me")
            .then((data) => setUser(data.user))
            // token kadaluarsa atau tidak valid dibuang agar tidak dipakai lagi
            .catch(() => localStorage.removeItem("token"))
            .finally(() => setLoading(false));
    }, []);
    // -- LOGIN
    // login dengan username dan password
    // mengembalikan data user; perpindahan halaman diatur di frontend/src/pages/Login.jsx
    // kalau gagal, melempar error dengan pesan dari backend
    async function login(username, password){
        // POST /api/auth/login, endpoint nya di backend/routes/auth.js
        const data = await api("/auth/login", {
            method: "POST",
            body: { username, password }
        });
        // token ini dibaca lagi oleh api() di frontend/src/api.js untuk request berikutnya
        localStorage.setItem("token", data.token);
        setUser(data.user);
        return data.user;
    }
    
    // -- DAFTAR AKUN
    // daftar akun siswa baru, lalu langsung dianggap login.
    // form berisi { name, username, password, className, grade } dari frontend/src/pages/Register.jsx (grade selalu 4),
    // sesuai yang dibaca POST /api/auth/register di backend/routes/auth.js
    async function register(form){
        const data = await api("/auth/register", {
            method: "POST",
            body: form 
        })
        
        // token ini dibaca lagi oleh api() di frontend/src/api.js
        localStorage.setItem("token", data.token);
        setUser(data.user);
        return data.user;
    }
    
    // -- keluar akun
    // hapus token dan data user. logout tidak perlu memanggil backend karena JWT 
    // tidak disimpan di server
    function logout(){
        localStorage.removeItem("token");
        setUser(null);
    }
    
    return(
        // isi value bisa dibaca semua komponen di dalam AuthProvider lewat useAuth()
        <AuthContext.Provider value={{ user, loading, login, register, logout }}>
        {/* children = komponen App, dikirim dari frontend/src/main.jsx */}
        {children}    
        </AuthContext.Provider>
    );
}

// cara singkat membaca data login dari komponen lain, contoh: const { user } = useAuth()
export function useAuth(){
    return useContext(AuthContext)
}

// alamat beranda tiap peran, dipakai oleh Login.jsx, Register.jsx, dan components/RoleRoute.jsx
export function homePath(role){
    return role === "teacher" ? "/teacher" : "/home";
}