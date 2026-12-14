import { serialize, deserialize } from '../io/design.js';

// Deshacer y rehacer: guarda una instantánea del diseño tras cada cambio.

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
    this.index = 0;
    this.emit();
  }

  commit() {
    if (this.restoring) return;
    const snap = JSON.stringify(serialize(this.app));
    if (snap === this.stack[this.index]) return;
    this.stack.length = this.index + 1;
    this.stack.push(snap);
    if (this.stack.length > MAX) this.stack.shift();
    this.index = this.stack.length - 1;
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
    return { canUndo: this.index > 0, canRedo: this.index < this.stack.length - 1 };
  }

  emit() {
    this.app.events.emit('history:changed', this.state());
  }
}
