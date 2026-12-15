import { Box3 } from 'three';
import { App } from './App.js';
import { BASES } from './bases/index.js';
import { SLOTS } from './parts/index.js';
import { readImage, stickerAt } from './car/stickers.js';
import { misDisenos } from './io/myDesigns.js';
import { serialize } from './io/design.js';
import { startErrorReports } from './core/errors.js';
import { startUpdateCheck } from './core/updates.js';
import { startUsageStats } from './io/usage.js';
import { blockPageZoom } from './core/noZoom.js';
import './styles/main.css';

startErrorReports(); // lo primero: así también avisa si falla al arrancar
blockPageZoom(); // sin zoom de la página entera en el móvil (core/noZoom.js)

// Editor modular low-poly (página principal).
const app = new App({
  viewportEl: document.getElementById('app'),
  infoEl: document.getElementById('info'),
});

// Acceso desde la consola del navegador, útil para depurar; las pruebas
// (tests/run.mjs) usan también estos módulos.
window.cookyecat = app;
startUpdateCheck();
startUsageStats(app);
app.modules = { loadAR: () => import('./ar/AR.js'), Box3, BASES, SLOTS, stickers: { readImage, stickerAt }, misDisenos, serialize };

// App instalable y sin conexión (public/sw.js). Solo en la versión publicada:
// en desarrollo la caché estorbaría.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
