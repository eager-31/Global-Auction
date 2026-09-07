import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev the browser talks to Vite (5173) and Vite forwards API traffic to
// the local backend. In production VITE_API_BASE_URL points straight at the
// deployed API and this proxy is unused.
const backend = process.env.VITE_DEV_BACKEND || 'http://localhost:5000';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: backend, changeOrigin: true },
      '/uploads': { target: backend, changeOrigin: true },
      '/socket.io': { target: backend, changeOrigin: true, ws: true },
    },
  },
});
