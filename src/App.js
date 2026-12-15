import { EventBus } from './core/EventBus.js';
import { Viewport } from './core/Viewport.js';
import { ModularCar } from './car/Car.js';
import { BASES, DEFAULT_BASE } from './bases/index.js';
import { SLOTS, conflictsWith } from './parts/index.js';
import { randomDesign, randomParts, randomName } from './car/random.js';
import { PLANTILLAS, templateParts, templateStickers } from './car/templates.js';
import { toast } from './ui/Toast.js';
import { device } from './core/device.js';
import { sound } from './core/sound.js';
import { createMaterials, applyDesign } from './car/materials.js';
import { Handles } from './editor/Handles.js';
import { History } from './editor/History.js';
import { Picker } from './editor/Picker.js';
import { STICKER_DEFAULT } from './car/stickers.js';
import { ModularCar as StockCar } from './car/Car.js';
import { deserialize, enableAutosave, loadLocal, UI_ONLY } from './io/design.js';
import { readSharedDesign } from './io/share.js';
import { Panel } from './ui/Panel.js';
import { Toolbar } from './ui/Toolbar.js';
import { InfoBox } from './ui/InfoBox.js';
import { Tutorial } from './ui/Tutorial.js';
import { TUTORIAL } from './ui/tutorialSteps.js';
import { HistoryStrip } from './ui/HistoryStrip.js';
import { PartPicker } from './ui/PartPicker.js';
import { MobileTabs } from './ui/MobileTabs.js';
import { shouldWelcome } from './ui/welcomeCheck.js';
import { lazy } from './core/lazy.js';
import { startQuality } from './core/quality.js';
import { countVisit } from './io/visit.js';
import { DEFAULT_ESCENARIO } from './scenes/index.js';

// Editor de coches modular low-poly: crea los módulos y los conecta.
//
//   core/     escena, cámara, luces y eventos
//   car/      el coche: bloques (LoftBlock), materiales, ruedas y pinturas
//   bases/    medidas de cada base y generador de bloques
//   parts/    catálogo de piezas por ranuras
//   editor/   puntos arrastrables e historial
//   io/       guardar, cargar, compartir y exportar
//   drive/    modo conducir y circuito
//   ui/       panel, barra, galería online y ayudas
//   (server/galeria.mjs es el servidor de la galería, aparte de la app)

export const DEFAULT_DESIGN = {
  nombre: 'Mi coche',
  base: DEFAULT_BASE,
  color: BASES[DEFAULT_BASE].color,
  acabado: 'brillo',
  techoBicolor: false,
  colorTecho: '#f4f4f0',
  colorDetalles: '#2b2e35',
  colorVinilo: '#f4f4f0',
  dibujo: 'ninguno', // car/patterns.js
  colorDibujo: '#15171c',
  escalaDibujo: 1,
  colorLlantas: '#e9ebef',
  aletasPropias: false, // aletas en su propio color (si no, como las de serie)
  colorAletas: '#2b2e35',
  paragolpesPropios: false,
  colorParagolpes: '#2b2e35',
  numero: 7, // dorsal de los vinilos de carreras
  lunas: 'oscuro',
  llantas: BASES[DEFAULT_BASE].llantas ?? 'disco',
  neumaticos: BASES[DEFAULT_BASE].neumaticos ?? 'calle',
  suspension: 0,
  giroRuedas: 0, // grados (postura para fotos)
  inclinacion: 0, // grados, positivo = morro arriba
  suavizado: false,
  entorno: 'estudioClaro',
  escenario: DEFAULT_ESCENARIO,
  hora: 'auto', // scenes/index.js → HORAS
  piezas: {}, // { ranura: variante | null } cambios sobre las de serie
  posPiezas: {}, // { ranura: { y, z, s } } ajuste fino de cada pieza
  colorPiezas: {}, // { ranura: '#color' } piezas con su propio color
  pegatinas: [], // ver car/stickers.js
  origen: null, // { id, nombre, autor } si es una remezcla de la galería
  // Solo interfaz (no se guardan con el diseño, ver io/design.js):
  verPuntos: true,
  verRejilla: false,
  simetria: true, // al arrastrar un punto, el otro lado se mueve en espejo
  plataforma: false,
  girar: false,
  lucesColor: false,
};

