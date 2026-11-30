import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// GitHub Pages serves a project site from /<repo>/, so the asset base must
// match. Override with BASE_PATH=/ when deploying to a custom domain or Vercel.
const base = process.env.BASE_PATH ?? '/ai-exam-mentor/'

export default defineConfig({
  base,
  plugins: [react()],
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
  },
})
