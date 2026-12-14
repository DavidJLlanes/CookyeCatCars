// Base «berlina». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'berlina',
  nombre: 'Berlina',
  largo: 4.7,
  color: '#a5122a',
  semiAncho: [[0, 0.7], [0.02, 0.84], [0.08, 0.9], [0.5, 0.925], [0.9, 0.91], [0.975, 0.86], [1, 0.74]],
  bajos: [[0, 0.27], [0.04, 0.2], [0.12, 0.17], [0.88, 0.17], [0.96, 0.22], [1, 0.31]],
  cubierta: [[0, 0.7], [0.015, 0.76], [0.08, 0.8], [0.28, 0.87], [0.55, 0.94], [0.85, 0.97], [0.96, 0.97], [0.99, 0.97], [1, 0.9]],
  habitaculo: [[0, 0], [0.28, 0], [0.31, 0.05], [0.42, 0.42], [0.49, 0.49], [0.63, 0.48], [0.72, 0.36], [0.81, 0.08], [0.85, 0], [1, 0]],
  anchoTecho: 0.74,
  aletas: 0.06,
  frontal: { faros: 'matriz' },
  trasera: { pilotos: 'barra' },
  ruedas: { radio: 0.35, ancho: 0.25, ejes: [0.18, 0.8] },
};
