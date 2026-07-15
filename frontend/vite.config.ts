import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Dev server prosleđuje sve /api pozive backendu (izbegava CORS u razvoju).
      '/api': 'http://localhost:3001',
    },
  },
})
