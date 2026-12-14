// Bases predefinidas de coche.
//
// Cada base se describe con perfiles a lo largo del coche. La coordenada t va
// de 0 (morro) a 1 (trasera). Cada perfil es una lista de pares [t, valor] en
// metros, interpolados con una curva suave (cúbica monótona).
//
// Ejes: X = ancho (el plano de simetría es x = 0), Y = alto, Z = largo
// (el morro está en z positivo).
//
// - semiAncho: mitad del ancho máximo de la carrocería (vista en planta).
// - bajos: altura de los bajos sobre el suelo.
// - cubierta: altura de la línea superior de la carrocería: capó, línea de
//   cintura y maletero.
// - habitaculo: altura del habitáculo (cristales y techo) por encima de la
//   cubierta. Es 0 donde no hay habitáculo (capó y maletero).
// - anchoTecho: ancho del techo respecto al de la base del habitáculo.
// - aletas: cuánto sobresalen las aletas sobre las ruedas (opcional).
// - puertas: 2 o 4 (por defecto 4), para las juntas laterales.
// - radioPlanta: radio de las esquinas de morro y zaga vistas desde arriba.

export const BASES = {
  berlina: {
    nombre: 'Berlina',
    largo: 4.7,
    color: '#a5122a',
    semiAncho: [[0, 0.58], [0.03, 0.8], [0.1, 0.89], [0.5, 0.92], [0.9, 0.9], [0.97, 0.82], [1, 0.62]],
    bajos: [[0, 0.44], [0.05, 0.32], [0.14, 0.22], [0.86, 0.22], [0.95, 0.32], [1, 0.46]],
    cubierta: [[0, 0.66], [0.025, 0.76], [0.12, 0.83], [0.3, 0.92], [0.6, 0.97], [0.8, 1.0], [0.95, 1.01], [0.985, 0.94], [1, 0.8]],
    habitaculo: [[0, 0], [0.26, 0], [0.29, 0.05], [0.4, 0.4], [0.47, 0.49], [0.62, 0.48], [0.7, 0.36], [0.8, 0.1], [0.85, 0], [1, 0]],
    anchoTecho: 0.74,
    ruedas: { radio: 0.33, ancho: 0.23, ejes: [0.18, 0.79] },
  },
  deportivo: {
    nombre: 'Deportivo',
    largo: 4.5,
    color: '#e8a200',
    semiAncho: [[0, 0.62], [0.03, 0.86], [0.17, 0.98], [0.45, 0.92], [0.76, 1.0], [0.95, 0.95], [1, 0.72]],
    bajos: [[0, 0.28], [0.05, 0.18], [0.12, 0.13], [0.88, 0.13], [0.95, 0.2], [1, 0.32]],
    cubierta: [[0, 0.46], [0.025, 0.56], [0.14, 0.64], [0.34, 0.74], [0.6, 0.82], [0.9, 0.88], [0.97, 0.88], [0.99, 0.82], [1, 0.7]],
    habitaculo: [[0, 0], [0.3, 0], [0.33, 0.04], [0.45, 0.31], [0.52, 0.37], [0.6, 0.35], [0.75, 0.16], [0.9, 0.02], [0.92, 0], [1, 0]],
    anchoTecho: 0.66,
    aletas: 0.1,
    puertas: 2,
    radioPlanta: 0.45,
    ruedas: { radio: 0.33, ancho: 0.28, ejes: [0.19, 0.8] },
  },
  suv: {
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
  },
};
