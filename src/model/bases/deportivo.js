// Base «deportivo». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'deportivo',
  nombre: 'Deportivo',
  largo: 4.5,
  color: '#e8a200',
  semiAncho: [[0, 0.62], [0.03, 0.86], [0.17, 0.98], [0.45, 0.92], [0.76, 1.0], [0.95, 0.95], [1, 0.72]],
  bajos: [[0, 0.28], [0.05, 0.18], [0.12, 0.13], [0.88, 0.13], [0.95, 0.2], [1, 0.32]],
  cubierta: [[0, 0.46], [0.025, 0.56], [0.14, 0.64], [0.34, 0.74], [0.6, 0.82], [0.9, 0.88], [0.97, 0.88], [0.99, 0.82], [1, 0.7]],
  habitaculo: [[0, 0], [0.3, 0], [0.33, 0.04], [0.45, 0.31], [0.52, 0.37], [0.6, 0.35], [0.75, 0.16], [0.9, 0.02], [0.92, 0], [1, 0]],
  anchoTecho: 0.66,
  aletas: 0.1,
  puertas: 2,
  radioPlanta: 0.45,
  ruedas: { radio: 0.33, ancho: 0.28, ejes: [0.19, 0.8] },
};
