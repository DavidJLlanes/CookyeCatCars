import { defineConfig } from 'vite';

// base relativa: la app funciona servida desde cualquier subcarpeta
// (por ejemplo https://tu-dominio/cars/).
// En desarrollo, /api va al servidor de la galería (npm run galeria).
const proxy = { '/api': 'http://127.0.0.1:8787' };

export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1500,
  },
  server: { proxy },
  preview: { proxy },
});
