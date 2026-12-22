// HALAMAN DAFTAR (/register)
// data dikirim ke POST /api/auth/register di backend/routes/auth.js

// useState untuk menyimpan isi form, pesan error, dan status loading
import { useState } from "react";

// Link = pindah halaman tanpa reload, Navigate = pindahkan halaman otomatis
import { Link, Navigate } from "react-router-dom"; 
// fungsi register dan alamat beranda tiap peran, dari frontend/src/AuthContext.jsx
import { homePath, useAuth } from "../AuthContext"; 

// kerangka halaman dan komponen input, dari frontend/src/components/AuthLayout.jsx
import AuthLayout, { Field, PasswordField } from "../components/AuthLayout";

// ikon kartu identitas untuk field nama, dari frontend/src/assets/icon-idcard.svg
import idIcon from "../assets/icon-idcard.svg";
// ikon orang untuk field username, dari frontend/src/assets/icon-user.svg
import userIcon from "../assets/icon-user.svg";
// ikon topi wisuda untuk field kelas, dari frontend/src/assets/icon-kelas.svg
import kelasIcon from "../assets/icon-kelas.svg";
// ikon tanda seru untuk pesan error, dari frontend/src/assets/icon-alert.svg
import alertIcon from "../assets/icon-alert.svg";

// halaman Daftar: form nama, username, kelas, password
export default function Register() {
  // fungsi register dan data user dari frontend/src/AuthContext.jsx
  const { register, user, loading } = useAuth();


  // semua isi form dalam satu objek
  // nama key sengaja disamakan dengan yang dibaca POST /api/auth/register di backend/routes/auth.js
  const [form, setForm] = useState({
    name: "",
    username: "",
    className: "",
    password: "",
    grade: 4, // aplikasi hanya untuk kelas 4, jadi tidak ada inputnya
  });
  // pesan error di bawah field; string kosong = tidak tampil
  // untuk cek tampilan error, isi sementara: useState("Username sudah dipakai")
  const [error, setError] = useState("");
  // true = tombol nonaktif dan bertuliskan "Memproses..."
  const [busy, setBusy] = useState(false);

  // membuat fungsi onChange untuk satu field
  // contoh: update("name") mengganti form.name dengan isi input, field lain tetap
  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  // dipanggil saat form dikirim (tombol Daftar ditekan atau Enter)
  async function handleSubmit(e) {
    // cegah browser me-reload halaman
    e.preventDefault();
    // hapus pesan error dari percobaan sebelumnya
    setError("");
    // tandai sedang memproses
    setBusy(true);

    // kirim ke POST /api/auth/register (backend/routes/auth.js)
    try {
      await register(form);
    } catch (err) {
      setError(err.message); // contoh "Username sudah dipakai"
    } finally {
      // selesai memproses
      setBusy(false);
    }
  }

  // token masih dicek ke GET /api/auth/me
  if(loading){
    return <p>Memuat...</p>;
  }
  // sudah login (token masih valid, atau baru berhasil daftar), langsung ke beranda sesuai role
  if(user) {
    return <Navigate to={homePath(user.role)} replace/>;
  }

  return (
    // kerangka halaman dengan judul "Daftar"
    <AuthLayout title="Daftar">
      {/* onSubmit menjalankan handleSubmit saat form dikirim */}
      <form className="auth-form" onSubmit={handleSubmit}>
        {/* input nama tampilan, wajib diisi */}
        <Field
          icon={idIcon}
          placeholder="Nama"
          value={form.name}
          onChange={update("name")}
          required
        />
        {/* input username, wajib diisi */}
        <Field
          icon={userIcon}
          placeholder="Username"
          value={form.username}
          onChange={update("username")}
          autoComplete="username"
          required
        />
        {/* input nama kelas. browser tidak mewajibkan, tapi backend/routes/auth.js menolak kalau kosong */}
        <Field
          icon={kelasIcon}
          placeholder="Kelas (contoh: 4A)"
          value={form.className}
          onChange={update("className")}
        />
        {/* minLength={6}: browser menolak password kurang dari 6 karakter */}
        {/* autoComplete="new-password" membuat browser menawarkan password baru */}
        <PasswordField
          value={form.password}
          onChange={update("password")}
          autoComplete="new-password"
          minLength={6}
          required
        />
        {/* pesan error hanya tampil kalau ada isinya */}
        {error && (
          <p className="auth-error" role="alert">
            <img src={alertIcon} alt="" /> {error}
          </p>
        )}
        {/* tombol kirim; nonaktif selama busy */}
        <button className="auth-submit" disabled={busy}>
          {/* teks tombol berubah saat memproses */}
          {busy ? "Memproses..." : "Daftar"}
        </button>
      </form>
      {/* link ke halaman masuk untuk yang sudah punya akun */}
      <p className="auth-switch">
        Sudah punya akun? <Link to="/login">Masuk</Link>
      </p>
    </AuthLayout>
  );
}
