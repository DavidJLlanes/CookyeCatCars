// Base «monovolumen». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'monovolumen',
  nombre: 'Monovolumen',
  largo: 4.6,
  color: '#8a9aa8',
  semiAncho: [[0, 0.64], [0.03, 0.84], [0.1, 0.91], [0.9, 0.92], [0.97, 0.88], [1, 0.74]],
  bajos: [[0, 0.3], [0.05, 0.22], [0.13, 0.19], [0.87, 0.19], [0.95, 0.24], [1, 0.34]],
  cubierta: [[0, 0.78], [0.015, 0.84], [0.08, 0.9], [0.2, 0.95], [0.6, 1.0], [0.97, 1.035], [1, 1.0]],
  habitaculo: [[0, 0], [0.14, 0], [0.17, 0.06], [0.3, 0.55], [0.38, 0.71], [0.9, 0.69], [0.97, 0.59], [1, 0.43]],
  anchoTecho: 0.86,
  radioPlanta: 0.3,
  frontal: { faros: 'matriz' },
  trasera: { pilotos: 'vertical' },
  ruedas: { radio: 0.35, ancho: 0.25, ejes: [0.15, 0.82] },
};
