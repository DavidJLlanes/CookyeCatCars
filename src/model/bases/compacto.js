// Base «compacto». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'compacto',
  nombre: 'Compacto',
  largo: 4.1,
  color: '#e05a1a',
  semiAncho: [[0, 0.6], [0.035, 0.8], [0.12, 0.88], [0.85, 0.89], [0.96, 0.84], [1, 0.68]],
  bajos: [[0, 0.42], [0.06, 0.3], [0.15, 0.22], [0.85, 0.22], [0.94, 0.32], [1, 0.44]],
  cubierta: [[0, 0.68], [0.03, 0.78], [0.12, 0.86], [0.25, 0.94], [0.6, 1.0], [0.95, 1.02], [1, 0.9]],
  habitaculo: [[0, 0], [0.24, 0], [0.27, 0.05], [0.38, 0.4], [0.45, 0.48], [0.82, 0.46], [0.93, 0.36], [0.985, 0.24], [1, 0.16]],
  anchoTecho: 0.8,
  radioPlanta: 0.32,
  ruedas: { radio: 0.32, ancho: 0.22, ejes: [0.17, 0.83] },
};
