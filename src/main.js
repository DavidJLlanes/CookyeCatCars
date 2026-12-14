import { Box3 } from 'three';
import { App } from './App.js';
import { BASES } from './bases/index.js';
import { readImage, stickerAt } from './car/stickers.js';
import { misDisenos } from './io/myDesigns.js';
import { serialize } from './io/design.js';
import './styles/main.css';

// Editor modular low-poly (página principal).
const app = new App({
  viewportEl: document.getElementById('app'),
  infoEl: document.getElementById('info'),
});

// Acceso desde la consola del navegador, útil para depurar; las pruebas
// (tests/run.mjs) usan también estos módulos.
window.cookyecat = app;
app.modules = { Box3, BASES, stickers: { readImage, stickerAt }, misDisenos, serialize };

// App instalable y sin conexión (public/sw.js). Solo en la versión publicada:
// en desarrollo la caché estorbaría.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
