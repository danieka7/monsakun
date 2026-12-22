// Pengaturan Vite: server saat npm run dev dan hasil npm run build (perintahnya di frontend/package.json)
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  // supaya Vite bisa membaca file .jsx React
  plugins: [react()],
});
