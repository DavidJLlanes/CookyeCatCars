import { VIEWS } from '../core/Viewport.js';
import { device } from '../core/device.js';
import { capture } from '../render/capture.js';

// Barra de herramientas flotante (arriba, centrada): las acciones más usadas
// a un toque, también en el móvil. Para añadir un botón: una entrada en `buttons`.

export class Toolbar {
  constructor(app, { onHelp, onTogglePanel }) {
    this.app = app;
    const el = document.createElement('div');
    el.className = 'toolbar';
    document.body.appendChild(el);
    this.el = el;

    const viewKeys = Object.keys(VIEWS);
    let viewIndex = 0;
    const buttons = [
      device.compact && { id: 'panel', icon: '☰', label: 'Panel', action: onTogglePanel },
      { id: 'undo', icon: '↶', label: 'Deshacer (Ctrl+Z)', action: () => app.history.undo() },
      { id: 'redo', icon: '↷', label: 'Rehacer (Ctrl+Y)', action: () => app.history.redo() },
      { id: 'points', icon: '◉', label: 'Puntos de control', toggle: true, action: () => {
        app.design.verPuntos = !app.design.verPuntos;
        app.controlPoints.setVisible(app.design.verPuntos);
        app.panel.refresh();
      } },
      { id: 'brush', icon: '🖌', label: 'Pincel de escultura (B)', toggle: true, action: () => app.brush.setActive(!app.brush.active) },
      { id: 'view', icon: '🎥', label: 'Cambiar vista (1-6)', action: () => {
        viewIndex = (viewIndex + 1) % viewKeys.length;
        app.viewport.setView(viewKeys[viewIndex]);
      } },
      { id: 'shot', icon: '📷', label: 'Captura rápida', action: () => capture(app) },
      { id: 'help', icon: '?', label: 'Ayuda y atajos', action: onHelp },
    ].filter(Boolean);

    this.buttons = {};
    for (const b of buttons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = b.icon;
      btn.title = b.label;
      btn.setAttribute('aria-label', b.label);
      btn.onclick = b.action;
      el.appendChild(btn);
      this.buttons[b.id] = btn;
    }

    const sync = () => {
      const h = app.history?.state() ?? { canUndo: false, canRedo: false };
      this.buttons.undo.disabled = !h.canUndo;
      this.buttons.redo.disabled = !h.canRedo;
      this.buttons.brush.classList.toggle('on', app.brush.active);
      this.buttons.points.classList.toggle('on', app.design.verPuntos);
    };
    app.events.on('history:changed', sync);
    app.events.on('brush:changed', sync);
    app.events.on('design:changed', sync);
    sync();
  }
}