export class App {
  constructor({ viewportEl, infoEl }) {
    this.events = new EventBus();
    this.defaults = DEFAULT_DESIGN;
    this.design = structuredClone(DEFAULT_DESIGN);
    this.materials = createMaterials();
    this.viewport = new Viewport(viewportEl);
    // Calidad de imagen según el dispositivo (core/quality.js).
    startQuality(this.viewport, (q) => toast(q === 'baja' ? 'Calidad baja para ir más fluido (cámbiala en Escena)' : 'Calidad media para ir más fluido'));
    this.car = null;
    this.handles = new Handles(this);
    this.picker = new Picker(this);
    this.stickerTemplate = { ...STICKER_DEFAULT }; // la próxima pegatina (la edita el panel)

    this.loadBase(this.design.base);
    const guardado = loadLocal();
    this.hadSavedDesign = !!guardado;
    this.load(guardado);
    this.history = new History(this);
    this.panel = new Panel(this);
    if (device.compact) this.mobileTabs = new MobileTabs(this); // pestañas grandes abajo
    this.info = new InfoBox(this, infoEl);
    this.tutorial = new Tutorial(TUTORIAL);
    // Conducir y la galería se descargan la primera vez que se usan (core/lazy.js).
    this.drive = null;
    this.gallery = null;
    this.loadDrive = lazy(() => import('./drive/Drive.js').then(({ Drive }) => (this.drive = new Drive(this))));
    this.partPicker = new PartPicker(this);
    this.garage = null;
    this.loadGarage = lazy(() => import('./garage/Garage.js').then(({ Garage }) => (this.garage = new Garage(this))));
    this.loadGallery = lazy(() => import('./ui/Gallery.js').then(({ Gallery }) => (this.gallery = new Gallery(this))));
    if (/^#g=/.test(location.hash)) this.loadGallery(); // enlace a un coche de la galería
    countVisit();
    this.historyStrip = new HistoryStrip(this);
    this.toolbar = new Toolbar(this, {
      onHelp: () => this.tutorial.openHelp(),
      onTogglePanel: () => this.panel.toggleSheet(),
    });
    enableAutosave(this);
    this.viewport.start();
    // La primera vez: primer coche guiado y luego el tutorial (ui/Welcome.js).
    if (shouldWelcome(this.hadSavedDesign)) {
      import('./ui/Welcome.js').then(({ Welcome }) => new Welcome(this, () => this.tutorial.maybeShow()))
        .catch(() => this.tutorial.maybeShow());
    } else this.tutorial.maybeShow();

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
      posPiezas: d.posPiezas, colorPiezas: d.colorPiezas, numero: d.numero, pegatinas: d.pegatinas,
      giroRuedas: d.giroRuedas, inclinacion: d.inclinacion,
    });
    if (forma) this.car.setShape(forma);
    this.viewport.scene.add(this.car.group);
    this.viewport.setFootprint(...this.car.footprint());
    // Bases grandes (autobús, camión) o pequeñas (kart): cámara a su distancia.
    const dist = BASES[id].camara?.distancia ?? 8;
    const cam = this.viewport.camera, t = this.viewport.orbit.target;
    if (Math.abs(cam.position.distanceTo(t) - dist) > 0.5 && this.lastBase !== id) {
      cam.position.sub(t).setLength(dist * (device.compact ? 1.35 : 1)).add(t);
    }
    this.lastBase = id;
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

  /** Entra en el modo conducir (lo descarga la primera vez). */
  startDrive() {
    return this.loadDrive().then((d) => d.enter()).catch(() => toast('No se pudo cargar el modo conducir'));
  }

  /** Garaje 3D con los coches de «Mis diseños» (se descarga la primera vez). */
  openGarage() {
    return this.loadGarage().then((g) => g.enter()).catch(() => toast('No se pudo abrir el garaje'));
  }

