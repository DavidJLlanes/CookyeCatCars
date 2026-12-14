import { defineConfig } from 'vite';

// base relativa: la app funciona servida desde cualquier subcarpeta
// (por ejemplo https://tu-dominio/cars/).
// En desarrollo, /api va al servidor de la galería (npm run galeria).
const proxy = { '/api': `http://127.0.0.1:${process.env.GALERIA_PUERTO ?? 8787}` };

export default defineConfig({
  base: './',
  build: {
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        // three.js va en su propio archivo: cambia poco, así que el navegador
        // lo guarda en caché entre despliegues y solo baja el código de la app.
        advancedChunks: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]build/ }] },
      },
    },
  },
  server: { proxy },
  preview: { proxy },
});
