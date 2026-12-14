// Base «coupe». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'coupe',
  nombre: 'Coupé GT',
  largo: 4.7,
  color: '#5b6770',
  semiAncho: [[0, 0.72], [0.02, 0.86], [0.1, 0.94], [0.5, 0.93], [0.8, 0.96], [0.96, 0.9], [1, 0.76]],
  bajos: [[0, 0.22], [0.04, 0.16], [0.12, 0.14], [0.88, 0.14], [0.96, 0.19], [1, 0.27]],
  cubierta: [[0, 0.6], [0.015, 0.66], [0.1, 0.705], [0.38, 0.81], [0.65, 0.87], [0.93, 0.9], [0.985, 0.9], [1, 0.82]],
  habitaculo: [[0, 0], [0.37, 0], [0.4, 0.04], [0.5, 0.37], [0.56, 0.43], [0.64, 0.41], [0.78, 0.21], [0.9, 0.02], [0.92, 0], [1, 0]],
  anchoTecho: 0.7,
  aletas: 0.07,
  puertas: 2,
  radioPlanta: 0.4,
  frontal: { faros: 'afilado' },
  trasera: { pilotos: 'barra' },
  ruedas: { radio: 0.35, ancho: 0.27, ejes: [0.18, 0.8] },
};
