import GUI from 'lil-gui';
import { BASES } from '../model/bases/index.js';
import { RIM_STYLES } from '../model/wheels.js';
import { PAINT_FINISHES, PALETTE, GLASS_TINTS, TRIM_OPTIONS, LIGHT_TINTS } from '../model/paints.js';
import { ENVIRONMENTS } from '../core/environments.js';
import { PARTS } from '../parts/catalog.js';
import { capture } from '../render/capture.js';

/** { nombre visible: clave } a partir de un catálogo { clave: { nombre } }. */
const options = (catalog) => Object.fromEntries(Object.entries(catalog).map(([k, v]) => [v.nombre, k]));

// Panel lateral. Cada sección se crea en su propia función para poder
// añadir secciones nuevas (p. ej. render o exportar) sin tocar las demás.

export class Panel {
  constructor(app) {
    this.app = app;
    this.gui = new GUI({ title: 'CookyeCat Cars' });
    this.buildCar();
    this.buildPaint();
    this.buildDetails();
    this.buildScene();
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
  }

  buildPaint() {
    const { app } = this;
    const d = app.design;
    const look = () => app.applyLook();
    const f = this.gui.addFolder('Pintura');
    const swatch = { paleta: 'Personalizado' };
    f.add(swatch, 'paleta', Object.keys(PALETTE)).name('Paleta').onChange((name) => {
      if (!PALETTE[name]) return;
      d.color = PALETTE[name];
      cColor.updateDisplay();
      look();
    });
    const cColor = f.addColor(d, 'color').name('Color').onChange(() => {
      swatch.paleta = 'Personalizado';
      this.refresh();
      look();
    });
    f.add(d, 'pintura', options(PAINT_FINISHES)).name('Tipo de pintura').onChange(look);
    f.add(d, 'techoBicolor').name('Techo bicolor').onChange(look);
    f.addColor(d, 'colorTecho').name('Color del techo').onChange(look);
  }

  buildDetails() {
    const { app } = this;
    const d = app.design;
    const look = () => app.applyLook();
    const f = this.gui.addFolder('Detalles');
    f.add(d, 'lunas', options(GLASS_TINTS)).name('Lunas').onChange(look);
    f.add(d, 'molduras', options(TRIM_OPTIONS)).name('Molduras y bajos').onChange(look);
    f.add(d, 'faros', options(LIGHT_TINTS)).name('Faros').onChange(look);
    f.add(d, 'llantas', options(RIM_STYLES)).name('Llantas').onChange((s) => { app.car.setRimStyle(s); app.events.emit('design:changed'); });
    f.addColor(d, 'colorLlantas').name('Color llantas').onChange(look);
    f.addColor(d, 'colorPinzas').name('Pinzas de freno').onChange(look);
    f.close();
  }

  buildScene() {
    const { app } = this;
    const f = this.gui.addFolder('Escena');
    f.add(app.design, 'entorno', options(ENVIRONMENTS)).name('Entorno').onChange(() => app.applyLook());
    f.close();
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
