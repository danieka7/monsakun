// HALAMAN MASUK (/login)
// untuk menyimpan isi input, pesan error, dan status loading
import { useState } from "react";

// Link = pindah halaman tanpa reload, Navigate = pindahkan halaman otomatis
import { Link, Navigate } from "react-router-dom";

// useAuth() memberi fungsi login(), homePath() memberi alamat beranda sesuai peran
// dari frontend/src/AuthContext.jsx
import { homePath, useAuth } from "../AuthContext";

// kerangka halaman dan komponen input dari
// frontend/src/components/AuthLayout.jsx
import AuthLayout, { Field, PasswordField } from "../components/AuthLayout";

// ikon user untuk field username, dari frontend/src/assets/icon-user.svg
import iconUser from "../assets/icon-user.svg";

// ikon alert untuk pesan error, dari frontend/src/assets/icon-alert.svg
import iconAlert from "../assets/icon-alert.svg";


// halaman Masuk: form username dan password, untuk siswa dan guru
export default function Login(){
    // fungsi login dan data user dari frontend/src/AuthContext.jsx
    const { login, user, loading } = useAuth();

    // isi input username
    const [username, setUsername] = useState("");
    // isi input password
    const [password, setPassword] = useState("");
    
    // pesan error dibawah field
    const [error, setError] = useState("");
    // true = tombol nonaktif dan bertuliskan "Memproses..."
    const [busy, setBusy] = useState(false);

    // dipanggil saat form dikirim (tombol Masuk ditekan atau Enter)
    async function handleSubmit(e) {
        // cegah browser me-reload halaman, perilaku bawaan form
        e.preventDefault();
        // hapus pesan error dari percobaan sebelumnya
        setError("");
        // tandai sedang memproses
        setBusy(true);
        
        // kirim ke POST /api/auth/login (backend/routes/auth.js)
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
        // kerangka halaman dengan judul "Masuk"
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