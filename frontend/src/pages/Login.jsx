// untuk menyimpan isi input,pesan error, dan status loading
import { useState } from "react";

// link = pindah halaman tanpa reload
import { Link, Navigate } from "react-router-dom";

// useAuth() memeberi fungsi login()
// dari frontend/src/AuthContext.jsx
import { homePath, useAuth } from "../AuthContext";

// kerangka halaman dan komponen input dari
// frontend/src/component/AuthLayout.jsx
import AuthLayout, { Field, PasswordField } from "../components/AuthLayout";

// ikon user untuk field username
import iconUser from "../assets/icon-user.svg";

// icon Alert untuk pesan error
import iconAlert from "../assets/icon-alert.svg";


export default function Login(){
    // fungsi login dari frontend/src/AuthContext.jsx
    const { login, user, loading } = useAuth();

    // isi input username
    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    
    // pesan error dibawah field
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function handleSubmit(e) {
        // cegah browser me-reload halaman, perilaku bawaan form
        e.preventDefault();
        // hapus pesan error dari percobaan sebelumnya
        setError("");
        // tandai sedang memproses
        setBusy(true);
        
        // [BACKEND] kirim ke POST /api/auth/login (backend/routes/auth.js)
        try {
          // setelah berhasil, user terisi dan pengecekan di bawah memindahkan halaman
          await login(username, password);
        } catch (err) {
          setError(err.message); // contoh "Username atau password salah"
        } finally {
          // selesai memproses
          setBusy(false);
        }   
    }

    // token masih dicek ke GET /api/auth/me
    if(loading) {
      return <p>Memuat...</p>;
    }

    // sudah login (token masih valid, atau baru berhasil login), langsung ke beranda sesuai peran
    if(user){
      return <Navigate to={homePath(user.role)} replace/>;
    }

    return (
        <AuthLayout title="Masuk">
          {/* onSubmit menjalankan handleSubmit saat form dikirim */}
            <form className="auth-form" onSubmit={handleSubmit}>
            {/* input username */}
            <Field
              icon={iconUser}
              placeholder="Username"
              value={username}
              // setiap ketikan disimpan ke state username
              onChange={(e) => setUsername(e.target.value)}
              // bantu browser mengisi otomatis username yang tersimpan
              autoComplete="username"
              // browser menolak kirim form kalau kosong
              required
            />
            {/* input password dengan tombol mata */}
            <PasswordField
              value={password}
              // setiap ketikan disimpan ke state password
              onChange={(e) => setPassword(e.target.value)}
              // bantu password manager mengisi password yang tersimpan
              autoComplete="current-password"
              required
            />
            {/* pesan error hanya tampil kalau ada isinya */}
            {/* role="alert" membuat pembaca layar langsung membacakannya */}
            {error && (
            <p className="auth-error" role="alert">
                <img src={iconAlert} alt="" /> {error}
              </p>
            )}
            {/* tombol kirim; nonaktif selama busy */}
            <button className="auth-submit" disabled={busy}>
              {/* teks tombol berubah saat memproses */}
              {busy ? "Memproses..." : "Masuk"}
            </button>
          </form>
          {/* link ke halaman daftar untuk yang belum punya akun */}
          <p className="auth-switch">
            Belum punya akun? <Link to="/register">Daftar</Link>
          </p>
        </AuthLayout>
    )
}