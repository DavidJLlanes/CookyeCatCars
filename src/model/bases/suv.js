// Base «suv». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'suv',
  nombre: 'SUV',
  largo: 4.7,
  color: '#2b5876',
  semiAncho: [[0, 0.68], [0.03, 0.88], [0.1, 0.94], [0.9, 0.94], [0.97, 0.9], [1, 0.74]],
  bajos: [[0, 0.38], [0.05, 0.3], [0.14, 0.27], [0.86, 0.27], [0.95, 0.32], [1, 0.42]],
  cubierta: [[0, 0.92], [0.015, 1.0], [0.08, 1.05], [0.26, 1.09], [0.6, 1.14], [0.97, 1.185], [1, 1.14]],
  habitaculo: [[0, 0], [0.24, 0], [0.27, 0.07], [0.36, 0.55], [0.42, 0.63], [0.9, 0.61], [0.97, 0.53], [1, 0.45]],
  anchoTecho: 0.86,
  radioPlanta: 0.3,
  aletas: 0.07,
  frontal: { faros: 'robusto', parrilla: [0.22, 0.6], parrillaAncho: 0.62 },
  trasera: { pilotos: 'vertical' },
  ruedas: { radio: 0.39, ancho: 0.28, ejes: [0.17, 0.81] },
};
