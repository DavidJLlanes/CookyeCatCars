import { defineConfig } from 'vite';

// base relativa: la app funciona servida desde cualquier subcarpeta
// (por ejemplo https://tu-dominio/cars/).
export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1500,
  },
});
