// Base «familiar». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'familiar',
  nombre: 'Familiar',
  largo: 4.85,
  color: '#3d4a3f',
  semiAncho: [[0, 0.7], [0.02, 0.84], [0.08, 0.9], [0.5, 0.925], [0.9, 0.915], [0.975, 0.87], [1, 0.76]],
  bajos: [[0, 0.27], [0.04, 0.2], [0.12, 0.17], [0.88, 0.17], [0.96, 0.22], [1, 0.31]],
  cubierta: [[0, 0.7], [0.015, 0.76], [0.08, 0.8], [0.28, 0.87], [0.55, 0.94], [0.9, 0.97], [0.97, 0.985], [1, 0.94]],
  habitaculo: [[0, 0], [0.27, 0], [0.3, 0.05], [0.4, 0.43], [0.47, 0.5], [0.86, 0.48], [0.94, 0.41], [0.985, 0.31], [1, 0.23]],
  anchoTecho: 0.78,
  radioPlanta: 0.32,
  aletas: 0.06,
  frontal: { faros: 'matriz' },
  trasera: { pilotos: 'bumeran' },
  ruedas: { radio: 0.35, ancho: 0.25, ejes: [0.17, 0.79] },
};
