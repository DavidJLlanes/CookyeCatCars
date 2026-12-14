import GUI from 'lil-gui';
import { BASES } from '../bases/index.js';
import { SLOTS, GROUPS } from '../parts/index.js';
import { LLANTAS, NEUMATICOS } from '../car/wheels.js';
import { ACABADOS, LUNAS } from '../car/materials.js';
import { PALETTE } from '../car/paints.js';
import { DIBUJOS } from '../car/patterns.js';
import { PEGATINAS, readImage } from '../car/stickers.js';
import { PLANTILLAS } from '../car/templates.js';
import { ENVIRONMENTS } from '../core/environments.js';
import { ESCENARIOS, HORAS } from '../scenes/index.js';
import { VIEWS } from '../core/Viewport.js';
import { device } from '../core/device.js';
import { serialize } from '../io/design.js';
import { exportGLB, exportSTL, photo, PHOTO } from '../io/export.js';
import { misDisenos, exportBackup, importBackup } from '../io/myDesigns.js';
import { shareLink, copyToClipboard } from '../io/share.js';
import { download, pickTextFile, slug } from '../io/files.js';
import { toast } from './Toast.js';
import { sound } from '../core/sound.js';

/** { nombre visible: clave } a partir de un catálogo { clave: { nombre } }. */
const options = (catalog) => Object.fromEntries(Object.entries(catalog).map(([k, v]) => [v.nombre, k]));


