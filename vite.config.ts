import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Served from https://xassoma.github.io/ironFIT-gym-APP/ on GitHub Pages
export default defineConfig({
  base: './',
  plugins: [react()],
})
