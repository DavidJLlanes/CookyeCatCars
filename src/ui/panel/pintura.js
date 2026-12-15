import { ACABADOS, LUNAS } from '../../car/materials.js';
import { PALETTE } from '../../car/paints.js';
import { DIBUJOS } from '../../car/patterns.js';
import { harmonize } from '../../car/harmony.js';
import { toast } from '../Toast.js';
import { options } from './util.js';

// Sección «Pintura»: colores, acabado, vinilos, dibujos y colores que combinan.
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const pinturaSection = {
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
    let esquema = 0;
    f.add({ armonia: () => {
      const { nombre, ...colores } = harmonize(app.design.color, esquema++);
      Object.assign(app.design, colores);
      this.look();
      this.refresh();
      toast(`🎨 ${nombre}`);
    } }, 'armonia').name('🎨 Colores que combinan (toca otra vez para otro)');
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
  },
};
