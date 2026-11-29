import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          motion: ['gsap', 'lenis', 'framer-motion'],
          vendor: ['react', 'react-dom']
        }
      }
    }
  }
})
