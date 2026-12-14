import { App } from './App.js';
import '../styles/main.css';

// Editor modular low-poly (página principal).
const app = new App({
  viewportEl: document.getElementById('app'),
  infoEl: document.getElementById('info'),
});

// Acceso desde la consola del navegador, útil para depurar.
window.cookyecat = app;
