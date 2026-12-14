// Base «monovolumen». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'monovolumen',
  nombre: 'Monovolumen',
  largo: 4.6,
  color: '#8a9aa8',
  semiAncho: [[0, 0.64], [0.03, 0.84], [0.1, 0.91], [0.9, 0.92], [0.97, 0.88], [1, 0.74]],
  bajos: [[0, 0.46], [0.06, 0.34], [0.14, 0.26], [0.86, 0.26], [0.94, 0.34], [1, 0.48]],
  cubierta: [[0, 0.76], [0.025, 0.86], [0.1, 0.94], [0.2, 1.0], [0.6, 1.04], [0.97, 1.06], [1, 0.96]],
  habitaculo: [[0, 0], [0.14, 0], [0.17, 0.06], [0.3, 0.52], [0.38, 0.68], [0.9, 0.66], [0.97, 0.56], [1, 0.4]],
  anchoTecho: 0.86,
  radioPlanta: 0.3,
  ruedas: { radio: 0.33, ancho: 0.23, ejes: [0.15, 0.82] },
};
