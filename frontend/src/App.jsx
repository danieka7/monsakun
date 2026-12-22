// Daftar alamat halaman aplikasi, dipasang oleh frontend/src/main.jsx
// react-router-dom: mengganti halaman sesuai alamat tanpa reload
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

// halaman masuk, dari frontend/src/pages/Login.jsx
import Login from "./pages/Login";

// halaman daftar akun siswa, dari frontend/src/pages/Register.jsx
import Register from "./pages/Register";

// beranda siswa berisi daftar level, dari frontend/src/pages/Home.jsx
import Home from "./pages/Home";

// daftar soal satu level, dari frontend/src/pages/Level.jsx
import Level from "./pages/Level";

// halaman mengerjakan soal, dari frontend/src/pages/Problem.jsx
import Problem from "./pages/Problem";

// halaman peringkat, dari frontend/src/pages/Ranking.jsx
import Ranking from "./pages/Ranking";

// dashboard guru, dari frontend/src/pages/TeacherDashboard.jsx
import TeacherDashboard from "./pages/TeacherDashboard";

// kelola level, dari frontend/src/pages/TeacherLevels.jsx
import TeacherLevels from "./pages/TeacherLevels";

// kelola soal satu level, dari frontend/src/pages/TeacherProblems.jsx
import TeacherProblems from "./pages/TeacherProblems";

// form buat dan ubah soal, dari frontend/src/pages/TeacherProblemForm.jsx
import TeacherProblemForm from "./pages/TeacherProblemForm";

// daftar siswa, dari frontend/src/pages/TeacherStudents.jsx
import TeacherStudents from "./pages/TeacherStudents";

// detail satu siswa, dari frontend/src/pages/TeacherStudentDetail.jsx
import TeacherStudentDetail from "./pages/TeacherStudentDetail";

// penjaga rute per peran, dari frontend/src/components/RoleRoute.jsx
import RoleRoute from "./components/RoleRoute";

// membungkus halaman dan mengatur judul tab browser, dipakai oleh rute di App()
function Page({ title, children }) {
  return (
    <>
      <title>{`${title} | Monsakun`}</title>
      {children}
    </>
  );
}



// daftar rute halaman
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* rute terbuka, bisa dibuka tanpa login */}
        <Route path="/login" element={<Page title="Masuk"> <Login /> </Page>} />
        <Route path="/register" element={<Page title="Daftar"><Register /></Page>} />

        {/* rute siswa, dijaga RoleRoute. bagian :levelId dan :problemId dibaca halaman lewat useParams() */}
        <Route element={<RoleRoute role="student" />}>
          <Route path="/home" element={<Page title="Beranda"><Home /></Page>} />
          <Route path="/levels/:levelId" element={<Page title="Daftar Soal"><Level /></Page>} />
          <Route path="/problems/:problemId" element={<Page title="Kerjakan Soal"><Problem /></Page>} />
        </Route>

        {/* rute guru, dijaga RoleRoute */}
        <Route element={<RoleRoute role="teacher" />}>
          <Route path="/teacher" element={<Page title="Dashboard Guru"><TeacherDashboard /></Page>} />
          <Route path="/teacher/levels" element={<Page title="Kelola Level"><TeacherLevels /></Page>} />
          <Route path="/teacher/levels/:levelId/problems" element={<Page title="Kelola Soal"><TeacherProblems /></Page>} />
          {/* form yang sama dipakai untuk buat soal (new) dan ubah soal (edit) */}
          <Route path="/teacher/levels/:levelId/problems/new" element={<Page title="Buat Soal"><TeacherProblemForm /></Page>} />
          <Route path="/teacher/problems/:problemId/edit" element={<Page title="Ubah Soal"><TeacherProblemForm /></Page>} />
          <Route path="/teacher/students" element={<Page title="Daftar Siswa"><TeacherStudents /></Page>} />
          <Route path="/teacher/students/:userId" element={<Page title="Detail Siswa"><TeacherStudentDetail /></Page>} />
        </Route>

        {/* rute untuk siswa dan guru, cukup sudah login */}
        <Route element={<RoleRoute />}>
          <Route path="/ranking" element={<Page title="Peringkat"><Ranking /></Page>} />
        </Route>

        {/* alamat lain dilempar ke halaman masuk */}
        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}