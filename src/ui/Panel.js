import GUI from 'lil-gui';
import { BASES } from '../model/bases/index.js';
import { RIM_STYLES } from '../model/wheels.js';
import { PARTS } from '../parts/catalog.js';
import { capture } from '../render/capture.js';

// Panel lateral. Cada sección se crea en su propia función para poder
// añadir secciones nuevas (p. ej. render o exportar) sin tocar las demás.

export class Panel {
  constructor(app) {
    this.app = app;
    this.gui = new GUI({ title: 'CookyeCat Cars' });
    this.buildCar();
    this.buildEdit();
    this.buildProportions();
    this.buildParts();
    this.buildSelectedPart();
    this.buildDesign();
  }

  refresh() {
    this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }

  buildCar() {
    const { app } = this;
    const d = app.design;
    const f = this.gui.addFolder('Coche');
    const baseOptions = Object.fromEntries(Object.values(BASES).map((b) => [b.nombre, b.id]));
    f.add(d, 'base', baseOptions).name('Base').onChange((id) => {
      d.color = BASES[id].color;
      Object.assign(d, { largo: 1, ancho: 1, alto: 1 });
      app.loadBase(id);
      this.refresh();
    });
    f.addColor(d, 'color').name('Color').onChange(() => app.applyLook());
    const rims = Object.fromEntries(Object.entries(RIM_STYLES).map(([k, v]) => [v.nombre, k]));
    f.add(d, 'llantas', rims).name('Llantas').onChange((s) => { app.car.setRimStyle(s); app.events.emit('design:changed'); });
    f.addColor(d, 'colorLlantas').name('Color llantas').onChange(() => app.applyLook());
  }

  buildEdit() {
    const { app } = this;
    const d = app.design;
    const f = this.gui.addFolder('Deformación');
    f.add(d, 'simetria').name('Simetría').onChange(() => app.selection.select(app.selection.current?.provider ?? null, app.selection.current?.object));
    f.add(d, 'radio', 0.3, 1.6, 0.05).name('Radio de influencia').onChange(() => app.updateCar());
    f.add(d, 'verPuntos').name('Ver puntos').onChange((v) => app.controlPoints.setVisible(v));
    f.add(d, 'verMalla').name('Ver malla').onChange((v) => { app.car.wire.visible = v; });
    f.add({ reset: () => app.resetDeformation() }, 'reset').name('Quitar deformación');
  }

  buildProportions() {
    const { app } = this;
    const f = this.gui.addFolder('Proporciones');
    for (const [k, n] of [['largo', 'Largo'], ['ancho', 'Ancho'], ['alto', 'Alto']]) {
      f.add(app.design, k, 0.8, 1.25, 0.01).name(n).onChange(() => app.updateCar());
    }
  }

  buildParts() {
    const { app } = this;
    const f = this.gui.addFolder('Añadir piezas');
    const options = Object.fromEntries(PARTS.map((p) => [`${p.categoria} · ${p.nombre}`, p.id]));
    const state = { pieza: PARTS[0].id };
    f.add(state, 'pieza', options).name('Pieza');
    f.add({ add: () => {
      const inst = app.parts.add(state.pieza);
      if (inst) app.selection.select(app.selection.providers.find((p) => p.kind === 'part'), inst.container);
    } }, 'add').name('➕ Añadir al coche');
    f.add({ clear: () => app.parts.clear() }, 'clear').name('Quitar todas las piezas');
  }

  buildSelectedPart() {
    const { app } = this;
    const f = this.gui.addFolder('Pieza seleccionada');
    const finishes = Object.fromEntries(Object.entries(app.materials.acabados).map(([k, v]) => [v.nombre, k]));
    const state = { acabado: 'carroceria', modo: 'translate' };
    let current = null;
    const cAcabado = f.add(state, 'acabado', finishes).name('Acabado').onChange((k) => current && app.parts.setFinish(current, k));
    const cModo = f.add(state, 'modo', { 'Mover (W)': 'translate', 'Girar (E)': 'rotate', 'Escalar (R)': 'scale' })
      .name('Herramienta').onChange((m) => app.selection.setMode(m));
    f.add({ reset: () => current && app.parts.resetTransform(current) }, 'reset').name('Restablecer posición');
    f.add({ del: () => current && app.parts.remove(current) }, 'del').name('🗑 Eliminar');
    f.hide();

    app.events.on('selection:changed', ({ kind, object }) => {
      current = kind === 'part' ? object.userData.part : null;
      if (current?.isTwin) current = current.twin; // los ajustes se hacen sobre la principal
      if (!current) { f.hide(); return; }
      state.acabado = current.acabado;
      state.modo = app.selection.mode;
      cAcabado.updateDisplay();
      cModo.updateDisplay();
      f.title(`Pieza: ${current.def.nombre}`);
      f.show();
    });
  }

  buildDesign() {
    const { app } = this;
    const f = this.gui.addFolder('Diseño');
    f.add({ shot: () => capture(app) }, 'shot').name('📷 Captura PNG');
    f.add({ reset: () => app.newDesign() }, 'reset').name('Nuevo diseño');
  }
}
