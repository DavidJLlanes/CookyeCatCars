// Bases del editor modular low-poly. Cada base es una lista de bloques
// (formato en LoftBlock.js) más sus ruedas y su color.
//
// Para añadir una base: copia una de estas, cambia las medidas y añádela a
// MODULAR_BASES. Para añadir un tipo de bloque (otra cabina, otro morro…):
// crea su función que devuelva el bloque y úsala en las bases que quieras.

/** Ventanas de una cabina con sección [centro, base, techo] (n = 5). */
function cabinWindows(divisiones = 2) {
  const w = [
    { cara: [0, 2], u: [0.07, 0.93], v: [0.14, 0.9], material: 'cristal', sale: 0.006 }, // parabrisas
    { cara: [2, 2], u: [0.1, 0.9], v: [0.14, 0.86], material: 'cristal', sale: 0.006 }, // luneta
    { cara: [0, 1], u: [0.16, 0.86], v: [0.34, 0.92], material: 'cristal', sale: 0.006, espejo: true },
    { cara: [2, 1], u: [0.16, 0.86], v: [0.08, 0.66], material: 'cristal', sale: 0.006, espejo: true },
  ];
  const paso = 1 / divisiones;
  for (let d = 0; d < divisiones; d++) {
    w.push({ cara: [1, 1], u: [0.14, 0.9], v: [d * paso + 0.04, (d + 1) * paso - 0.04], material: 'cristal', sale: 0.006, espejo: true });
  }
  return w;
}

/** Faros, parrilla y pilotos en las tapas de la carrocería (sección de 5 puntos). */
function bodyLights() {
  return [
    { tapa: 'delante', esquinas: [1, 3], u: [0.02, 0.27], v: [0.45, 0.9], material: 'faro', sale: 0.035, espejo: true },
    { tapa: 'delante', esquinas: [1, 3], u: [0.34, 0.66], v: [0.2, 0.72], material: 'rejilla', sale: 0.02 },
    { tapa: 'detras', esquinas: [1, 3], u: [0.02, 0.26], v: [0.5, 0.9], material: 'piloto', sale: 0.03, espejo: true },
    { tapa: 'detras', esquinas: [1, 3], u: [0.36, 0.64], v: [0.45, 0.75], material: 'matricula', sale: 0.01 },
  ];
}

/** Aleta sobre una rueda (bloque en pareja). */
function fender(id, zc, r, x0, x1, top) {
  const ring = (dz, y) => ({ z: zc + dz, puntos: [[x0, y], [x1, y], [x1 + 0.01, y + 0.07], [x0 + 0.04, y + 0.1]] });
  return {
    id, material: 'pintura', modo: 'par', limite: 0.3,
    anillos: [ring(r * 1.45, r * 1.35), ring(r * 1.0, top - 0.08), ring(0, top), ring(-r * 1.0, top - 0.08), ring(-r * 1.45, r * 1.35)],
  };
}

const bumper = (id, z0, z1, y0, y1, w) => ({
  id, material: 'plastico', limite: 0.25,
  anillos: [z0, z1].map((z) => ({ z, puntos: [[0, y0], [w, y0], [w + 0.02, y1 - 0.03], [w - 0.06, y1], [0, y1]] })),
});

