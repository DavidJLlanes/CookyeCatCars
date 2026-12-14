import { VIEWS } from '../core/Viewport.js';
import { device } from '../core/device.js';
import { photo } from '../io/export.js';
import { toast } from './Toast.js';

// Barra de herramientas flotante (arriba, centrada). Para añadir un botón:
// una entrada en `buttons`.

export class Toolbar {
  constructor(app, { onHelp, onTogglePanel }) {
    const el = document.createElement('div');
    el.className = 'toolbar';
    document.body.appendChild(el);

    const viewKeys = Object.keys(VIEWS);
    let viewIndex = 0;
    const togglePoints = () => {
      app.design.verPuntos = !app.design.verPuntos;
      app.handles.setVisible(app.design.verPuntos);
      app.panel.refresh();
      sync();
    };
    const randomCar = () => {
      app.randomize();
      toast(`🎲 ${app.design.nombre}`);
    };
    const buttons = [
      device.compact && { id: 'panel', icon: '☰', label: 'Panel', action: onTogglePanel },
      { id: 'undo', icon: '↶', label: 'Deshacer (Ctrl+Z)', action: () => app.history.undo() },
      { id: 'redo', icon: '↷', label: 'Rehacer (Ctrl+Y)', action: () => app.history.redo() },
      { id: 'historial', icon: '🕘', label: 'Historial con miniaturas (H)', action: () => { app.historyStrip.toggle(); sync(); } },
      { id: 'points', icon: '◉', label: 'Puntos (P)', action: togglePoints },
      // En móvil se gira con el dedo y las vistas están en el panel: un botón menos.
      !device.compact && { id: 'view', icon: '🎥', label: 'Cambiar vista (1-6)', action: () => {
        viewIndex = (viewIndex + 1) % viewKeys.length;
        app.viewport.setView(viewKeys[viewIndex]);
      } },
      { id: 'compare', icon: '◐', label: 'Comparar con la de serie (mantén pulsado o tecla B)', hold: (on) => app.compare(on) },
      { id: 'random', icon: '🎲', label: 'Diseño al azar para esta base (R)', action: () => randomCar() },
      { id: 'drive', icon: '🏁', label: 'Conducir (C)', action: () => app.startDrive() },
      { id: 'shot', icon: '📷', label: 'Foto (opciones en Fotos)', action: () => photo(app) },
      { id: 'gallery', icon: '🌍', label: 'Galería online', action: () => app.openGallery() },
      { id: 'help', icon: '?', label: 'Ayuda y atajos', action: onHelp },
    ].filter(Boolean);

    this.buttons = {};
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.icon;
      btn.title = b.label;
      btn.setAttribute('aria-label', b.label);
      if (b.hold) {
        // Botón de mantener: activo mientras se pulsa.
        btn.addEventListener('pointerdown', (e) => { e.preventDefault(); btn.setPointerCapture?.(e.pointerId); b.hold(true); });
        for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, () => b.hold(false));
        btn.addEventListener('contextmenu', (e) => e.preventDefault());
      } else btn.onclick = b.action;
      el.appendChild(btn);
      this.buttons[b.id] = btn;
    }

    window.addEventListener('keydown', (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea, select')) return;
      if (app.drive?.active || app.gallery?.isOpen || app.garage?.active) return;
      const n = Number(e.key);
      if (n >= 1 && n <= viewKeys.length) app.viewport.setView(viewKeys[n - 1]);
      const k = e.key.toLowerCase();
      if (k === 'p') togglePoints();
      if (k === 'r') randomCar();
      if (k === 'h') { app.historyStrip.toggle(); sync(); }
      if (k === 'c') app.startDrive();
      if (k === 'g') app.openGarage();
      if (k === 'b' && !e.repeat) app.compare(true);
    });
    window.addEventListener('keyup', (e) => { if (e.key.toLowerCase() === 'b') app.compare(false); });

    const sync = () => {
      const h = app.history?.state() ?? { canUndo: false, canRedo: false };
      this.buttons.undo.disabled = !h.canUndo;
      this.buttons.redo.disabled = !h.canRedo;
      this.buttons.points.classList.toggle('on', app.design.verPuntos);
      this.buttons.historial.classList.toggle('on', !!app.historyStrip?.open);
    };
    app.events.on('history:changed', sync);
    app.events.on('design:changed', sync);
    sync();
  }
}
