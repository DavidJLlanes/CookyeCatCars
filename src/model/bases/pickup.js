// Base «pickup». El formato de los perfiles está explicado en ./index.js.
// «lona» marca el tramo de la caja de carga, cubierto con una lona.

export default {
  id: 'pickup',
  nombre: 'Pickup',
  largo: 5.3,
  color: '#7a1f1f',
  semiAncho: [[0, 0.72], [0.03, 0.9], [0.1, 0.96], [0.9, 0.96], [0.97, 0.94], [1, 0.86]],
  bajos: [[0, 0.44], [0.05, 0.4], [0.13, 0.38], [0.87, 0.38], [0.95, 0.42], [1, 0.48]],
  cubierta: [[0, 1.04], [0.015, 1.12], [0.08, 1.17], [0.25, 1.18], [0.6, 1.21], [0.97, 1.245], [1, 1.22]],
  habitaculo: [[0, 0], [0.24, 0], [0.27, 0.06], [0.34, 0.53], [0.38, 0.59], [0.56, 0.58], [0.58, 0.33], [0.595, 0], [1, 0]],
  anchoTecho: 0.88,
  radioPlanta: 0.26,
  lona: [0.61, 0.985],
  aletas: 0.08,
  frontal: { faro: [0.62, 0.92], parrilla: [0.3, 0.78], parrillaAncho: 0.66 },
  trasera: { barraLuz: false, pilotoDesde: 0.8, piloto: [0.45, 0.9] },
  ruedas: { radio: 0.42, ancho: 0.3, ejes: [0.16, 0.79] },
};
