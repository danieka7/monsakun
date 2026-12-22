// KERANGKA UNTUK DIPAKAI BERSAMA OLEH HALAMAN LOGIN DAN DAFTAR

// useState untuk menyimpan status tampil / sembunyi password
import { useState } from "react";

// gaya halaman login dan daftar, dari frontend/src/components/AuthLayout.css
import "./AuthLayout.css";

// gambar potongan puzzle
import puzzle from "../assets/puzzle-pattern.svg";

// logo monsakun
import logo from "../assets/monsakun-logo.svg";

// ikon gembok
import iconLock from "../assets/icon-lock.svg";

// ikon mata untuk lihat password
import iconEyeOpen from "../assets/icon-eye-open.svg";
import iconEyeClosed from "../assets/icon-eye-closed.svg";

// title = judul halaman, children = isi form dari Login.jsx / Register.jsx (frontend/src/pages)
export default function AuthLayout({ title, children }) {
    return (
        // latar layar 
        <main className="auth-page">
            <div className="auth-card">
                {/* kolom kiri: panel kuning, disembunyikan di layar kecil */}
                <section className="auth-panel">
                    {/* judul dan kalimat ajakan */}
                    <h2>Are you<br />ready?</h2>
                    <p>Yuk susun kartu kalimat dan pecahkan soal cerita hari ini!</p>
                    {/* alt kosong karena gambar hanya hiasan */}
                    <img src={puzzle} alt="" className="auth-puzzle" />
                    
                </section>
                
                {/* kolom kanan: logo, judul, dan form */}
                <section className="auth-form-side">
                    {/* logo monsakun */}
                    <img src={logo} alt="Monsakun" className="auth-logo" />
                    {/* slogan di bawah logo */}
                    <p className="auth-tagline">Susun kartu, pecahkan soal!</p>

                    {/* judul halaman, dikirim dari Login.jsx atau Register.jsx */}
                    <h1>{title}</h1>
                    {/* form dan link di bawahnya, dari Login.jsx atau Register.jsx */}
                    {children}
                </section>
            </div>
        </main>
    );
}

// kotak input / field dengan ikon di sebelah kiri. ...props diteruskan ke <input>
export function Field({icon, ...props}){
    return (
        // pembungkus abu abu / kotak input
        <div className="field">
            {/* ikon di sebelah kiri */}
            <img src={icon} alt="" />
            {/* placeholder tampil selama input kosong, dan jadi nama input untuk pembaca layar */}
            <input aria-label={props.placeholder} {...props} />
        </div>
    );
}

// kotak input password dengan tombol mata untuk menampilkan atau menyembunyikan isinya
// props (value, onChange, required, minLength, dll) diteruskan ke <input>
// tanpa kurung kurawal: props = semua prop yang dikirim dari Login.jsx / Register.jsx
export function PasswordField(props){
    // true = isi password terlihat
    const [show, setShow] = useState(false);

    return (
        // pembungkus kotak input 
        <div className="field">
            {/* ikon gembok di sebelah kiri */}
            <img src={iconLock} alt="" />
            {/* type "text" menampilkan huruf, "password" menampilkan titik */}
            <input 
                type={show ? "text" : "password"}
                placeholder="Password"
                aria-label="Password"
                {...props}
            />
            

            {/* tombol mata. type="button" supaya form tidak ikut terkirim saat diklik */}
            <button
                type="button"
                className="field-eye"
                onClick={() => setShow(!show)}
                aria-label={show ? "Sembunyikan password" : "Tampilkan password"}
            >{/* ikon mata */}
                <img src={show ? iconEyeClosed : iconEyeOpen} alt="" />
            </button>
        </div>
    );
}