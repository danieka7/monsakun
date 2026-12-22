// Form soal guru: buat soal (/teacher/levels/:levelId/problems/new)
// dan ubah soal (/teacher/problems/:problemId/edit), satu komponen untuk keduanya
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";

// .page-header, .page-title, .pill, .manage-actions, .form-error dari TeacherLevels.css;
// .badge dari TeacherDashboard.css; .breadcrumb dari TeacherProblems.css
import "./TeacherLevels.css";
import "./TeacherDashboard.css";
import "./TeacherProblems.css";
import "./TeacherProblemForm.css";

// pemanggil backend, dari frontend/src/api.js
import { api } from "../api";
// data guru yang login, dari frontend/src/AuthContext.jsx
import { useAuth } from "../AuthContext";
// batas jumlah soal per level, dari frontend/src/constants.js
import { MAX_PROBLEMS } from "../constants";

// sidebar + panel putih, dari frontend/src/components/StudentLayout.jsx
import StudentLayout from "../components/StudentLayout";

// pilihan jenis kartu; nilainya sama dengan enum type di backend/models/Problem.js
const cardTypes = [
    ["existence", "Keberadaan"],
    ["relation", "Hubungan"],
    ["question", "Pertanyaan"],
];

// teks instruksi bawaan, dipakai kalau guru mengosongkan field instruksi
function defaultInstruction(expression) {
    return `Buatlah soal cerita yang dapat diselesaikan dengan ${expression}`;
}

// nomor soal terkecil yang belum dipakai di level ini, untuk isian awal soal baru
function nextFreeOrder(problems) {
    const used = new Set(problems.map((p) => p.order));
    for (let n = 1; n <= MAX_PROBLEMS; n++) {
        if (!used.has(n)) {
            return n;
        }
    }
    return "";
}

// key kartu baru = angka terbesar yang sudah ada + 1, supaya tidak bentrok walau ada kartu yang dihapus
function nextCardKey(cards) {
    const numbers = cards.map((c) => Number(c.key.replace(/\D/g, "")) || 0);
    return `c${Math.max(0, ...numbers) + 1}`;
}

