import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      // Forward API calls to Spring Boot so the browser sees one origin (no CORS)
      '/api': { target: 'http://localhost:8080', changeOrigin: true }
    }
  }
});
