import { toast } from '../Toast.js';

// Sección «Forma»: puntos, simetría y suavizado.
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const formaSection = {
  buildShape() {
    const { app } = this;
    const f = this.gui.addFolder('Forma');
    f.add(this.proxy, 'verPuntos').name('Ver puntos (P)').onChange((on) => app.handles.setVisible(on));
    f.add(this.proxy, 'simetria').name('Simetría').onChange(() => app.handles.rebuild());
    f.add({ sym: () => { app.car.symmetrize(); app.handles.sync(); app.changed(); toast('Los dos lados vuelven a ser iguales'); } }, 'sym').name('Igualar los dos lados');
    f.add(this.proxy, 'suavizado').name('Suavizado').onChange(() => this.look());
    f.add({ reset: () => app.resetShape() }, 'reset').name('Restablecer forma');
    f.close();
  },
};
