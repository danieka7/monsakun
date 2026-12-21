import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/Login";

import Register from "./pages/Register";

import Home from "./pages/Home";

import Level from "./pages/Level";

import Problem from "./pages/Problem";

import Ranking from "./pages/Ranking";

// daftar rute halaman
export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/home" element={<Home />} />
        <Route path="/levels/:levelId" element={<Level />} />
        <Route path="/problems/:problemId" element={<Problem />} />
        <Route path="/ranking/" element={<Ranking />} />
        <Route path="*" element={<Navigate to="/login" />} />
        {/* <Route path="/*" element={<Register />}/> */}
      </Routes>
    </BrowserRouter>
  );
}