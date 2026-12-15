import { LLANTAS, NEUMATICOS } from '../../car/wheels.js';
import { options } from './util.js';

// Sección «Ruedas y suspensión».
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const ruedasSection = {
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
  },
};
