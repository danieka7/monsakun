import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// komponen utama berisi rute halaman, dari frontend/src/App.jsx
import App from './App.jsx'
// penyimpanan data login, dari forntend/src/AuthContext.jsx
// import { AuthProvider } from './AuthContext.jsx'

// pasang aplikasi react ke <div id="root"> di frontend/index.html
createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* Dibungkus AuthProvider supaya semua halaman di App bisa memakai useAuth() */}
    {/* <AuthProvider> */}
      <App />
    {/* </AuthProvider> */}
  </StrictMode>,
)