// Panel lateral. Cada sección se crea en su propia función; para añadir una
// sección nueva basta con otra función build…() y su llamada en el constructor.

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
    this.gui.domElement.classList.remove('hidden-sheet');
    folder.open();
    folder.domElement.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  toggleSheet() {
    this.gui.domElement.classList.toggle('hidden-sheet');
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

  buildCar() {
    const { app } = this;
    const f = this.gui.addFolder('Coche');
    f.add(this.proxy, 'base', options(BASES)).name('Base').onChange((id) => {
      app.setBase(id);
      this.refresh(true);
    });
    f.add({ azar: () => { app.randomize(); toast(`🎲 ${app.design.nombre}`); } }, 'azar').name('🎲 Diseño al azar (misma base)');
    const tpl = { plantilla: '' };
    f.add(tpl, 'plantilla', { 'Elige un estilo…': '', ...options(PLANTILLAS) }).name('Plantilla de estilo').onChange((k) => {
      if (!k) return;
      app.applyTemplate(k);
      toast(`Estilo ${PLANTILLAS[k].nombre} aplicado`);
      tpl.plantilla = '';
      this.refresh();
    });
    f.add({ drive: () => app.startDrive() }, 'drive').name('🏁 Conducir');
  }

  buildPaint() {
    const { app } = this;
    const f = this.gui.addFolder('Pintura');
    const proxy = this.proxy;
    const swatch = { paleta: 'Personalizado' };
    f.add(swatch, 'paleta', Object.keys(PALETTE)).name('Paleta').onChange((name) => {
      if (!PALETTE[name]) return;
      app.design.color = PALETTE[name];
      this.refresh();
      this.look();
    });
    f.addColor(proxy, 'color').name('Carrocería').onChange(() => this.look());
    f.add(proxy, 'acabado', options(ACABADOS)).name('Acabado').onChange(() => this.look());
    f.add(proxy, 'techoBicolor').name('Techo bicolor').onChange(() => this.look());
    f.addColor(proxy, 'colorTecho').name('Color del techo').onChange(() => this.look());
    f.addColor(proxy, 'colorDetalles').name('Plásticos').onChange(() => this.look());
    f.addColor(proxy, 'colorVinilo').name('Vinilos').onChange(() => this.look());
    f.add(proxy, 'dibujo', options(DIBUJOS)).name('Dibujo de la pintura').onChange(() => this.look());
    f.addColor(proxy, 'colorDibujo').name('Color del dibujo').onChange(() => this.look());
    f.add(proxy, 'escalaDibujo', 0.4, 3, 0.05).name('Tamaño del dibujo').onChange(() => this.look());
    f.add(proxy, 'lunas', options(LUNAS)).name('Lunas').onChange(() => this.look());
    f.add(proxy, 'aletasPropias').name('Aletas en otro color').onChange(() => this.look());
    f.addColor(proxy, 'colorAletas').name('Color de aletas').onChange(() => this.look());
    f.add(proxy, 'paragolpesPropios').name('Paragolpes en otro color').onChange(() => this.look());
    f.addColor(proxy, 'colorParagolpes').name('Color de paragolpes').onChange(() => this.look());
    f.add(proxy, 'numero', 0, 99, 1).name('Número del dorsal').onChange((v) => {
      app.car.design.numero = v;
      app.car.update();
    }).onFinishChange(() => app.changed());
    f.close();
  }

  buildParts() {
    this.partsFolder = this.gui.addFolder('Piezas');
    this.fillParts();
  }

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
  }

  buildAdjust() {
    this.adjustFolder = this.gui.addFolder('Ajustar pieza');
    this.adjustFolder.close();
    this.fillAdjust();
  }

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
  }

  buildStickers() {
    this.stickerFolder = this.gui.addFolder('Pegatinas');
    this.stickerFolder.close();
    this.stickerIndex = -1;
    this.fillStickers();
  }

  /**
   * Pegatinas libres. Los controles editan la elegida o, si no hay ninguna
   * elegida, la plantilla de la próxima que se coloque.
   */
  fillStickers() {
    const { app } = this;
    const f = this.stickerFolder;
    if (!f) return;
    [...f.controllers].forEach((c) => c.destroy());
    const list = app.design.pegatinas ?? [];
    if (this.stickerIndex >= list.length) this.stickerIndex = -1;
    const i = this.stickerIndex;
    const tiposNombre = Object.fromEntries(Object.entries(PEGATINAS).map(([k, v]) => [v.nombre, k]));
    const opts = { 'Nueva pegatina': -1 };
    list.forEach((p, k) => { opts[`${k + 1}. ${PEGATINAS[p.tipo]?.nombre ?? p.tipo}${p.tipo === 'texto' || p.tipo === 'numero' ? ` «${p.texto}»` : ''}`] = k; });
    f.add(this, 'stickerIndex', opts).name('Elegida').onChange(() => this.fillStickers());
    const src = i < 0 ? app.stickerTemplate : list[i];
    const v = { ...src, grados: Math.round(((src.giro ?? 0) * 180) / Math.PI) };
    const set = (k, val, final = true) => {
      if (i < 0) { app.stickerTemplate[k] = val; return; }
      app.design.pegatinas[i] = { ...app.design.pegatinas[i], [k]: val };
      app.car.updateStickers();
      if (final) app.setStickers([...app.design.pegatinas]);
    };
    f.add(v, 'tipo', tiposNombre).name('Tipo').onChange((t) => set('tipo', t));
    f.add(v, 'texto').name('Texto o número').onFinishChange((t) => set('texto', t));
    f.addColor(v, 'color').name('Color').onChange((c) => set('color', c, false)).onFinishChange((c) => set('color', c));
    f.add(v, 'tam', 0.1, 1.2, 0.01).name('Tamaño').onChange((t) => set('tam', t, false)).onFinishChange((t) => set('tam', t));
    f.add(v, 'grados', -180, 180, 1).name('Giro').onChange((g) => set('giro', (g * Math.PI) / 180, false)).onFinishChange((g) => set('giro', (g * Math.PI) / 180));
    f.add(v, 'espejo').name('En los dos lados').onChange((e) => set('espejo', e));
    f.add({ img: () => this.pickStickerImage(set) }, 'img').name('🖼 Subir imagen propia…');
    f.add({ put: () => app.picker.setMode('pegatina') }, 'put').name('➕ Colocar: toca el coche');
    if (i >= 0) {
      f.add({ del: () => { app.removeSticker(i); this.stickerIndex = -1; this.fillStickers(); } }, 'del').name('🗑 Quitar la elegida');
    }
    if (list.length) f.add({ all: () => { app.setStickers([]); this.stickerIndex = -1; } }, 'all').name('Quitar todas');
  }

  /** Elige una imagen del dispositivo y la convierte en pegatina. */
  pickStickerImage(set) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const { img, asp } = await readImage(file);
        set('img', img, false); set('asp', asp, false); set('tipo', 'imagen');
        this.fillStickers();
        toast(this.stickerIndex < 0 ? 'Imagen lista: toca «Colocar» y luego el coche' : 'Imagen cambiada');
      } catch {
        toast('No se pudo leer esa imagen');
      }
    };
    input.click();
  }

  buildWheels() {
    const { app } = this;
    const p = this.proxy;
    const f = this.gui.addFolder('Ruedas y suspensión');
    const wheels = () => { app.car.setWheels(app.design.llantas, app.design.neumaticos); app.changed(); };
    f.add(p, 'llantas', options(LLANTAS)).name('Llantas').onChange(wheels);
    f.add(p, 'neumaticos', options(NEUMATICOS)).name('Neumáticos').onChange(wheels);
    f.addColor(p, 'colorLlantas').name('Color de llantas').onChange(() => this.look());
    f.add(p, 'suspension', -0.08, 0.25, 0.01).name('Altura').onChange((v) => app.car.setSuspension(v)).onFinishChange(() => app.changed());
    const stance = () => app.car.setStance(app.design.giroRuedas, app.design.inclinacion);
    f.add(p, 'giroRuedas', -30, 30, 1).name('Giro de las ruedas').onChange(stance).onFinishChange(() => app.changed());
    f.add(p, 'inclinacion', -3, 3, 0.1).name('Inclinación (morro)').onChange(stance).onFinishChange(() => app.changed());
    f.close();
  }

  buildShape() {
    const { app } = this;
    const f = this.gui.addFolder('Forma');
    f.add(this.proxy, 'verPuntos').name('Ver puntos (P)').onChange((on) => app.handles.setVisible(on));
    f.add(this.proxy, 'simetria').name('Simetría').onChange(() => app.handles.rebuild());
    f.add({ sym: () => { app.car.symmetrize(); app.handles.sync(); app.changed(); toast('Los dos lados vuelven a ser iguales'); } }, 'sym').name('Igualar los dos lados');
    f.add(this.proxy, 'suavizado').name('Suavizado').onChange(() => this.look());
    f.add({ reset: () => app.resetShape() }, 'reset').name('Restablecer forma');
    f.close();
  }

  buildScene() {
    const { app } = this;
    const f = this.gui.addFolder('Escena');
    f.add(this.proxy, 'escenario', options(ESCENARIOS)).name('Escenario').onChange((k) => {
      // Cada escenario trae la luz que mejor le va; luego se puede cambiar.
      if (ESCENARIOS[k]?.entorno) this.proxy.entorno = ESCENARIOS[k].entorno;
      this.look();
      this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
    });
    f.add(this.proxy, 'hora', options(HORAS)).name('Hora del día').onChange(() => this.look());
    f.add(this.proxy, 'entorno', options(ENVIRONMENTS)).name('Luz y reflejos').onChange(() => this.look());
    f.add(this.proxy, 'verRejilla').name('Rejilla').onChange(() => app.applyLook());
    f.add(this.proxy, 'plataforma').name('Plataforma de escaparate').onChange(() => app.applyLook());
    f.add(this.proxy, 'girar').name('Girar alrededor').onChange(() => app.applyLook());
    f.add(this.proxy, 'lucesColor').name('Focos de colores').onChange(() => app.applyLook());
    const snd = { on: !sound.muted };
    f.add(snd, 'on').name('Sonido').onChange((on) => { sound.setMuted(!on); if (on) sound.click(); });
    Object.entries(VIEWS).forEach(([k, v], i) => {
      f.add({ go: () => app.viewport.setView(k) }, 'go').name(`Vista ${v.nombre.toLowerCase()} (${i + 1})`);
    });
    f.close();
  }

  buildPhotos() {
    const f = this.gui.addFolder('Fotos');
    const views = { 'Como se ve ahora': 'actual', ...Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [v.nombre, k])) };
    f.add(PHOTO, 'encuadre', views).name('Encuadre');
    f.add(PHOTO, 'transparente').name('Fondo transparente');
    f.add(PHOTO, 'marco').name('Marco con el nombre');
    f.add(PHOTO, 'escala', { Normal: 1, Grande: 2, 'Muy grande': 4 }).name('Tamaño');
    f.add({ go: () => photo(this.app).then(() => toast('Foto guardada')) }, 'go').name('📷 Hacer foto');
    f.add({ card: () => import('../io/card.js').then(({ collectorCard }) => collectorCard(this.app)).then((r) => toast(`🃏 Tarjeta ${r.rareza.toLowerCase()} guardada`)) }, 'card').name('🃏 Tarjeta de coleccionista');
    f.close();
  }

  buildDesign() {
    const { app } = this;
    const f = this.gui.addFolder('Guardar y compartir');
    f.add(this.proxy, 'nombre').name('Nombre').onFinishChange(() => app.changed());

    const lib = { elegido: '' };
    f.add({ save: () => {
      const n = app.design.nombre || 'Sin nombre';
      misDisenos.save(n, serialize(app));
      refreshList();
      toast(`Guardado «${n}» en Mis diseños`);
    } }, 'save').name('💾 Guardar en Mis diseños');
    let cList = null;
    let cLoad = null;
    const refreshList = () => {
      const names = misDisenos.list();
      lib.elegido = names.includes(lib.elegido) ? lib.elegido : (names[0] ?? '');
      cList?.destroy();
      cList = f.add(lib, 'elegido', names.length ? names : ['(vacío)']).name('Mis diseños');
      if (cLoad) cLoad.domElement.before(cList.domElement);
    };
    cLoad = f.add({ load: () => {
      const data = misDisenos.get(lib.elegido);
      if (data && app.load(data)) { app.changed(); toast(`Cargado «${lib.elegido}»`); }
    } }, 'load').name('Abrir');
    f.add({ del: () => {
      if (!misDisenos.get(lib.elegido)) return;
      misDisenos.remove(lib.elegido);
      toast(`Borrado «${lib.elegido}»`);
      refreshList();
    } }, 'del').name('Borrar de Mis diseños');
    refreshList();
    f.add({ garage: () => app.openGarage() }, 'garage').name('🅿️ Ver mi garaje 3D (G)');
    f.add({ backup: () => {
      const n = exportBackup(app);
      toast(`Copia guardada: ${n} ${n === 1 ? 'diseño' : 'diseños'} y el abierto`);
    } }, 'backup').name('📦 Copia de todos mis diseños');
    f.add({ restore: async () => {
      try {
        const n = importBackup(await pickTextFile());
        if (n < 0) return toast('Ese archivo no es una copia de CookyeCat Cars');
        refreshList();
        toast(n ? `Recuperados ${n} ${n === 1 ? 'diseño' : 'diseños'} en Mis diseños` : 'Ya tenías todos esos diseños');
      } catch {
        toast('No se pudo leer el archivo');
      }
    } }, 'restore').name('📥 Recuperar una copia');

    f.add({ share: async () => {
      const link = await shareLink(serialize(app));
      const ok = await copyToClipboard(link);
      toast(ok ? 'Enlace copiado al portapapeles' : 'No se pudo copiar: el enlace está en la barra de direcciones');
      if (!ok) history.replaceState(null, '', link);
    } }, 'share').name('🔗 Copiar enlace para compartir');
    f.add({ gal: () => app.openGallery() }, 'gal').name('🌍 Galería online');
    f.add({ exp: () => download(JSON.stringify(serialize(app), null, 2), `${slug(app.design.nombre)}.json`, 'application/json') }, 'exp').name('Exportar diseño (.json)');
    f.add({ imp: async () => {
      try {
        const data = JSON.parse(await pickTextFile());
        const ok = app.load(data);
        if (ok) app.changed();
        toast(ok ? 'Diseño importado' : 'El archivo no es un diseño válido');
      } catch {
        toast('No se pudo leer el archivo');
      }
    } }, 'imp').name('Importar diseño (.json)');
    f.add({ glb: () => exportGLB(app).then(() => toast('Modelo GLB exportado')) }, 'glb').name('Exportar modelo 3D (.glb)');
    f.add({ stl: () => exportSTL(app).then(() => toast('Modelo STL exportado')) }, 'stl').name('Exportar para impresión 3D (.stl)');
    f.add({ reset: () => { app.newDesign(); toast('Diseño nuevo'); } }, 'reset').name('Nuevo diseño');
    f.close();
  }
}
