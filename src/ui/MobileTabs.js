// Pestañas grandes para el móvil, abajo: cada una abre solo su parte del
// panel (o el selector de piezas con miniaturas). Tocar otra vez la misma
// pestaña lo cierra.
//
// Para una pestaña nueva: una entrada en PESTANAS con las secciones del
// panel (títulos de sus carpetas) o una acción propia.

export const PESTANAS = [
  { id: 'forma', icono: '✏️', nombre: 'Forma', secciones: ['Forma', 'Ruedas y suspensión'], puntos: true },
  { id: 'pintura', icono: '🎨', nombre: 'Pintura', secciones: ['Pintura', 'Pegatinas'] },
  { id: 'piezas', icono: '🧩', nombre: 'Piezas', accion: (app) => app.partPicker.open() },
  { id: 'escena', icono: '🌄', nombre: 'Escena', secciones: ['Escena', 'Fotos'] },
  { id: 'mas', icono: '☰', nombre: 'Más', secciones: null }, // null: todo el panel
];

export class MobileTabs {
  constructor(app) {
    this.app = app;
    this.activa = null;
    const el = document.createElement('nav');
    el.className = 'mobile-tabs';
    el.innerHTML = PESTANAS.map((t) => `<button type="button" data-tab="${t.id}"><span>${t.icono}</span>${t.nombre}</button>`).join('');
    document.body.appendChild(el);
    document.body.classList.add('has-tabs');
    this.el = el;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-tab]');
      if (b) this.select(b.dataset.tab);
    });
  }

  select(id) {
    const { app } = this;
    const t = PESTANAS.find((x) => x.id === id);
    const panel = app.panel;
    if (this.activa === id && !panel.isSheetHidden()) {
      panel.hideSheet();
      this.mark(null);
      return;
    }
    if (t.accion) {
      panel.hideSheet();
      this.mark(null);
      t.accion(app);
      return;
    }
    if (t.puntos && !app.design.verPuntos) {
      app.design.verPuntos = true;
      app.handles.setVisible(true);
    }
    panel.showSections(t.secciones);
    this.mark(id);
  }

  mark(id) {
    this.activa = id;
    for (const b of this.el.querySelectorAll('[data-tab]')) b.classList.toggle('on', b.dataset.tab === id);
  }
}
