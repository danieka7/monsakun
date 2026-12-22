// Alamat dasar API, dibaca dari frontend/.env (VITE_API_URL)
const BASE_URL = import.meta.env.VITE_API_URL;

// memanggil API backend dan mengembalikan isi JSON nya
export async function api(path, { method = "GET", body } = {}){
    // ambil token yang disimpan saat login oleh frontend/src/AuthContext.jsx
    const token = localStorage.getItem("token");

    // kirim request ke backend, contoh path "/levels" menjadi http://localhost:3000/api/levels
    const res = await fetch(BASE_URL + path, {
        method,
        headers: {
            // beritahu backend kalau body berformat JSON
            "Content-Type": "application/json",
            // tambah header authorization hanya kalau token ada
            ...(token && { Authorization: `Bearer ${token}` }),
        },
        // objek js diubah ke teks JSON. Request GET tidak punya body
        body: body ? JSON.stringify(body) : undefined,
    });
    
    // baca balasan sebagai JSON. Kalau balasannya kosong atau bukan JSON,
    // pakai objek kosong supaya aplikasi tidak crash
    const data = await res.json().catch(() => ({}));

    // res.ok bernilai false utuk status 400 ke atas
    // backend selalu mengirim error dalam bentuk { message },
    // lihat backend/routes/auth.js dan backend/middleware/auth.js
    if(!res.ok){
        const error = new Error(data.message || "Terjadi kesalahan");
        // rincian per aturan dari backend, bentuknya [{ field, message }] (backend/routes/teacher.js)
        error.errors = data.errors;
        throw error;
    }
    
    // dipakai oleh halaman yang memanggil api(), lewat .then() atau await
    return data;
}