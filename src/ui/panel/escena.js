import { ENVIRONMENTS } from '../../core/environments.js';
import { ESCENARIOS, HORAS } from '../../scenes/index.js';
import { VIEWS } from '../../core/Viewport.js';
import { device } from '../../core/device.js';
import { CALIDADES, savedQuality, saveQuality } from '../../core/quality.js';
import { photo, PHOTO } from '../../io/export.js';
import { toast } from '../Toast.js';
import { sound } from '../../core/sound.js';
import { options } from './util.js';

// Secciones «Escena» y «Fotos».
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const escenaSection = {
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
    const cal = { calidad: savedQuality() };
    f.add(cal, 'calidad', options(CALIDADES)).name('Calidad de imagen').onChange((q) => {
      saveQuality(q);
      app.viewport.setQuality(q === 'auto' ? (device.mobile ? 'media' : 'alta') : q);
    });
    const snd = { on: !sound.muted };
    f.add(snd, 'on').name('Sonido').onChange((on) => { sound.setMuted(!on); if (on) sound.click(); });
    Object.entries(VIEWS).forEach(([k, v], i) => {
      f.add({ go: () => app.viewport.setView(k) }, 'go').name(`Vista ${v.nombre.toLowerCase()} (${i + 1})`);
    });
    f.close();
  },

  buildPhotos() {
    const f = this.gui.addFolder('Fotos');
    const views = { 'Como se ve ahora': 'actual', ...Object.fromEntries(Object.entries(VIEWS).map(([k, v]) => [v.nombre, k])) };
    f.add(PHOTO, 'encuadre', views).name('Encuadre');
    f.add({ ar: () => import('../../ar/AR.js').then(({ openAR }) => openAR(this.app)).catch(() => toast('No se pudo abrir la realidad aumentada')) }, 'ar').name('📱 Ver en tu salón (realidad aumentada)');
    f.add(PHOTO, 'transparente').name('Fondo transparente');
    f.add(PHOTO, 'marco').name('Marco con el nombre');
    f.add(PHOTO, 'escala', { Normal: 1, Grande: 2, 'Muy grande': 4 }).name('Tamaño');
    f.add({ go: () => photo(this.app).then(() => toast('Foto guardada')) }, 'go').name('📷 Hacer foto');
    f.add({ card: () => import('../../io/card.js').then(({ collectorCard }) => collectorCard(this.app)).then((r) => toast(`🃏 Tarjeta ${r.rareza.toLowerCase()} guardada`)) }, 'card').name('🃏 Tarjeta de coleccionista');
    f.close();
  },
};