// halaman form buat dan ubah soal
export default function TeacherProblemForm() {
    // levelId ada saat buat soal, problemId ada saat ubah soal (route di frontend/src/App.jsx)
    const { levelId: levelParam, problemId } = useParams();
    // user pasti guru, sudah dijaga RoleRoute di frontend/src/App.jsx
    const { user } = useAuth();
    // untuk kembali ke daftar soal setelah tersimpan
    const navigate = useNavigate();
    // isi form; null selama data awal belum datang
    const [form, setForm] = useState(null);
    // data level untuk judul di breadcrumb
    const [level, setLevel] = useState(null);
    // pesan gagal memuat data awal
    const [loadError, setLoadError] = useState("");
    // daftar pesan error saat simpan
    const [errors, setErrors] = useState([]);
    // true = tombol nonaktif dan bertuliskan "Memproses..."
    const [busy, setBusy] = useState(false);

    // isi awal form: soal lama (ubah) atau form kosong dengan nomor berikutnya (buat)
    // sekaligus ambil daftar level untuk judul di breadcrumb
    useEffect(() => {
        // ada problemId = ubah soal: ambil soal lama. tidak ada = buat soal: ambil daftar soal untuk mencari nomor kosong
        // keduanya dari backend/routes/teacher.js
        const request = problemId
            ? Promise.all([api(`/teacher/problems/${problemId}`), api("/teacher/levels")]).then(([problem, levels]) => ({
                  form: {
                      ...problem,
                      // instruksi yang sama dengan teks bawaan dikosongkan, supaya ikut berubah kalau operasinya diubah
                      instruction: problem.instruction === defaultInstruction(problem.expression) ? "" : problem.instruction,
                  },
                  levels,
              }))
            : Promise.all([api(`/teacher/levels/${levelParam}/problems`), api("/teacher/levels")]).then(([problems, levels]) => ({
                  form: {
                      levelId: levelParam,
                      order: nextFreeOrder(problems),
                      expression: "",
                      instruction: "",
                      cards: [{ key: "c1", text: "", type: "existence" }],
                      answers: [[]],
                  },
                  levels,
              }));

        // setelah data datang, isi form dan cari level pemilik soal
        request
            .then(({ form, levels }) => {
                setForm(form);
                setLevel(levels.find((l) => l.id === form.levelId));
            })
            .catch((err) => setLoadError(err.message)); // contoh "Soal tidak ditemukan"
    }, [levelParam, problemId]);

    // ganti satu field form, contoh setField("expression", "5 + 3")
    function setField(key, value) {
        setForm((f) => ({ ...f, [key]: value }));
    }

    // ganti teks atau jenis satu kartu
    function updateCard(key, changes) {
        setForm((f) => ({ ...f, cards: f.cards.map((c) => (c.key === key ? { ...c, ...changes } : c)) }));
    }

    // tambah kartu kosong di akhir daftar
    function addCard() {
        setForm((f) => ({ ...f, cards: [...f.cards, { key: nextCardKey(f.cards), text: "", type: "existence" }] }));
    }

    // hapus kartu, sekaligus keluarkan kartu itu dari semua alternatif jawaban
    function removeCard(key) {
        setForm((f) => ({
            ...f,
            cards: f.cards.filter((c) => c.key !== key),
            answers: f.answers.map((a) => a.filter((k) => k !== key)),
        }));
    }

    // tambahkan kartu ke akhir satu alternatif jawaban
    function pushToAnswer(index, key) {
        setForm((f) => ({ ...f, answers: f.answers.map((a, i) => (i === index ? [...a, key] : a)) }));
    }

    // keluarkan kartu di posisi tertentu dari satu alternatif jawaban
    function removeFromAnswer(index, position) {
        setForm((f) => ({
            ...f,
            answers: f.answers.map((a, i) => (i === index ? a.filter((_, p) => p !== position) : a)),
        }));
    }

    // tambah alternatif jawaban kosong
    function addAnswer() {
        setForm((f) => ({ ...f, answers: [...f.answers, []] }));
    }

    // hapus satu alternatif jawaban
    function removeAnswer(index) {
        setForm((f) => ({ ...f, answers: f.answers.filter((_, i) => i !== index) }));
    }

    // simpan soal: POST (buat) atau PUT (ubah), di backend/routes/teacher.js
    async function handleSubmit(e) {
        e.preventDefault();
        // jumlah slot ikut panjang alternatif 1; backend menolak kalau alternatif lain berbeda panjang
        const slotCount = form.answers[0]?.length ?? 0;
        if (slotCount === 0) {
            setErrors(["Alternatif 1 belum berisi kartu"]);
            return;
        }
        // semua alternatif harus sama panjang, aturannya di backend/models/Problem.js
        if (form.answers.some((a) => a.length !== slotCount)) {
            setErrors([`Semua alternatif harus berisi ${slotCount} kartu, sama dengan Alternatif 1`]);
            return;
        }
        setErrors([]);
        setBusy(true);

        // PUT mengganti seluruh soal, jadi keenam field selalu dikirim (docs/api.md)
        const expression = form.expression.trim();
        const body = {
            order: Number(form.order),
            instruction: form.instruction.trim() || defaultInstruction(expression),
            expression,
            slotCount,
            cards: form.cards,
            answers: form.answers,
        };
        try {
            await api(problemId ? `/teacher/problems/${problemId}` : `/teacher/levels/${form.levelId}/problems`, {
                method: problemId ? "PUT" : "POST",
                body,
            });
            // berhasil: kembali ke daftar soal (frontend/src/pages/TeacherProblems.jsx)
            navigate(`/teacher/levels/${form.levelId}/problems`);
        } catch (err) {
            // rincian per aturan kalau ada (dari api.js), selain itu pesan umum, contoh "Nomor sudah dipakai"
            setErrors(err.errors?.map((x) => x.message) ?? [err.message]);
        } finally {
            setBusy(false);
        }
    }

    // gagal memuat, tampilkan pesannya saja
    if (loadError) {
        return <StudentLayout user={user}><p role="alert">{loadError}</p></StudentLayout>;
    }
    // data belum datang
    if (!form) {
        return <StudentLayout user={user}><p>Memuat...</p></StudentLayout>;
    }

    // alamat daftar soal, untuk tombol Batal dan breadcrumb
    const backTo = `/teacher/levels/${form.levelId}/problems`;
    const levelTitle = level ? `Level ${level.number} · ${level.title}` : "Level";
    // label K1, K2, ... mengikuti urutan kartu; key aslinya tetap dipakai untuk data
    const labels = Object.fromEntries(form.cards.map((c, i) => [c.key, `K${i + 1}`]));
    // kartu yang tidak dipakai di alternatif mana pun dianggap pengecoh
    const used = new Set(form.answers.flat());

    return (
        <StudentLayout user={user}>
            <form className="problem-form" onSubmit={handleSubmit}>
                {/* jalur halaman: Kelola level › level › soal */}
                <nav className="breadcrumb" aria-label="Lokasi halaman">
                    <Link to="/teacher/levels">Kelola level</Link> › <Link to={backTo}>{levelTitle}</Link> ›{" "}
                    <span>{problemId ? `Soal ${form.order}` : "Soal baru"}</span>
                </nav>

                {/* judul dan tombol Batal / Simpan */}
                <header className="page-header">
                    <h1 className="page-title">{problemId ? "Ubah soal" : "Buat soal baru"}</h1>
                    <div className="manage-actions">
                        <Link to={backTo} className="pill outline">Batal</Link>
                        <button type="submit" className="pill mint" disabled={busy}>
                            {busy ? "Memproses..." : "Simpan soal"}
                        </button>
                    </div>
                </header>

                {/* daftar pesan error, satu baris untuk tiap aturan yang dilanggar */}
                {errors.length > 0 && (
                    <ul className="form-error" role="alert">
                        {errors.map((message, i) => <li key={i}>{message}</li>)}
                    </ul>
                )}

                <div className="form-columns">
                    {/* kiri: data soal dan kartu kalimat */}
                    <section>
                        {/* nomor soal dan operasi hitung */}
                        <div className="form-fields">
                            <label>
                                Nomor soal
                                <input type="number" min={1} max={MAX_PROBLEMS} value={form.order} onChange={(e) => setField("order", e.target.value)} required />
                            </label>
                            <label>
                                Operasi hitung
                                <input value={form.expression} placeholder="8 - 3" onChange={(e) => setField("expression", e.target.value)} required />
                            </label>
                        </div>
                        {/* instruksi, boleh kosong */}
                        <label className="form-wide">
                            Instruksi (kosongkan untuk teks otomatis)
                            <input
                                value={form.instruction}
                                placeholder={defaultInstruction(form.expression || "...")}
                                onChange={(e) => setField("instruction", e.target.value)}
                            />
                        </label>

                        {/* daftar kartu kalimat */}
                        <h2 className="form-title">Kartu kalimat</h2>
                        <p className="form-hint">Kartu yang tidak dipakai di kunci jawaban otomatis menjadi pengecoh.</p>
                        <ul className="card-list">
                            {form.cards.map((card) => (
                                <li key={card.key} className="card-row">
                                    {/* label kartu: hijau = dipakai di jawaban, oranye = pengecoh */}
                                    <span className={`card-label ${used.has(card.key) ? "mint" : "orange"}`}>{labels[card.key]}</span>
                                    {/* teks kartu */}
                                    <input
                                        aria-label={`Teks kartu ${labels[card.key]}`}
                                        value={card.text}
                                        onChange={(e) => updateCard(card.key, { text: e.target.value })}
                                        required
                                    />
                                    {/* jenis kartu, pilihannya dari cardTypes di atas */}
                                    <select
                                        aria-label={`Jenis kartu ${labels[card.key]}`}
                                        value={card.type}
                                        onChange={(e) => updateCard(card.key, { type: e.target.value })}
                                    >
                                        {cardTypes.map(([value, label]) => (
                                            <option key={value} value={value}>{label}</option>
                                        ))}
                                    </select>
                                    {!used.has(card.key) && <span className="badge draft">Pengecoh</span>}
                                    <button
                                        type="button"
                                        className="icon-button"
                                        aria-label={`Hapus kartu ${labels[card.key]}`}
                                        onClick={() => removeCard(card.key)}
                                    >
                                        ×
                                    </button>
                                </li>
                            ))}
                        </ul>
                        <button type="button" className="dashed-button" onClick={addCard}>+ Tambah kartu</button>
                    </section>

                    {/* kanan: kunci jawaban, bisa lebih dari satu alternatif */}
                    <section>
                        <h2 className="form-title">Kunci jawaban</h2>
                        <p className="form-hint">
                            Siswa dianggap benar jika susunannya sama dengan salah satu alternatif.
                            Klik kartu di bawah untuk menambah, klik kartu di urutan untuk mengeluarkannya.
                        </p>
                        {/* satu kotak untuk tiap alternatif jawaban */}
                        {form.answers.map((answer, i) => (
                            <div key={i} className="answer-box">
                                <div className="answer-head">
                                    <h3>Alternatif {i + 1}</h3>
                                    {/* alternatif terakhir tidak bisa dihapus, minimal harus ada satu */}
                                    {form.answers.length > 1 && (
                                        <button type="button" className="icon-button" aria-label={`Hapus alternatif ${i + 1}`} onClick={() => removeAnswer(i)}>
                                            ×
                                        </button>
                                    )}
                                </div>
                                {/* urutan kartu yang sudah dipilih, klik untuk mengeluarkan */}
                                <ol className="answer-chips">
                                    {answer.length === 0 && <li className="form-hint">Belum ada kartu</li>}
                                    {answer.map((key, p) => (
                                        <li key={p}>
                                            <button
                                                type="button"
                                                className="chip"
                                                aria-label={`Keluarkan ${labels[key]} dari alternatif ${i + 1}`}
                                                onClick={() => removeFromAnswer(i, p)}
                                            >
                                                {labels[key]}
                                            </button>
                                        </li>
                                    ))}
                                </ol>
                                {/* pilihan kartu, klik untuk menambah ke urutan */}
                                <div className="answer-pick">
                                    {/* satu kartu hanya boleh sekali di satu alternatif */}
                                    {form.cards.map((card) => (
                                        <button
                                            key={card.key}
                                            type="button"
                                            className="chip outline"
                                            disabled={answer.includes(card.key)}
                                            onClick={() => pushToAnswer(i, card.key)}
                                        >
                                            + {labels[card.key]}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ))}
                        <button type="button" className="dashed-button" onClick={addAnswer}>+ Tambah alternatif jawaban</button>
                        {/* peringatan hanya saat mengubah soal lama */}
                        {problemId && (
                            <p className="form-hint">Mengubah kunci jawaban tidak menghitung ulang percobaan siswa yang sudah ada.</p>
                        )}
                    </section>
                </div>
            </form>
        </StudentLayout>
    );
}