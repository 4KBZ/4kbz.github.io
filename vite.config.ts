import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const ASSET_CDN_ORIGIN = 'https://4kbz-cdn.shijialab.cn/4kbz-web/'

export default defineConfig(({ command }) => ({
  base: './',
  plugins: [react()],
  experimental:
    command === 'build'
      ? {
          renderBuiltUrl(filename, { hostType }) {
            if (filename.startsWith('assets/') && (hostType === 'html' || hostType === 'js' || hostType === 'css')) {
              return ASSET_CDN_ORIGIN + filename
            }
            return { relative: true }
          }
        }
      : undefined,
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          scroll: ['gsap', 'lenis'],
          framer: ['framer-motion']
        }
      }
    }
  }
}))
