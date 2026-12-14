// Base «coupe». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'coupe',
  nombre: 'Coupé GT',
  largo: 4.7,
  color: '#5b6770',
  semiAncho: [[0, 0.6], [0.03, 0.84], [0.15, 0.93], [0.5, 0.92], [0.8, 0.95], [0.95, 0.9], [1, 0.68]],
  bajos: [[0, 0.36], [0.05, 0.24], [0.13, 0.17], [0.87, 0.17], [0.95, 0.26], [1, 0.4]],
  cubierta: [[0, 0.56], [0.025, 0.66], [0.15, 0.72], [0.38, 0.84], [0.65, 0.9], [0.92, 0.93], [0.98, 0.9], [1, 0.76]],
  habitaculo: [[0, 0], [0.37, 0], [0.4, 0.04], [0.5, 0.34], [0.56, 0.4], [0.64, 0.38], [0.78, 0.18], [0.9, 0.02], [0.92, 0], [1, 0]],
  anchoTecho: 0.7,
  aletas: 0.07,
  puertas: 2,
  radioPlanta: 0.4,
  ruedas: { radio: 0.34, ancho: 0.26, ejes: [0.18, 0.8] },
};
