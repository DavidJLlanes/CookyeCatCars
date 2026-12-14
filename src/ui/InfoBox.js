// Recuadro de ayuda contextual (abajo a la izquierda).

const MODE = { translate: 'mover (W)', rotate: 'girar (E)', scale: 'escalar (R)' };

export class InfoBox {
  constructor(app, el) {
    this.app = app;
    this.el = el;
    app.events.on('selection:changed', (s) => this.show(s));
    app.events.on('brush:changed', () => this.show({ kind: null }));
    app.events.on('decal:placing', (inst) => {
      if (inst) this.el.innerHTML = `<b>${inst.def.nombre}</b><br>Haz clic en la carrocería para colocarlo. Esc cancela.`;
      else this.show({ kind: null });
    });
    this.show({ kind: null });
  }

  show({ kind, object }) {
    const sim = this.app.design.simetria;
    if (kind === 'handle') {
      const h = object.userData.handle;
      this.el.innerHTML = `<b>${h.nombre}</b><br>Arrastra las flechas para deformar esta zona.`
        + (h.mirror && sim ? '<br>El lado opuesto se mueve en espejo.' : '');
    } else if (kind === 'part') {
      const p = object.userData.part;
      this.el.innerHTML = `<b>${p.def.nombre}</b> · modo: ${MODE[this.app.selection.mode]}<br>`
        + 'W mover · E girar · R escalar · Supr eliminar'
        + (p.twin && sim ? '<br>La pieza gemela se ajusta en espejo.' : '');
    } else if (kind === 'decal') {
      const d = object.userData.decal;
      this.el.innerHTML = `<b>${d.def.nombre}</b><br>Ajusta tamaño, giro y colores en el panel, o usa «Recolocar con un clic».<br>Supr elimina.`;
    } else if (this.app.brush?.active) {
      this.el.innerHTML = '<b>Pincel de escultura</b><br>Arrastra sobre la carrocería para modelarla. '
        + '[ y ] cambian el tamaño, B sale del pincel.<br>Arrastra fuera del coche para girar la cámara.';
    } else {
      this.el.innerHTML = 'Haz clic en un punto azul para deformar la carrocería, o en una pieza para ajustarla.<br>'
        + 'Añade piezas desde el panel. Arrastra el fondo para girar la cámara.';
    }
  }
}
