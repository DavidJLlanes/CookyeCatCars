import { EventBus } from './core/EventBus.js';
import { Viewport } from './core/Viewport.js';
import { ModularCar } from './car/Car.js';
import { BASES, DEFAULT_BASE } from './bases/index.js';
import { createMaterials, applyDesign } from './car/materials.js';
import { Handles } from './editor/Handles.js';
import { History } from './editor/History.js';
import { serialize, deserialize, enableAutosave, loadLocal } from './io/design.js';
import { readSharedDesign } from './io/share.js';
import { Panel } from './ui/Panel.js';
import { Toolbar } from './ui/Toolbar.js';
import { InfoBox } from './ui/InfoBox.js';
import { Tutorial } from './ui/Tutorial.js';
import { TUTORIAL } from './ui/tutorialSteps.js';

// Editor de coches modular low-poly: crea los módulos y los conecta.
//
//   core/     escena, cámara, luces y eventos
//   car/      el coche: bloques (LoftBlock), materiales, ruedas y pinturas
//   bases/    medidas de cada base y generador de bloques
//   parts/    catálogo de piezas por ranuras
//   editor/   puntos arrastrables e historial
//   io/       guardar, cargar, compartir y exportar
//   ui/       panel, barra de herramientas y ayudas

export const DEFAULT_DESIGN = {
  nombre: 'Mi coche',
  base: DEFAULT_BASE,
  color: BASES[DEFAULT_BASE].color,
  acabado: 'brillo',
  techoBicolor: false,
  colorTecho: '#f4f4f0',
  colorDetalles: '#2b2e35',
  colorVinilo: '#f4f4f0',
  colorLlantas: '#e9ebef',
  lunas: 'oscuro',
  llantas: BASES[DEFAULT_BASE].llantas ?? 'disco',
  neumaticos: BASES[DEFAULT_BASE].neumaticos ?? 'calle',
  suspension: 0,
  suavizado: false,
  entorno: 'estudioClaro',
  piezas: {}, // { ranura: variante | null } cambios sobre las de serie
  verPuntos: true,
  verRejilla: false,
};

export class App {
  constructor({ viewportEl, infoEl }) {
    this.events = new EventBus();
    this.defaults = DEFAULT_DESIGN;
    this.design = structuredClone(DEFAULT_DESIGN);
    this.materials = createMaterials();
    this.viewport = new Viewport(viewportEl);
    this.car = null;
    this.handles = new Handles(this);

    this.loadBase(this.design.base);
    this.load(loadLocal());
    this.history = new History(this);
    this.panel = new Panel(this);
    this.info = new InfoBox(this, infoEl);
    this.tutorial = new Tutorial(TUTORIAL);
    this.toolbar = new Toolbar(this, {
      onHelp: () => this.tutorial.openHelp(),
      onTogglePanel: () => this.panel.toggleSheet(),
    });
    enableAutosave(this);
    this.viewport.start();
    this.tutorial.maybeShow();

    // Un enlace compartido (#d=…) tiene prioridad sobre el diseño autoguardado.
    readSharedDesign().then((data) => {
      if (data && this.load(data)) {
        this.history.reset();
        this.events.emit('design:loaded', { origen: 'enlace' });
      }
    });
  }

  /** Carga un diseño serializado. Devuelve false si no es válido. */
  load(data) {
    if (!data) return false;
    try {
      const ok = deserialize(this, data);
      if (ok) this.panel?.refresh(true);
      return ok;
    } catch (err) {
      console.warn('No se pudo cargar el diseño', err);
      return false;
    }
  }

  /** Construye el coche de la base indicada (sin deformaciones). */
  loadBase(id, { forma } = {}) {
    if (!BASES[id]) id = DEFAULT_BASE;
    const d = this.design;
    d.base = id;
    if (this.car) {
      this.viewport.scene.remove(this.car.group);
      this.car.dispose();
    }
    this.car = new ModularCar(BASES[id], this.materials, {
      llantas: d.llantas, neumaticos: d.neumaticos, suspension: d.suspension, piezas: d.piezas,
    });
    if (forma) this.car.setShape(forma);
    this.viewport.scene.add(this.car.group);
    this.viewport.orbit.target.y = BASES[id].camara?.alto ?? 0.7;
    this.viewport.setFootprint(...this.car.footprint());
    this.handles.rebuild();
    this.applyLook();
    this.events.emit('car:built');
  }

  /** Cambia de base desde el panel: color y ruedas de esa base, forma de serie. */
  setBase(id) {
    const b = BASES[id];
    Object.assign(this.design, { color: b.color, llantas: b.llantas ?? 'disco', neumaticos: b.neumaticos ?? 'calle' });
    this.loadBase(id);
    this.changed();
  }

  applyLook() {
    const d = this.design;
    applyDesign(this.materials, d);
    this.viewport.setEnvironment(d.entorno);
    this.viewport.grid.visible = d.verRejilla;
  }

  setParts(piezas) {
    this.design.piezas = piezas;
    this.car.setParts(piezas);
    this.handles.rebuild();
    this.changed();
  }

  setSlot(slot, value) {
    const p = { ...this.design.piezas };
    if (value === 'serie') delete p[slot];
    else p[slot] = value === 'ninguna' ? null : value;
    this.setParts(p);
  }

  /** Tras cualquier cambio del diseño: autoguardado e historial. */
  changed() {
    this.events.emit('design:changed');
  }

  resetShape() {
    this.car.reset();
    this.handles.rebuild();
    this.changed();
  }

  newDesign() {
    this.design = structuredClone(DEFAULT_DESIGN);
    this.loadBase(this.design.base);
    this.panel.refresh(true);
    this.changed();
  }
}
