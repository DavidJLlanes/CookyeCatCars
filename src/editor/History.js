import { serialize } from '../io/designStore.js';

// Deshacer y rehacer.
//
// Tras cada cambio del diseño (con un pequeño retardo para agrupar los
// arrastres) se guarda una instantánea completa. Deshacer carga la anterior.

const LIMIT = 60;

export class History {
  constructor(app) {
    this.app = app;
    this.stack = [];
    this.index = -1;
    this.restoring = false;
    this.timer = null;

    app.events.on('design:changed', () => {
      if (this.restoring) return;
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.snapshot(), 350);
    });
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement) return;
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); }
      if ((k === 'z' && e.shiftKey) || k === 'y') { e.preventDefault(); this.redo(); }
    });
    this.snapshot();
  }

  snapshot() {
    if (this.app.selection.gizmo.dragging) { // se espera a que termine el arrastre
      this.timer = setTimeout(() => this.snapshot(), 200);
      return;
    }
    const s = JSON.stringify(serialize(this.app));
    if (s === this.stack[this.index]) return;
    this.stack = this.stack.slice(0, this.index + 1);
    this.stack.push(s);
    if (this.stack.length > LIMIT) this.stack.shift();
    this.index = this.stack.length - 1;
    this.app.events.emit('history:changed', this.state());
  }

  state() {
    return { canUndo: this.index > 0, canRedo: this.index < this.stack.length - 1 };
  }

  restore(i) {
    clearTimeout(this.timer);
    this.restoring = true;
    try {
      this.index = i;
      this.app.load(JSON.parse(this.stack[i]));
    } finally {
      // Los eventos que lance la carga no deben crear instantáneas nuevas.
      setTimeout(() => { this.restoring = false; }, 0);
    }
    this.app.events.emit('history:changed', this.state());
  }

  undo() {
    if (this.index > 0) this.restore(this.index - 1);
  }

  redo() {
    if (this.index < this.stack.length - 1) this.restore(this.index + 1);
  }
}
