import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    allowedHosts: ['curdle-obtuse-disparity.ngrok-free.dev'],
    proxy: {
      '/api': { target: 'http://localhost:8080', changeOrigin: true, rewrite: path => path.replace(/^\/api/, '') },
      '/uploads': { target: 'http://localhost:8080', changeOrigin: true },
    },
  },
  plugins: [react()],
})