  /** Abre la galería online (la descarga la primera vez). */
  openGallery() {
    return this.loadGallery().then((g) => g.open()).catch(() => toast('No se pudo cargar la galería'));
  }

  applyLook() {
    const d = this.design;
    applyDesign(this.materials, d, BASES[d.base]);
    this.viewport.setEnvironment(d.entorno);
    this.viewport.hora = d.hora;
    this.viewport.setScenery(d.escenario);
    if (!this.drive?.active) this.car.setStance(d.giroRuedas, d.inclinacion);
    this.viewport.grid.visible = d.verRejilla;
    this.viewport.setShowroom({ plataforma: d.plataforma, girar: d.girar, luces: d.lucesColor });
    this.car.group.position.y = this.viewport.floorY;
    if (Object.keys(d.colorPiezas ?? {}).length) this.car.update(); // sus copias de material siguen al acabado
    this.viewport.orbit.target.y = (BASES[d.base].camara?.alto ?? 0.7) + this.viewport.floorY;
  }

  setParts(piezas) {
    this.design.piezas = piezas;
    this.car.setParts(piezas);
    this.handles.rebuild();
    this.events.emit('parts:changed');
    sound.pop();
    this.changed();
  }

  /**
   * Pone una pieza en su ranura ('serie', 'ninguna' o una variante). Si
   * choca con otra pieza puesta (misma zona, ver parts/index.js → ZONAS),
   * quita la otra y lo avisa.
   */
  setSlot(slot, value) {
    const p = { ...this.design.piezas };
    if (value === 'serie') delete p[slot];
    else p[slot] = value === 'ninguna' ? null : value;
    const variant = value === 'serie' ? this.car.stockParts[slot] : p[slot];
    const removed = variant ? conflictsWith(this.car.effectiveParts(), slot, variant) : [];
    for (const other of removed) {
      if (this.car.stockParts[other]) p[other] = null;
      else delete p[other];
    }
    this.setParts(p);
    if (removed.length) {
      toast(`Quitado: ${removed.map((k) => SLOTS[k].nombre.toLowerCase()).join(', ')} (ocupaba el mismo sitio)`);
      this.panel?.refresh(true);
    }
  }

  /** Ajuste fino de una pieza: { y, z, s } (ver Car.placePart). null lo quita. */
  setPartOffset(slot, valores) {
    const pos = { ...this.design.posPiezas };
    if (valores) pos[slot] = valores;
    else delete pos[slot];
    this.design.posPiezas = pos;
    this.car.setPartOffsets(pos);
  }

  /** Color propio de una pieza ('#color') o null para volver al suyo. */
  setPartColor(slot, color) {
    const c = { ...this.design.colorPiezas };
    if (color) c[slot] = color;
    else delete c[slot];
    this.design.colorPiezas = c;
    this.car.design.colorPiezas = c;
    this.car.update();
  }

  // ---- Pegatinas (car/stickers.js) ----

  setStickers(list) {
    this.design.pegatinas = list;
    this.car.design.pegatinas = list;
    this.car.updateStickers();
    this.events.emit('stickers:changed');
    this.changed();
  }

  /** Añade una pegatina con la plantilla del panel en { p, n }. Devuelve su índice. */
  addSticker(pos) {
    const list = [...this.design.pegatinas, { ...this.stickerTemplate, ...pos }];
    sound.pop();
    this.setStickers(list);
    this.events.emit('sticker:picked', list.length - 1);
    return list.length - 1;
  }

  updateSticker(i, cambios) {
    const list = this.design.pegatinas.map((s, k) => (k === i ? { ...s, ...cambios } : s));
    this.setStickers(list);
  }

  removeSticker(i) {
    sound.remove();
    this.setStickers(this.design.pegatinas.filter((_, k) => k !== i));
  }

