import { serialize, deserialize } from '../io/design.js';
import { hideHelpers } from '../io/export.js';

// Deshacer y rehacer: guarda una instantánea del diseño tras cada cambio,
// con una miniatura (la usa la tira del historial, ui/HistoryStrip.js).

const MAX = 80;

export class History {
  constructor(app) {
    this.app = app;
    this.reset();
    app.events.on('design:changed', () => this.commit());
    window.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.target.closest?.('input, textarea')) return;
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); this.undo(); }
      if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); this.redo(); }
    });
  }

  reset() {
    this.stack = [JSON.stringify(serialize(this.app))];
    this.thumbs = [null];
    this.index = 0;
    this.scheduleThumb();
    this.emit();
  }

  /**
   * Miniatura del estado actual, un momento después del cambio (cuando el
   * coche ya se ha redibujado). Copia el lienzo en pequeño: no vuelve a
   * dibujar la escena a otro tamaño, así que no se nota.
   */
  scheduleThumb() {
    clearTimeout(this.thumbTimer);
    const i = this.index;
    this.thumbTimer = setTimeout(() => {
      if (this.index !== i || this.app.drive?.active) return;
      const vp = this.app.viewport;
      const restore = hideHelpers(this.app);
      vp.render();
      const src = vp.canvas;
      const c = document.createElement('canvas');
      c.width = 120; c.height = 80;
      const s = Math.max(c.width / src.width, c.height / src.height);
      c.getContext('2d').drawImage(src, (c.width - src.width * s) / 2, (c.height - src.height * s) / 2, src.width * s, src.height * s);
      restore();
      this.thumbs[i] = c.toDataURL('image/jpeg', 0.7);
      this.emit();
    }, 450);
  }

  commit() {
    if (this.restoring) return;
    const snap = JSON.stringify(serialize(this.app));
    if (snap === this.stack[this.index]) return;
    this.stack.length = this.index + 1;
    this.thumbs.length = this.index + 1;
    this.stack.push(snap);
    this.thumbs.push(null);
    if (this.stack.length > MAX) {
      this.stack.shift();
      this.thumbs.shift();
    }
    this.index = this.stack.length - 1;
    this.scheduleThumb();
    this.emit();
  }

  go(i) {
    if (i < 0 || i >= this.stack.length) return;
    this.index = i;
    this.restoring = true;
    deserialize(this.app, JSON.parse(this.stack[i]));
    this.app.panel?.refresh(true);
    this.restoring = false;
    this.app.events.emit('design:changed'); // autoguardado
    this.emit();
  }

  undo() { this.go(this.index - 1); }
  redo() { this.go(this.index + 1); }

  state() {
    return { canUndo: this.index > 0, canRedo: this.index < this.stack.length - 1, index: this.index, thumbs: this.thumbs };
  }

  emit() {
    this.app.events.emit('history:changed', this.state());
  }
}
