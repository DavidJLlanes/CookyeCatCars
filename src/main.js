import { App } from './App.js';
import './styles/main.css';

// Editor modular low-poly (página principal).
const app = new App({
  viewportEl: document.getElementById('app'),
  infoEl: document.getElementById('info'),
});

// Acceso desde la consola del navegador, útil para depurar.
window.cookyecat = app;

// App instalable y sin conexión (public/sw.js). Solo en la versión publicada:
// en desarrollo la caché estorbaría.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}
