// Base «compacto». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'compacto',
  nombre: 'Compacto',
  largo: 4.1,
  color: '#e05a1a',
  semiAncho: [[0, 0.7], [0.02, 0.82], [0.08, 0.88], [0.5, 0.9], [0.9, 0.89], [0.975, 0.84], [1, 0.74]],
  bajos: [[0, 0.28], [0.05, 0.2], [0.13, 0.17], [0.87, 0.17], [0.95, 0.22], [1, 0.32]],
  cubierta: [[0, 0.72], [0.015, 0.78], [0.08, 0.82], [0.25, 0.89], [0.6, 0.96], [0.95, 0.97], [0.99, 0.97], [1, 0.92]],
  habitaculo: [[0, 0], [0.24, 0], [0.27, 0.05], [0.38, 0.43], [0.45, 0.52], [0.8, 0.5], [0.92, 0.43], [0.985, 0.33], [1, 0.25]],
  anchoTecho: 0.8,
  radioPlanta: 0.32,
  aletas: 0.06,
  frontal: { faros: 'redondeado' },
  trasera: { pilotos: 'bumeran' },
  ruedas: { radio: 0.34, ancho: 0.24, ejes: [0.16, 0.84] },
};
