import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";

import Register from "./pages/Register";

import Home from "./pages/Home";

import Level from "./pages/Level";

import Problem from "./pages/Problem";

import Ranking from "./pages/Ranking";

import TeacherDashboard from "./pages/TeacherDashboard";

import TeacherLevels from "./pages/TeacherLevels";

import TeacherProblems from "./pages/TeacherProblems";

import TeacherProblemForm from "./pages/TeacherProblemForm";

import TeacherStudents from "./pages/TeacherStudents";

import TeacherStudentDetail from "./pages/TeacherStudentDetail";

// penjaga rute per peran, dari frontend/src/components/RoleRoute.jsx
import RoleRoute from "./components/RoleRoute";

// daftar rute halaman
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        {/* rute siswa */}
        <Route element={<RoleRoute role="student" />}>
          <Route path="/home" element={<Home />} />
          <Route path="/levels/:levelId" element={<Level />} />
          <Route path="/problems/:problemId" element={<Problem />} />
        </Route>

        {/* rute guru */}
        <Route element={<RoleRoute role="teacher" />}>
          <Route path="/teacher" element={<TeacherDashboard />} />
          <Route path="/teacher/levels" element={<TeacherLevels />} />
          <Route path="/teacher/levels/:levelId/problems" element={<TeacherProblems />} />
          <Route path="/teacher/levels/:levelId/problems/new" element={<TeacherProblemForm />} />
          <Route path="/teacher/problems/:problemId/edit" element={<TeacherProblemForm />} />
          <Route path="/teacher/students" element={<TeacherStudents />} />
          <Route path="/teacher/students/:userId" element={<TeacherStudentDetail />} />
        </Route>

        {/* rute untuk siswa dan guru */}
        <Route element={<RoleRoute />}>
          <Route path="/ranking" element={<Ranking />} />
        </Route>

        <Route path="*" element={<Navigate to="/login" />} />
      </Routes>
    </BrowserRouter>
  );
}