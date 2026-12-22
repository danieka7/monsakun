// Aturan pemeriksa kode, dijalankan dengan npm run lint (perintahnya di frontend/package.json)
import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // folder hasil build tidak ikut diperiksa
  globalIgnores(['dist']),
  {
    // file yang diperiksa
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended, // aturan dasar JavaScript
      reactHooks.configs.flat.recommended, // aturan pemakaian hook React
      reactRefresh.configs.vite, // aturan supaya hot reload Vite berjalan
    ],
    languageOptions: {
      // kenali variabel bawaan browser seperti window dan localStorage
      globals: globals.browser,
      parserOptions: { ecmaFeatures: { jsx: true } }, // izinkan penulisan JSX
    },
  },
])
