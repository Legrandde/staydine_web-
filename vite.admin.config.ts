import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

/*
 * Admin back office: a separate application (entry admin/index.html → src/admin/main.tsx),
 * built to dist-admin/ and deployed on its own subdomain (e.g. admin.staydine.sn).
 * `npm run dev:admin` (port 5174) · `npm run build:admin`.
 */
const projectRoot = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig(({ command, mode }) => {
  // Same rule as the public site: a production bundle must call the API over HTTPS (S11).
  if (command === 'build' && mode === 'production') {
    const apiUrl = loadEnv(mode, projectRoot, 'VITE_').VITE_API_URL ?? ''
    if (!apiUrl.startsWith('https://')) {
      throw new Error(`VITE_API_URL doit être une URL https:// pour un build de production (actuelle : "${apiUrl || 'absente'}").`)
    }
  }

  return {
    root: fileURLToPath(new URL('./admin', import.meta.url)),
    // .env files and public/ assets (logo, favicon) are shared with the public site.
    envDir: projectRoot,
    publicDir: fileURLToPath(new URL('./public', import.meta.url)),
    // The entry lives outside the root: `/src/...` (admin/index.html) points at the shared sources.
    resolve: { alias: [{ find: /^\/src\//, replacement: fileURLToPath(new URL('./src/', import.meta.url)) }] },
    // Own pre-bundle cache, so the public site's dev server cache is left alone.
    cacheDir: fileURLToPath(new URL('./node_modules/.vite-admin', import.meta.url)),
    plugins: [react(), tailwindcss()],
    server: { port: 5174, strictPort: true },
    preview: { port: 4174 },
    build: {
      outDir: fileURLToPath(new URL('./dist-admin', import.meta.url)),
      emptyOutDir: true,
    },
  }
})