  /**
   * Comparar con la base de serie: mientras está activo se ve la base sin
   * deformar y con sus piezas de serie, en lugar del diseño.
   */
  compare(on) {
    const vp = this.viewport;
    if (on && !this.stockCar && !this.drive?.active) {
      const d = this.design;
      const b = BASES[d.base];
      this.stockCar = new StockCar(b, this.materials, { llantas: b.llantas, neumaticos: b.neumaticos });
      this.stockCar.group.position.y = vp.floorY;
      this.car.group.visible = false;
      vp.scene.add(this.stockCar.group);
      document.body.classList.add('comparing');
    } else if (!on && this.stockCar) {
      vp.scene.remove(this.stockCar.group);
      this.stockCar.dispose();
      this.stockCar = null;
      this.car.group.visible = true;
      document.body.classList.remove('comparing');
    }
  }

  /** Viste el coche con una plantilla de estilo (car/templates.js). Base y forma no cambian. */
  applyTemplate(key) {
    const t = PLANTILLAS[key];
    if (!t) return;
    const keepUI = Object.fromEntries(UI_ONLY.map((k) => [k, this.design[k]]));
    const forma = this.car.getShape();
    const { base, nombre, entorno, escenario, hora } = this.design;
    this.design = { ...structuredClone(DEFAULT_DESIGN), ...keepUI, entorno, escenario, hora, ...t.ajustes, base, nombre };
    this.loadBase(base, { forma });
    this.design.piezas = templateParts(this.car, t.piezas ?? {});
    this.car.setParts(this.design.piezas);
    this.design.pegatinas = templateStickers(this.car, t.pegatinas);
    this.car.design.pegatinas = this.design.pegatinas;
    this.car.updateStickers();
    this.handles.rebuild();
    this.applyLook();
    this.panel?.refresh(true);
    sound.random();
    this.changed();
  }

  /**
   * Diseño al azar sobre la base elegida: colores, ruedas y piezas (ver
   * car/random.js). La base y la forma se quedan como están.
   */
  randomize() {
    const keepUI = Object.fromEntries(UI_ONLY.map((k) => [k, this.design[k]]));
    const forma = this.car.getShape();
    const { entorno, escenario, hora } = this.design; // la escena no se sortea
    this.design = { ...structuredClone(DEFAULT_DESIGN), ...keepUI, ...randomDesign(this.design.base), entorno, escenario, hora };
    this.loadBase(this.design.base, { forma });
    this.design.piezas = randomParts(this.car);
    this.design.nombre = randomName();
    sound.random();
    this.car.setParts(this.design.piezas);
    this.handles.rebuild();
    this.applyLook();
    this.panel?.refresh(true);
    this.changed();
  }

  /** Tras cualquier cambio del diseño: autoguardado e historial. */
  changed() {
    this.events.emit('design:changed');
  }

  /**
   * Deja el coche sin añadidos: quita todas las piezas extra, sus ajustes y
   * colores propios y las pegatinas. Conserva las piezas de serie (como los
   * retrovisores), la forma, la pintura y las ruedas. Se puede deshacer.
   */
  stripExtras() {
    const d = this.design;
    Object.assign(d, { piezas: {}, posPiezas: {}, colorPiezas: {}, pegatinas: [] });
    this.loadBase(d.base, { forma: this.car.getShape() });
    this.panel?.refresh(true);
    sound.pop();
    this.changed();
  }

  /**
   * Restaura el coche tal como viene de fábrica en su base: forma, colores,
   * ruedas y postura de serie, sin piezas ni pegatinas. Se quedan la base,
   * el nombre, la escena y las opciones de la interfaz. Se puede deshacer.
   */
  restoreOriginal() {
    const keepUI = Object.fromEntries(UI_ONLY.map((k) => [k, this.design[k]]));
    const { base, nombre, entorno, escenario, hora } = this.design;
    const b = BASES[base];
    this.design = {
      ...structuredClone(DEFAULT_DESIGN), ...keepUI, base, nombre, entorno, escenario, hora,
      color: b.color, llantas: b.llantas ?? 'disco', neumaticos: b.neumaticos ?? 'calle',
    };
    this.loadBase(base);
    this.panel?.refresh(true);
    sound.pop();
    this.changed();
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