export const MODULAR_BASES = {
  compacto: {
    nombre: 'Compacto',
    color: '#ff7b2e',
    ruedas: { radio: 0.34, ancho: 0.3, x: 0.78, z: [1.15, -1.2] },
    bloques: [
      {
        id: 'bajos', material: 'plastico', limite: 0.2,
        anillos: [
          { z: 1.72, puntos: [[0, 0.3], [0.48, 0.3], [0.52, 0.7], [0, 0.7]] },
          { z: 1.56, puntos: [[0, 0.24], [0.55, 0.24], [0.58, 0.72], [0, 0.72]] },
          { z: -1.56, puntos: [[0, 0.24], [0.55, 0.24], [0.58, 0.72], [0, 0.72]] },
          { z: -1.72, puntos: [[0, 0.3], [0.48, 0.3], [0.52, 0.7], [0, 0.7]] },
        ],
      },
      {
        id: 'carroceria', material: 'pintura',
        anillos: [
          { z: 1.85, puntos: [[0, 0.64], [0.45, 0.64], [0.78, 0.84], [0.64, 0.96], [0, 0.98]] },
          { z: 1.62, puntos: [[0, 0.62], [0.5, 0.62], [0.88, 0.85], [0.76, 1.0], [0, 1.03]] },
          { z: 0.3, puntos: [[0, 0.62], [0.5, 0.62], [0.9, 0.86], [0.78, 1.04], [0, 1.06]] },
          { z: -1.5, puntos: [[0, 0.62], [0.5, 0.62], [0.9, 0.86], [0.78, 1.04], [0, 1.06]] },
          { z: -1.82, puntos: [[0, 0.64], [0.46, 0.64], [0.8, 0.85], [0.66, 0.98], [0, 1.0]] },
        ],
        detalles: bodyLights(),
      },
      {
        id: 'cabina', material: 'pintura', limite: 0.45,
        anillos: [
          { z: 0.8, puntos: [[0, 1.02], [0.78, 1.02], [0.72, 1.06]] },
          { z: 0.28, puntos: [[0, 1.02], [0.78, 1.02], [0.66, 1.58]] },
          { z: -1.0, puntos: [[0, 1.02], [0.78, 1.02], [0.66, 1.58]] },
          { z: -1.62, puntos: [[0, 1.02], [0.78, 1.02], [0.72, 1.12]] },
        ],
        detalles: cabinWindows(2),
      },
      fender('aletaDelantera', 1.15, 0.34, 0.64, 0.95, 0.8),
      fender('aletaTrasera', -1.2, 0.34, 0.64, 0.95, 0.8),
      bumper('paragolpesDelantero', 1.98, 1.78, 0.42, 0.66, 0.82),
      bumper('paragolpesTrasero', -1.78, -1.96, 0.42, 0.66, 0.82),
    ],
  },
  deportivo: {
    nombre: 'Deportivo',
    color: '#ff3b8d',
    ruedas: { radio: 0.34, ancho: 0.32, x: 0.82, z: [1.3, -1.35] },
    bloques: [
      {
        id: 'bajos', material: 'plastico', limite: 0.2,
        anillos: [
          { z: 2.0, puntos: [[0, 0.24], [0.52, 0.24], [0.56, 0.56], [0, 0.56]] },
          { z: 1.8, puntos: [[0, 0.18], [0.6, 0.18], [0.62, 0.58], [0, 0.58]] },
          { z: -1.8, puntos: [[0, 0.18], [0.6, 0.18], [0.62, 0.6], [0, 0.6]] },
          { z: -2.0, puntos: [[0, 0.24], [0.52, 0.24], [0.56, 0.58], [0, 0.58]] },
        ],
      },
      {
        id: 'carroceria', material: 'pintura',
        anillos: [
          { z: 2.12, puntos: [[0, 0.46], [0.48, 0.46], [0.8, 0.56], [0.66, 0.64], [0, 0.66]] },
          { z: 1.85, puntos: [[0, 0.46], [0.55, 0.46], [0.92, 0.66], [0.8, 0.78], [0, 0.8]] },
          { z: 0.4, puntos: [[0, 0.5], [0.55, 0.5], [0.94, 0.76], [0.82, 0.88], [0, 0.9]] },
          { z: -1.6, puntos: [[0, 0.52], [0.55, 0.52], [0.96, 0.8], [0.84, 0.95], [0, 0.97]] },
          { z: -2.06, puntos: [[0, 0.56], [0.5, 0.56], [0.86, 0.8], [0.74, 0.93], [0, 0.95]] },
        ],
        detalles: bodyLights(),
      },
      {
        id: 'cabina', material: 'pintura', limite: 0.4,
        anillos: [
          { z: 0.85, puntos: [[0, 0.86], [0.78, 0.86], [0.74, 0.9]] },
          { z: -0.05, puntos: [[0, 0.88], [0.76, 0.88], [0.58, 1.24]] },
          { z: -0.7, puntos: [[0, 0.9], [0.78, 0.9], [0.58, 1.24]] },
          { z: -1.78, puntos: [[0, 0.95], [0.82, 0.95], [0.78, 0.99]] },
        ],
        detalles: cabinWindows(1),
      },
      fender('aletaDelantera', 1.3, 0.34, 0.66, 0.99, 0.76),
      fender('aletaTrasera', -1.35, 0.34, 0.66, 1.0, 0.8),
      bumper('paragolpesDelantero', 2.22, 2.0, 0.3, 0.5, 0.86),
      bumper('paragolpesTrasero', -2.0, -2.16, 0.32, 0.56, 0.86),
    ],
  },
};
