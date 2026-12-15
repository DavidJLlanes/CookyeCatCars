import { SLOTS, GROUPS } from '../../parts/index.js';
import { toast } from '../Toast.js';

// Secciones «Piezas» y «Ajustar pieza».
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const piezasSection = {
  buildParts() {
    this.partsFolder = this.gui.addFolder('Piezas');
    this.fillParts();
  },

  /** Un desplegable por ranura, en grupos: de serie, ninguna o una de sus variantes. */
  fillParts() {
    const { app } = this;
    const f = this.partsFolder;
    const open = new Map((this.partGroups ?? []).map((g) => [g._title, !g._closed]));
    [...f.children].forEach((c) => c.destroy());
    this.partGroups = [];
    const stock = app.car.stockParts;
    const state = {};
    const grouped = Object.values(GROUPS).flat();
    const groups = { ...GROUPS, Otros: Object.keys(SLOTS).filter((k) => !grouped.includes(k)) };
    for (const [title, slots] of Object.entries(groups)) {
      const list = slots.filter((slot) => SLOTS[slot] && (!SLOTS[slot].disponible || SLOTS[slot].disponible(app.car)));
      if (!list.length) continue;
      const g = f.addFolder(title);
      this.partGroups.push(g);
      for (const slot of list) {
        const def = SLOTS[slot];
        const hasStock = stock[slot] || def.reemplaza?.length;
        const opts = hasStock ? { 'De serie': 'serie', 'Ninguno': 'ninguna' } : { 'Ninguno': 'serie' };
        for (const [k, v] of Object.entries(def.variantes)) if (k !== stock[slot]) opts[v.nombre] = k;
        const o = app.design.piezas;
        state[slot] = !(slot in o) ? 'serie' : o[slot] === null ? (hasStock ? 'ninguna' : 'serie') : o[slot];
        g.add(state, slot, opts).name(def.nombre).onChange((v) => app.setSlot(slot, v));
      }
      if (!(open.get(title) ?? title === 'Frontal')) g.close();
    }
    f.add({ quitar: () => { app.setParts({}); this.refresh(true); } }, 'quitar').name('Volver a las de serie');
    f.add({ sin: () => { app.stripExtras(); toast('Coche sin añadidos (puedes deshacer)'); } }, 'sin').name('🧹 Quitar todos los añadidos');
    f.add({ ver: () => app.partPicker.open() }, 'ver').name('🧩 Elegir viendo las piezas');
    // Lo primero de la carpeta: se ve sin abrir los grupos.
    f.controllers.at(-1).domElement.parentElement.prepend(f.controllers.at(-1).domElement);
  },

  buildAdjust() {
    this.adjustFolder = this.gui.addFolder('Ajustar pieza');
    this.adjustFolder.close();
    this.fillAdjust();
  },

  /** Altura, posición y tamaño de una de las piezas puestas. */
  fillAdjust() {
    const { app } = this;
    const f = this.adjustFolder;
    if (!f || !app.car) return;
    [...f.controllers].forEach((c) => c.destroy());
    const slots = Object.keys(app.car.active ?? {});
    if (!slots.length) {
      f.add({ n: 'Pon antes alguna pieza' }, 'n').name('').disable();
      return;
    }
    if (!slots.includes(this.adjustSlot)) this.adjustSlot = slots[0];
    const sel = { ranura: this.adjustSlot };
    const vals = { y: 0, z: 0, s: 1 };
    let load = () => Object.assign(vals, { y: 0, z: 0, s: 1 }, app.design.posPiezas?.[this.adjustSlot]);
    load();
    const apply = () => app.setPartOffset(this.adjustSlot, { ...vals });
    const ctrls = [];
    f.add(sel, 'ranura', Object.fromEntries(slots.map((k) => [SLOTS[k].nombre, k]))).name('Pieza').onChange((k) => {
      this.adjustSlot = k;
      load();
      ctrls.forEach((c) => c.updateDisplay());
    });
    ctrls.push(
      f.add(vals, 'y', -0.3, 0.3, 0.005).name('Altura').onChange(apply).onFinishChange(() => app.changed()),
      f.add(vals, 'z', -0.4, 0.4, 0.005).name('Adelante / atrás').onChange(apply).onFinishChange(() => app.changed()),
      f.add(vals, 's', 0.5, 1.6, 0.01).name('Tamaño').onChange(apply).onFinishChange(() => app.changed()),
    );
    const col = { propio: !!app.design.colorPiezas?.[this.adjustSlot], color: app.design.colorPiezas?.[this.adjustSlot] ?? '#ffb020' };
    const loadColor = () => {
      col.propio = !!app.design.colorPiezas?.[this.adjustSlot];
      col.color = app.design.colorPiezas?.[this.adjustSlot] ?? col.color;
    };
    const paint = () => { app.setPartColor(this.adjustSlot, col.propio ? col.color : null); app.changed(); };
    ctrls.push(
      f.add(col, 'propio').name('Color propio').onChange(paint),
      f.addColor(col, 'color').name('Color de la pieza').onChange(() => { if (col.propio) app.setPartColor(this.adjustSlot, col.color); }).onFinishChange(() => { if (col.propio) app.changed(); }),
    );
    const prevLoad = load;
    load = () => { prevLoad(); loadColor(); };
    f.add({ r: () => {
      app.setPartOffset(this.adjustSlot, null);
      load();
      ctrls.forEach((c) => c.updateDisplay());
      app.changed();
    } }, 'r').name('Dejarla en su sitio');
  },
};
