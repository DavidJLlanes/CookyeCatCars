// Base «suv». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'suv',
  nombre: 'SUV',
  largo: 4.7,
  color: '#2b5876',
  semiAncho: [[0, 0.68], [0.03, 0.88], [0.1, 0.94], [0.9, 0.94], [0.97, 0.9], [1, 0.74]],
  bajos: [[0, 0.56], [0.06, 0.42], [0.15, 0.36], [0.85, 0.36], [0.94, 0.44], [1, 0.56]],
  cubierta: [[0, 0.88], [0.025, 1.0], [0.12, 1.06], [0.26, 1.12], [0.6, 1.17], [0.97, 1.2], [1, 1.08]],
  habitaculo: [[0, 0], [0.24, 0], [0.27, 0.07], [0.36, 0.52], [0.42, 0.6], [0.9, 0.58], [0.97, 0.5], [1, 0.42]],
  anchoTecho: 0.86,
  radioPlanta: 0.3,
  ruedas: { radio: 0.38, ancho: 0.27, ejes: [0.17, 0.81] },
};
