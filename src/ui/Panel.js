import GUI from 'lil-gui';
import { SLOTS } from '../parts/index.js';
import { device } from '../core/device.js';
import { toast } from './Toast.js';
import { cocheSection } from './panel/coche.js';
import { pinturaSection } from './panel/pintura.js';
import { piezasSection } from './panel/piezas.js';
import { pegatinasSection } from './panel/pegatinas.js';
import { ruedasSection } from './panel/ruedas.js';
import { formaSection } from './panel/forma.js';
import { escenaSection } from './panel/escena.js';
import { guardarSection } from './panel/guardar.js';

// Panel lateral (lil-gui). Cada sección vive en su archivo de ui/panel/ y se
// mezcla aquí abajo. Para una sección nueva: un archivo con su build…(),
// añadirlo a SECCIONES y llamar a su build…() en el constructor.

export class Panel {
  constructor(app) {
    this.app = app;
    this.gui = new GUI({ title: 'CookyeCat Cars' });
    // Los controles leen siempre el diseño actual (se sustituye al cargar o deshacer).
    this.proxy = new Proxy({}, {
      get: (_, k) => app.design[k],
      set: (_, k, v) => { app.design[k] = v; return true; },
    });
    this.buildCar();
    this.buildPaint();
    this.buildParts();
    this.buildAdjust();
    this.buildStickers();
    this.buildWheels();
    this.buildShape();
    this.buildScene();
    this.buildPhotos();
    this.buildDesign();
    if (device.compact) this.gui.domElement.classList.add('hidden-sheet');
    // Cualquier coche nuevo (base, cargar, deshacer) actualiza el panel.
    app.events.on('car:built', () => this.refresh(true));
    app.events.on('parts:changed', () => this.fillAdjust());
    // Tocar una pieza o una pegatina en el coche la abre aquí.
    app.events.on('part:picked', (slot) => {
      this.adjustSlot = slot;
      this.fillAdjust();
      this.focus(this.adjustFolder);
      toast(`Ajustando: ${SLOTS[slot].nombre.toLowerCase()}`);
    });
    app.events.on('sticker:picked', (i) => {
      this.stickerIndex = i;
      this.fillStickers();
      this.focus(this.stickerFolder);
    });
    app.events.on('stickers:changed', () => this.fillStickers());
  }

  /** Abre una sección (y el panel en móvil) y la deja a la vista. */
  focus(folder) {
    if (folder.domElement.style.display === 'none') this.showSections(null, false);
    this.gui.domElement.classList.remove('hidden-sheet');
    folder.open();
    folder.domElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  toggleSheet() {
    this.showSections(null, false);
    this.gui.domElement.classList.toggle('hidden-sheet');
  }

  isSheetHidden() {
    return this.gui.domElement.classList.contains('hidden-sheet');
  }

  hideSheet() {
    this.gui.domElement.classList.add('hidden-sheet');
  }

  /**
   * Enseña solo las secciones con esos títulos (null: todas) y abre el
   * panel. Lo usan las pestañas del móvil (ui/MobileTabs.js).
   */
  showSections(titulos, abrir = true) {
    for (const f of this.gui.folders) {
      const ver = !titulos || titulos.includes(f._title);
      f.domElement.style.display = ver ? '' : 'none';
      if (titulos && ver) f.open();
    }
    if (abrir) {
      this.gui.domElement.classList.remove('hidden-sheet');
      this.gui.domElement.scrollTop = 0;
    }
  }

  /** Actualiza los controles; con rebuild, rehace las piezas (dependen de la base). */
  refresh(rebuild = false) {
    if (rebuild) {
      this.fillParts();
      this.fillAdjust();
      this.fillStickers();
    }
    this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }

  /** Cambia un ajuste del diseño, aplica el aspecto y lo registra. */
  look() {
    this.app.applyLook();
    this.app.changed();
  }

}

const SECCIONES = [cocheSection, pinturaSection, piezasSection, pegatinasSection, ruedasSection, formaSection, escenaSection, guardarSection];
Object.assign(Panel.prototype, ...SECCIONES);
