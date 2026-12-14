// Base «pickup». El formato de los perfiles está explicado en ./index.js.
// «lona» marca el tramo de la caja de carga, cubierto con una lona.

export default {
  id: 'pickup',
  nombre: 'Pickup',
  largo: 5.3,
  color: '#7a1f1f',
  semiAncho: [[0, 0.72], [0.03, 0.9], [0.1, 0.96], [0.9, 0.96], [0.97, 0.94], [1, 0.86]],
  bajos: [[0, 0.6], [0.05, 0.46], [0.13, 0.42], [0.87, 0.42], [0.95, 0.48], [1, 0.58]],
  cubierta: [[0, 0.98], [0.025, 1.1], [0.12, 1.16], [0.25, 1.2], [0.6, 1.24], [0.97, 1.26], [1, 1.14]],
  habitaculo: [[0, 0], [0.24, 0], [0.27, 0.06], [0.34, 0.5], [0.38, 0.56], [0.56, 0.55], [0.58, 0.3], [0.595, 0], [1, 0]],
  anchoTecho: 0.88,
  radioPlanta: 0.26,
  lona: [0.61, 0.985],
  ruedas: { radio: 0.4, ancho: 0.28, ejes: [0.16, 0.79] },
};
