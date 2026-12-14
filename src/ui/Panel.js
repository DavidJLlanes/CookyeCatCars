import GUI from 'lil-gui';
import { BASES, baseFor } from '../model/bases/index.js';
import { STYLES } from '../model/style.js';
import { RIM_STYLES } from '../model/wheels.js';
import { PAINT_FINISHES, PALETTE, GLASS_TINTS, TRIM_OPTIONS, LIGHT_TINTS } from '../model/paints.js';
import { ENVIRONMENTS } from '../core/environments.js';
import { VIEWS } from '../core/Viewport.js';
import { device } from '../core/device.js';
import { TOOLS } from '../editor/SculptBrush.js';
import { DECALS } from '../decals/catalog.js';
import { shrinkImage } from '../decals/textures.js';
import { PARTS } from '../parts/catalog.js';
import { HEADLIGHTS, TAILLIGHTS } from '../model/details/lamps.js';
import { capture } from '../render/capture.js';
import { serialize } from '../io/designStore.js';
import { saveDesign, listDesigns, getDesign, deleteDesign } from '../io/library.js';
import { shareLink, copyToClipboard } from '../io/share.js';
import { download, pickTextFile, slug } from '../io/files.js';
import { exportGLB, exportSTL } from '../io/modelExport.js';
import { RenderOverlay } from './RenderOverlay.js';
import { toast } from './Toast.js';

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
    this.buildBrush();
    this.buildProportions();
    this.buildView();
    this.buildParts();
    this.buildSelectedPart();
    this.buildDecals();
    this.buildSelectedDecal();
    this.buildDesign();
    this.buildRender();
    // En pantallas estrechas el panel empieza oculto y se abre desde la barra.
    if (device.compact) this.gui.domElement.classList.add('hidden-sheet');
  }

  toggleSheet() {
    this.gui.domElement.classList.toggle('hidden-sheet');
  }

  refresh() {
    this.gui.controllersRecursive().forEach((c) => c.updateDisplay());
  }

  buildBrush() {
    const { app } = this;
    const brush = app.brush;
    const f = this.gui.addFolder('Pincel de escultura');
    const state = { activo: brush.active };
    const cActive = f.add(state, 'activo').name('Activar (B)').onChange((v) => brush.setActive(v));
    f.add(brush, 'tool', options(TOOLS)).name('Herramienta');
    const cSize = f.add(brush, 'size', 0.05, 1.5, 0.01).name('Tamaño ([ y ])');
    f.add(brush, 'strength', 0.05, 1, 0.05).name('Fuerza');
    f.add({ clear: () => {
      app.car.deformer.sculpt.fill(0);
      app.updateCar();
    } }, 'clear').name('Quitar escultura');
    app.events.on('brush:changed', () => {
      state.activo = brush.active;
      cActive.updateDisplay();
      cSize.updateDisplay();
    });
    f.close();
  }

  buildView() {
    const { app } = this;
    const f = this.gui.addFolder('Vista');
    Object.entries(VIEWS).forEach(([k, v], i) => {
      f.add({ go: () => app.viewport.setView(k) }, 'go').name(`${v.nombre} (${i + 1})`);
    });
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey || e.altKey) return;
      const keys = Object.keys(VIEWS);
      const n = Number(e.key);
      if (n >= 1 && n <= keys.length) app.viewport.setView(keys[n - 1]);
    });
    f.close();
  }

  buildCar() {
    const { app } = this;
    const d = app.design;
    const f = this.gui.addFolder('Coche');
    const styleOptions = Object.fromEntries(Object.entries(STYLES).map(([k, v]) => [v.nombre, k]));
    f.add(d, 'estilo', styleOptions).name('Estilo').onChange((id) => {
      app.setStyle(id);
      this.refresh();
    });
    const baseOptions = Object.fromEntries(Object.values(BASES).map((b) => [b.nombre, b.id]));
    f.add(d, 'base', baseOptions).name('Base').onChange((id) => {
      d.color = baseFor(id, d.estilo).color;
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
    const lampOptions = (cat) => ({ 'Según la base': 'base', ...Object.fromEntries(Object.entries(cat).map(([k, v]) => [v.nombre, k])) });
    f.add(d, 'estiloFaros', lampOptions(HEADLIGHTS)).name('Estilo de faros').onChange(() => app.applyLampStyles());
    f.add(d, 'estiloPilotos', lampOptions(TAILLIGHTS)).name('Estilo de pilotos').onChange(() => app.applyLampStyles());
    f.add(d, 'faros', options(LIGHT_TINTS)).name('Tono de faros').onChange(look);
    f.add(d, 'llantas', options(RIM_STYLES)).name('Llantas').onChange((s) => { app.car.setRimStyle(s); app.events.emit('design:changed'); });
    f.addColor(d, 'colorLlantas').name('Color llantas').onChange(look);
    f.addColor(d, 'colorPinzas').name('Pinzas de freno').onChange(look);
    f.close();
  }

  buildScene() {
    const { app } = this;
    const f = this.gui.addFolder('Escena');
    f.add(app.design, 'entorno', options(ENVIRONMENTS)).name('Entorno').onChange(() => app.applyLook());
    f.add(app.design, 'verRejilla').name('Rejilla de medida').onChange((v) => { app.viewport.grid.visible = v; });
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
    f.close();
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

  buildDecals() {
    const { app } = this;
    const f = this.gui.addFolder('Vinilos');
    const state = { vinilo: DECALS[0].id };
    const selectDecal = (inst) => {
      const prov = app.selection.providers.find((p) => p.kind === 'decal');
      if (inst?.meshes[0]) app.selection.select(prov, inst.meshes[0]);
    };
    f.add(state, 'vinilo', Object.fromEntries(DECALS.filter((d) => d.id !== 'imagen').map((d) => [d.nombre, d.id]))).name('Vinilo');
    f.add({ add: () => selectDecal(app.decals.add(state.vinilo)) }, 'add').name('➕ Añadir vinilo');
    f.add({ upload: () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = async () => {
        const file = input.files?.[0];
        if (!file) return;
        try {
          const { url, aspecto } = await shrinkImage(file).then((r) => ({ url: r.url, aspecto: r.aspect }));
          const inst = app.decals.add('imagen', { imagen: url, aspecto });
          selectDecal(inst);
          app.decals.startPlacing(inst);
        } catch {
          toast('No se pudo leer la imagen');
        }
      };
      input.click();
    } }, 'upload').name('🖼 Subir imagen propia');
    f.add({ clear: () => app.decals.clear() }, 'clear').name('Quitar todos los vinilos');
    app.events.on('decal:placed', (inst) => selectDecal(inst));
    f.close();
  }

  buildSelectedDecal() {
    const { app } = this;
    const f = this.gui.addFolder('Vinilo seleccionado');
    let current = null;
    const st = { color: '#ffffff', color2: '#000000', texto: '', ancho: 1, alto: 1, giro: 0, opacidad: 1, simetrico: false };
    const apply = (texture) => {
      if (!current) return;
      Object.assign(current, { color: st.color, color2: st.color2, texto: st.texto, giro: st.giro, opacidad: st.opacidad, simetrico: st.simetrico });
      current.tamano = [st.ancho, st.alto];
      app.decals.update(current, { texture });
    };
    const c = {
      color: f.addColor(st, 'color').name('Color').onChange(() => apply(true)),
      color2: f.addColor(st, 'color2').name('Color 2').onChange(() => apply(true)),
      texto: f.add(st, 'texto').name('Texto / número').onFinishChange(() => apply(true)),
      ancho: f.add(st, 'ancho', 0.05, 3, 0.01).name('Ancho (m)').onChange(() => apply(false)),
      alto: f.add(st, 'alto', 0.02, 2, 0.01).name('Alto (m)').onChange(() => apply(false)),
      giro: f.add(st, 'giro', -180, 180, 1).name('Giro (°)').onChange(() => apply(false)),
      opacidad: f.add(st, 'opacidad', 0.1, 1, 0.05).name('Opacidad').onChange(() => apply(false)),
      simetrico: f.add(st, 'simetrico').name('En los dos lados').onChange(() => apply(false)),
    };
    f.add({ place: () => current && app.decals.startPlacing(current) }, 'place').name('📍 Recolocar con un clic');
    f.add({ del: () => current && app.decals.remove(current) }, 'del').name('🗑 Eliminar');
    f.hide();

    app.events.on('selection:changed', ({ kind, object }) => {
      current = kind === 'decal' ? object.userData.decal : null;
      if (!current) { f.hide(); return; }
      const p = current.def.proyeccion;
      Object.assign(st, {
        color: current.color, color2: current.color2, texto: current.texto,
        ancho: current.tamano[0], alto: current.tamano[1], giro: current.giro,
        opacidad: current.opacidad, simetrico: current.simetrico,
      });
      c.texto.show(['texto', 'dorsal'].includes(current.def.dibujo));
      c.color.show(current.def.dibujo !== 'imagen');
      c.color2.show(current.def.dibujo !== 'imagen');
      c.ancho.show(p !== 'franjaLado');
      c.alto.show(p !== 'franjaTop' && current.def.dibujo !== 'imagen');
      c.simetrico.show(p !== 'franjaTop');
      Object.values(c).forEach((ctl) => ctl.updateDisplay());
      f.title(`Vinilo: ${current.def.nombre}`);
      f.show();
    });
  }

  buildDesign() {
    const { app } = this;
    const d = app.design;
    const f = this.gui.addFolder('Guardar y compartir');
    f.add(d, 'nombre').name('Nombre');

    const lib = { elegido: '' };
    const save = () => {
      saveDesign(d.nombre || 'Sin nombre', serialize(app));
      refreshList();
      toast(`Guardado «${d.nombre}» en Mis diseños`);
    };
    f.add({ save }, 'save').name('💾 Guardar en Mis diseños');
    let cList = null;
    let cLoad = null;
    const refreshList = () => {
      const names = listDesigns();
      lib.elegido = names.includes(lib.elegido) ? lib.elegido : (names[0] ?? '');
      cList?.destroy();
      cList = f.add(lib, 'elegido', names.length ? names : ['(vacío)']).name('Mis diseños');
      // lil-gui añade el control al final: se recoloca encima de «Abrir».
      if (cLoad) cLoad.domElement.before(cList.domElement);
    };
    cLoad = f.add({ load: () => {
      const data = getDesign(lib.elegido);
      if (data && app.load(data)) toast(`Cargado «${lib.elegido}»`);
    } }, 'load').name('Abrir');
    f.add({ del: () => {
      if (!getDesign(lib.elegido)) return;
      deleteDesign(lib.elegido);
      toast(`Borrado «${lib.elegido}»`);
      refreshList();
    } }, 'del').name('Borrar de Mis diseños');
    refreshList();

    f.add({ share: async () => {
      const link = await shareLink(serialize(app));
      const ok = await copyToClipboard(link);
      toast(ok ? 'Enlace copiado al portapapeles' : 'No se pudo copiar: el enlace está en la barra de direcciones');
      if (!ok) history.replaceState(null, '', link);
    } }, 'share').name('🔗 Copiar enlace para compartir');
    f.add({ exp: () => download(JSON.stringify(serialize(app), null, 2), `${slug(d.nombre)}.json`, 'application/json') }, 'exp').name('Exportar diseño (.json)');
    f.add({ imp: async () => {
      try {
        const data = JSON.parse(await pickTextFile());
        toast(app.load(data) ? 'Diseño importado' : 'El archivo no es un diseño válido');
      } catch {
        toast('No se pudo leer el archivo');
      }
    } }, 'imp').name('Importar diseño (.json)');
    f.add({ glb: () => exportGLB(app).then(() => toast('Modelo GLB exportado')) }, 'glb').name('Exportar modelo 3D (.glb)');
    f.add({ stl: () => { exportSTL(app); toast('Modelo STL exportado'); } }, 'stl').name('Exportar para impresión 3D (.stl)');
    f.add({ reset: () => { app.newDesign(); toast('Diseño nuevo'); } }, 'reset').name('Nuevo diseño');
    f.close();
  }

  buildRender() {
    const { app } = this;
    const f = this.gui.addFolder('Imagen y render');
    const opts = { calidad: 256, resolucion: 1 };
    f.add({ shot: () => capture(app) }, 'shot').name('📷 Captura rápida (PNG)');
    f.add(opts, 'calidad', { 'Borrador (64)': 64, 'Media (256)': 256, 'Alta (1024)': 1024, 'Máxima (4096)': 4096 }).name('Calidad del render');
    f.add(opts, 'resolucion', { Pantalla: 1, 'x1,5': 1.5, x2: 2 }).name('Resolución');
    f.add({ go: () => this.renderOverlay.open({ samples: opts.calidad, scale: opts.resolucion }) }, 'go').name('✨ Render final');
    this.renderOverlay = new RenderOverlay(app);
  }
}
