import { serialize } from '../../io/design.js';
import { exportGLB, exportSTL } from '../../io/export.js';
import { misDisenos, exportBackup, importBackup } from '../../io/myDesigns.js';
import { shareLink, copyToClipboard } from '../../io/share.js';
import { download, pickTextFile, slug } from '../../io/files.js';
import { toast } from '../Toast.js';

// Sección «Guardar y compartir»: Mis diseños, copias, enlaces y exportar.
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const guardarSection = {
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
  },
};
