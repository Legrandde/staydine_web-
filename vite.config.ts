import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // A production bundle must call the API over HTTPS: without this check a missing
  // VITE_API_URL silently ships http://localhost:8000/api (S11).
  if (command === 'build' && mode === 'production') {
    const apiUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_API_URL ?? ''
    if (!apiUrl.startsWith('https://')) {
      throw new Error(`VITE_API_URL doit être une URL https:// pour un build de production (actuelle : "${apiUrl || 'absente'}").`)
    }
  }

  return {
    devtools: {
      // Remove this `apply` property to enable devtools for build as well
      apply: 'serve',
    },
    plugins: [react(), tailwindcss()],
  }
})
