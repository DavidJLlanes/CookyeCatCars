import { EventBus } from './EventBus.js';
import { Viewport } from './Viewport.js';
import { DEFAULT_ENVIRONMENT } from './environments.js';
import { BASES, baseFor } from '../model/bases/index.js';
import { STYLES, DEFAULT_STYLE } from '../model/style.js';
import { Look } from './Look.js';
import { CarModel } from '../model/CarModel.js';
import { createMaterials } from '../model/materials.js';
import { Selection } from '../editor/Selection.js';
import { ControlPoints } from '../editor/ControlPoints.js';
import { PartsManager } from '../parts/PartsManager.js';
import { Panel } from '../ui/Panel.js';
import { InfoBox } from '../ui/InfoBox.js';
import { Toolbar } from '../ui/Toolbar.js';
import { Tutorial } from '../ui/Tutorial.js';
import { enableAutosave, loadLocal, deserialize } from '../io/designStore.js';
import { readSharedDesign } from '../io/share.js';
import { FinalRender } from '../render/FinalRender.js';
import { History } from '../editor/History.js';
import { SculptBrush } from '../editor/SculptBrush.js';
import { DecalManager } from '../decals/DecalManager.js';

// Aplicación: crea los módulos y los conecta.
//
//   core/     escena, bucle y eventos
//   model/    bases, generador de carrocería, ruedas y materiales
//   editor/   deformación, puntos de control y selección
//   parts/    catálogo y gestión de piezas añadidas
//   decals/   vinilos proyectados sobre la pintura
//   ui/       panel e indicaciones
//   io/       guardar y cargar diseños
//   render/   capturas (y, más adelante, render final)

export const DEFAULT_DESIGN = {
  nombre: 'Mi coche',
  base: 'berlina',
  estilo: DEFAULT_STYLE, // estilo visual (model/style.js)
  color: baseFor('berlina').color,
  simetria: true,
  radio: 0.7,
  largo: 1,
  ancho: 1,
  alto: 1,
  pintura: 'brillo',
  techoBicolor: false,
  colorTecho: '#0c0c0e',
  lunas: 'oscuro',
  molduras: 'negroMate',
  faros: 'blanco',
  llantas: 'juguete',
  estiloFaros: 'base', // 'base' = el de la base; si no, un estilo de HEADLIGHTS
  estiloPilotos: 'base',
  colorLlantas: '#c9ccd1',
  colorPinzas: '#c41a1a',
  entorno: STYLES[DEFAULT_STYLE].aspecto.entorno ?? DEFAULT_ENVIRONMENT,
  verPuntos: true,
  verMalla: false,
  verRejilla: false,
};

export class App {
  constructor({ viewportEl, infoEl }) {
    this.events = new EventBus();
    this.defaults = DEFAULT_DESIGN;
    this.design = { ...DEFAULT_DESIGN };
    this.materials = createMaterials();
    this.viewport = new Viewport(viewportEl);
    this.selection = new Selection(this.viewport, this.events);
    this.controlPoints = new ControlPoints(this);
    this.look = new Look(this);
    this.parts = new PartsManager(this);
    this.brush = new SculptBrush(this);
    this.decals = new DecalManager(this);
    this.finalRender = new FinalRender(this);
    this.car = null;

    this.loadBase(this.design.base);
    if (!this.load(loadLocal())) this.applyLook();
    this.panel = new Panel(this);
    this.panel.refresh();
    this.info = new InfoBox(this, infoEl);
    enableAutosave(this);
    this.history = new History(this);
    this.tutorial = new Tutorial();
    this.toolbar = new Toolbar(this, {
      onHelp: () => this.tutorial.openHelp(),
      onTogglePanel: () => this.panel.toggleSheet(),
    });
    this.viewport.start();
    this.tutorial.maybeShow();

    // Un enlace compartido (#d=…) tiene prioridad sobre el diseño autoguardado.
    readSharedDesign().then((data) => {
      if (data && this.load(data)) this.events.emit('design:loaded', { origen: 'enlace' });
    });
  }

