// Base «familiar». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'familiar',
  nombre: 'Familiar',
  largo: 4.85,
  color: '#3d4a3f',
  semiAncho: [[0, 0.58], [0.03, 0.8], [0.1, 0.89], [0.5, 0.92], [0.9, 0.91], [0.97, 0.86], [1, 0.68]],
  bajos: [[0, 0.44], [0.05, 0.32], [0.14, 0.22], [0.86, 0.22], [0.95, 0.32], [1, 0.46]],
  cubierta: [[0, 0.66], [0.025, 0.76], [0.12, 0.83], [0.28, 0.92], [0.6, 0.97], [0.9, 1.0], [0.97, 1.0], [1, 0.9]],
  habitaculo: [[0, 0], [0.25, 0], [0.28, 0.05], [0.38, 0.4], [0.45, 0.47], [0.86, 0.45], [0.94, 0.36], [0.985, 0.26], [1, 0.18]],
  anchoTecho: 0.78,
  radioPlanta: 0.32,
  ruedas: { radio: 0.33, ancho: 0.23, ejes: [0.17, 0.78] },
};
