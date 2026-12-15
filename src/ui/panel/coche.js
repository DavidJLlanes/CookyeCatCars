import { BASES } from '../../bases/index.js';
import { PLANTILLAS } from '../../car/templates.js';
import { toast } from '../Toast.js';
import { options } from './util.js';

// Sección «Coche»: base, diseño al azar, plantillas y conducir.
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const cocheSection = {
  buildCar() {
    const { app } = this;
    const f = this.gui.addFolder('Coche');
    f.add(this.proxy, 'base', options(BASES)).name('Base').onChange((id) => {
      app.setBase(id);
      this.refresh(true);
    });
    f.add({ sin: () => { app.stripExtras(); toast('Coche sin añadidos (puedes deshacer)'); } }, 'sin').name('🧹 Quitar todos los añadidos');
    f.add({ orig: () => { app.restoreOriginal(); toast('Coche restaurado de fábrica (puedes deshacer)'); } }, 'orig').name('↺ Restaurar original');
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
  },
};
