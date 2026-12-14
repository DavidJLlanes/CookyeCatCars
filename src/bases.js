// Bases predefinidas de coche.
//
// Cada base se describe con un perfil a lo largo del coche. La coordenada t va
// de 0 (morro) a 1 (trasera). Cada curva es una lista de pares [t, valor] en
// metros, que se interpolan de forma suave.
//
// Ejes: X = ancho (el plano de simetría es x = 0), Y = alto, Z = largo
// (el morro está en z positivo).

export const BASES = {
  berlina: {
    nombre: 'Berlina',
    largo: 4.6,
    color: '#b3122e',
    // Mitad del ancho de la carrocería.
    semiAncho: [[0, 0.62], [0.08, 0.86], [0.25, 0.9], [0.75, 0.9], [0.93, 0.86], [1, 0.66]],
    // Altura de los bajos.
    bajos: [[0, 0.34], [0.1, 0.24], [0.9, 0.24], [1, 0.36]],
    // Altura del techo, capó y maletero.
    techo: [[0, 0.62], [0.05, 0.76], [0.28, 0.9], [0.42, 1.38], [0.48, 1.44], [0.66, 1.42], [0.8, 1.06], [0.92, 1.02], [1, 0.82]],
    // Línea de cintura: por encima de ella el habitáculo se estrecha.
    cintura: [[0, 0.88], [1, 0.98]],
    // Ancho del techo respecto al de la carrocería.
    estrechamientoTecho: 0.72,
    ruedas: { radio: 0.33, ancho: 0.24, ejes: [0.17, 0.8] },
  },
  deportivo: {
    nombre: 'Deportivo',
    largo: 4.4,
    color: '#f2a900',
    semiAncho: [[0, 0.6], [0.08, 0.9], [0.22, 0.96], [0.5, 0.9], [0.78, 0.98], [0.94, 0.92], [1, 0.72]],
    bajos: [[0, 0.24], [0.1, 0.16], [0.9, 0.16], [1, 0.3]],
    techo: [[0, 0.5], [0.05, 0.66], [0.3, 0.8], [0.45, 1.12], [0.55, 1.16], [0.75, 0.98], [0.9, 0.9], [1, 0.74]],
    cintura: [[0, 0.72], [1, 0.84]],
    estrechamientoTecho: 0.64,
    ruedas: { radio: 0.31, ancho: 0.28, ejes: [0.18, 0.79] },
  },
  suv: {
    nombre: 'SUV',
    largo: 4.7,
    color: '#2f5d7c',
    semiAncho: [[0, 0.72], [0.07, 0.9], [0.2, 0.94], [0.8, 0.94], [0.95, 0.9], [1, 0.76]],
    bajos: [[0, 0.46], [0.1, 0.36], [0.9, 0.36], [1, 0.48]],
    techo: [[0, 0.86], [0.05, 1.02], [0.24, 1.12], [0.36, 1.66], [0.42, 1.74], [0.9, 1.72], [0.97, 1.5], [1, 1.12]],
    cintura: [[0, 1.12], [1, 1.16]],
    estrechamientoTecho: 0.8,
    ruedas: { radio: 0.39, ancho: 0.28, ejes: [0.17, 0.82] },
  },
};
