import { SLOTS, GROUPS } from '../parts/index.js';
import { shape } from '../parts/util.js';
import { partThumbnail } from '../io/thumbs.js';

// Elegir piezas viendo una miniatura de cada una. Arriba las ranuras (por
// grupos), abajo las piezas de la elegida. Las miniaturas se hacen poco a
// poco para no congelar la pantalla, con el coche y los colores actuales.

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class PartPicker {
  constructor(app) {
    this.app = app;
    this.slot = 'paragolpesDelantero';
    const el = document.createElement('div');
    el.className = 'part-picker';
    el.innerHTML = `
      <div class="pp-card" role="dialog" aria-label="Elegir piezas">
        <header><b>🧩 Piezas</b><button type="button" data-act="close" aria-label="Cerrar">✕</button></header>
        <nav class="pp-slots"></nav>
        <div class="pp-grid"></div>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.slotsEl = el.querySelector('.pp-slots');
    this.grid = el.querySelector('.pp-grid');
    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.closest('[data-act="close"]')) return this.close();
      const s = e.target.closest('[data-slot]');
      if (s) { this.slot = s.dataset.slot; this.render(); return; }
      const v = e.target.closest('[data-v]');
      if (v) this.choose(v.dataset.v);
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
  }

  get isOpen() {
    return this.el.classList.contains('visible');
  }

  open(slot) {
    if (slot) this.slot = slot;
    this.el.classList.add('visible');
    this.render();
  }

  close() {
    this.el.classList.remove('visible');
    clearTimeout(this.timer);
  }

  /** Valor actual de una ranura: 'serie', 'ninguna' o la variante. */
  current(slot) {
    const { app } = this;
    const o = app.design.piezas;
    const hasStock = app.car.stockParts[slot] || SLOTS[slot].reemplaza?.length;
    return !(slot in o) ? 'serie' : o[slot] === null ? (hasStock ? 'ninguna' : 'serie') : o[slot];
  }

  choose(v) {
    this.app.setSlot(this.slot, v);
    this.app.panel?.refresh(true);
    this.render();
  }

  render() {
    const { app } = this;
    const car = app.car;
    const ok = (slot) => SLOTS[slot] && (!SLOTS[slot].disponible || SLOTS[slot].disponible(car));
    const grouped = Object.values(GROUPS).flat();
    const groups = { ...GROUPS, Otros: Object.keys(SLOTS).filter((k) => !grouped.includes(k)) };
    if (!ok(this.slot)) this.slot = Object.keys(SLOTS).find(ok);
    this.slotsEl.innerHTML = Object.entries(groups).map(([titulo, slots]) => {
      const list = slots.filter(ok);
      if (!list.length) return '';
      return `<div class="pp-group"><small>${esc(titulo)}</small>${list.map((slot) => {
        const puesta = this.current(slot) !== 'serie';
        return `<button type="button" data-slot="${slot}" class="${slot === this.slot ? 'on' : ''}${puesta ? ' set' : ''}">${esc(SLOTS[slot].nombre)}</button>`;
      }).join('')}</div>`;
    }).join('');
    this.slotsEl.querySelector('.on')?.scrollIntoView({ block: 'nearest', inline: 'center' });

    // Piezas de la ranura: de serie / ninguna / variantes.
    const slot = this.slot, def = SLOTS[slot];
    const stock = car.stockParts[slot];
    const hasStock = stock || def.reemplaza?.length;
    const tiles = hasStock ? [['serie', 'De serie', stock], ['ninguna', 'Ninguna', null]] : [['serie', 'Ninguna', null]];
    for (const [k, v] of Object.entries(def.variantes)) if (k !== stock) tiles.push([k, v.nombre, k]);
    const actual = this.current(slot);
    this.grid.innerHTML = tiles.map(([value, nombre, variante]) => `
      <button type="button" data-v="${value}" class="${value === actual ? 'on' : ''}">
        <span class="pp-img" data-thumb="${variante ?? ''}">${variante ? '' : '✕'}</span>
        <span class="pp-name">${esc(nombre)}</span>
      </button>`).join('');
    // Miniaturas poco a poco (una cada fotograma).
    clearTimeout(this.timer);
    const pendientes = [...this.grid.querySelectorAll('[data-thumb]:not([data-thumb=""])')];
    const s = shape(car);
    const next = () => {
      const span = pendientes.shift();
      if (!span || slot !== this.slot || !this.isOpen) return;
      const url = partThumbnail(car, def, slot, span.dataset.thumb, s);
      span.innerHTML = url ? `<img src="${url}" alt="">` : '·';
      this.timer = setTimeout(next, 0);
    };
    this.timer = setTimeout(next, 30);
  }
}
