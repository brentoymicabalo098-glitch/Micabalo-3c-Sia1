import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// This folder is named automatically from the project that contains frontend/.
// The PHP API and saved uploads are served by XAMPP from the project root.
const repoFolder = path.basename(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'))

export default defineConfig({
  plugins: [react()],
  base: '/',
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (urlPath) => `/${repoFolder}${urlPath}`,
      },
      '/uploads': {
        target: 'http://localhost',
        changeOrigin: true,
        rewrite: (urlPath) => `/${repoFolder}${urlPath}`,
      },
    },
  },
})
