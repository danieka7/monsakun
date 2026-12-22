// Titik masuk aplikasi React, dipanggil dari frontend/index.html
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
// gaya dasar dan variabel warna untuk semua halaman, dari frontend/src/index.css
import './index.css'
// komponen utama berisi rute halaman, dari frontend/src/App.jsx
import App from './App.jsx'
// penyimpanan data login, dari frontend/src/AuthContext.jsx
import { AuthProvider } from './AuthContext.jsx'

// pasang aplikasi react ke <div id="root"> di frontend/index.html
createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Dibungkus AuthProvider supaya semua halaman di App bisa memakai useAuth() */}
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
)