  /** Carga un diseño serializado. Devuelve false si no es válido. */
  load(data) {
    if (!data) return false;
    try {
      const ok = deserialize(this, data, BASES);
      if (ok) {
        this.applyLook();
        this.controlPoints.setVisible(this.design.verPuntos);
        this.panel?.refresh();
      }
      return ok;
    } catch (err) {
      console.warn('No se pudo cargar el diseño', err);
      this.loadBase(DEFAULT_DESIGN.base, { keepParts: false });
      return false;
    }
  }

  /** Cambia de base. Las piezas se vuelven a anclar en la nueva carrocería. */
  loadBase(id, { keepParts = true } = {}) {
    this.selection.select(null);
    if (this.car) {
      this.viewport.scene.remove(this.car.group);
      this.car.dispose();
    }
    if (!keepParts) {
      this.parts.clear();
      this.decals.clear();
    }
    this.design.base = id;
    this.car = new CarModel(baseFor(id, this.design.estilo), this.materials, { radius: this.design.radio, rimStyle: this.design.llantas, lamps: this.lampStyles() });
    this.car.wire.visible = this.design.verMalla;
    this.viewport.scene.add(this.car.group);
    this.applyLook();
    this.events.emit('car:built');
    this.updateCar();
  }

  /** Estilos de faros y pilotos elegidos (los vacíos usan los de la base). */
  lampStyles() {
    const pick = (v) => (v && v !== 'base' ? v : undefined);
    return { faros: pick(this.design.estiloFaros), pilotos: pick(this.design.estiloPilotos) };
  }

  /** Cambia los faros o pilotos sin reconstruir el coche. */
  applyLampStyles() {
    this.car.setLampStyles(this.lampStyles());
    this.events.emit('design:changed');
  }

  /**
   * Recalcula la carrocería tras un cambio de deformación o proporciones.
   * silent: no avisa de cambio de diseño (el pincel lo hace al soltar).
   */
  updateCar({ silent = false } = {}) {
    const d = this.design;
    this.car.deformer.radius = d.radio;
    const b = this.car.base;
    this.viewport.setFootprint(b.largo * d.largo, 2 * Math.max(...b.semiAncho.map((p) => p[1])) * d.ancho);
    this.car.deformer.scale.set(d.ancho, d.alto, d.largo);
    this.car.update();
    this.events.emit('car:deformed');
    if (!silent) this.events.emit('design:changed');
  }

  /**
   * Cambia el estilo visual (model/style.js): proporciones, color de serie,
   * pintura, llantas y aspecto (cómic, facetado…).
   */
  setStyle(id) {
    const st = STYLES[id] ?? STYLES[DEFAULT_STYLE];
    const d = this.design;
    d.estilo = id;
    d.color = baseFor(d.base, id).color;
    if (st.aspecto.pintura) d.pintura = st.aspecto.pintura;
    if (st.aspecto.llantas) d.llantas = st.aspecto.llantas;
    if (st.aspecto.entorno) d.entorno = st.aspecto.entorno;
    this.loadBase(d.base);
    this.applyLook();
  }

  applyLook() {
    this.look.set((STYLES[this.design.estilo] ?? STYLES[DEFAULT_STYLE]).aspecto);
    this.materials.applyLook(this.design);
    this.viewport.setEnvironment(this.design.entorno);
    this.viewport.grid.visible = this.design.verRejilla;
    this.events.emit('design:changed');
  }

  resetDeformation() {
    this.car.deformer.reset();
    Object.assign(this.design, { largo: 1, ancho: 1, alto: 1 });
    this.panel?.refresh();
    this.updateCar();
  }

  newDesign() {
    Object.assign(this.design, DEFAULT_DESIGN);
    this.loadBase(this.design.base, { keepParts: false });
    this.panel.refresh();
  }
}
