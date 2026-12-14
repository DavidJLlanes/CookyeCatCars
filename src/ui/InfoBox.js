// Recuadro de ayuda contextual (abajo a la izquierda).

const NOMBRES = {
  bajos: 'Bajos', carroceria: 'Carrocería', cabina: 'Cabina',
  aletaDelantera: 'Aleta delantera', aletaTrasera: 'Aleta trasera',
  paragolpesDelantero: 'Paragolpes delantero', paragolpesTrasero: 'Paragolpes trasero',
  cajaLateral: 'Caja (lateral)', cajaFrontal: 'Caja (frontal)', porton: 'Portón', cajaSuelo: 'Caja (suelo)',
};

export class InfoBox {
  constructor(app, el) {
    this.el = el;
    app.events.on('selection:changed', (s) => this.show(s));
    this.show(null);
  }

  show(sel) {
    if (sel) {
      const b = sel.b;
      const espejo = b.modo === 'par' || !b.isCenter(sel.k);
      this.el.innerHTML = `<b>${NOMBRES[b.id] ?? b.id}</b><br>Arrastra las flechas para mover este punto.`
        + (espejo ? '<br>El otro lado se mueve en espejo.' : '<br>Está en el centro: solo sube, baja o se alarga.');
    } else {
      this.el.innerHTML = 'Toca un punto azul para darle forma al coche.<br>'
        + 'Cambia piezas y colores en el panel. Arrastra el fondo para girar la cámara.';
    }
  }
}
