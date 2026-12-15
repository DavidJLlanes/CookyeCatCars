import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// Versión de esta compilación (fecha y commit). La app la compara con
// version.json para avisar de que hay una nueva (src/core/updates.js).
const VERSION = (() => {
  let commit = '';
  try { commit = execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim(); } catch { /* sin git */ }
  return `${new Date().toISOString().slice(0, 16).replace('T', ' ')}${commit ? ` ${commit}` : ''}`;
})();

/** Escribe dist/version.json con la versión de la compilación. */
const versionFile = () => ({
  name: 'version-json',
  apply: 'build',
  generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ version: VERSION }) }); },
});

// base relativa: la app funciona servida desde cualquier subcarpeta
// (por ejemplo https://tu-dominio/cars/).
// En desarrollo, /api va al servidor de la galería (npm run galeria).
const proxy = { '/api': `http://127.0.0.1:${process.env.GALERIA_PUERTO ?? 8787}` };

/**
 * Dirección pública de la app para la vista previa al compartir (og:image
 * necesita la dirección completa). Se da al compilar: APP_URL=https://… npm run build.
 * Sin ella, las rutas quedan relativas.
 */
const appUrl = () => ({
  name: 'app-url',
  transformIndexHtml: (html) => {
    const url = (process.env.APP_URL ?? '').replace(/\/*$/, '/');
    return html.replaceAll('%APP_URL%', url === '/' ? './' : url);
  },
});

export default defineConfig({
  base: './',
  define: { __APP_VERSION__: JSON.stringify(VERSION) },
  plugins: [versionFile(), appUrl()],
  build: {
    chunkSizeWarningLimit: 1500,
    rolldownOptions: {
      output: {
        // three.js va en su propio archivo: cambia poco, así que el navegador
        // lo guarda en caché entre despliegues y solo baja el código de la app.
        codeSplitting: { groups: [{ name: 'three', test: /node_modules[\\/]three[\\/]build/ }] },
      },
    },
  },
  server: { proxy },
  preview: { proxy },
});
