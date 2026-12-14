import { buildBlocks } from './generator.js';

// Bases del editor. Cada una son medidas (formato en generator.js); los
// bloques se generan solos. Para añadir una base: copia la más parecida,
// cambia las medidas y ponle nombre. Para un bloque propio (la caja del
// pickup, por ejemplo) usa `extra`.
//
// Medidas en metros. z positivo hacia delante; y hacia arriba; x hacia la
// derecha (solo se describe el lado derecho, el otro es espejo).

/** Caja de carga del pickup: dos laterales, frontal, portón y suelo. */
function cajaPickup(desde) {
  return (m) => {
    const y = m.cintura - 0.02, h = 0.3, W = m.ancho * 0.97, g = 0.09;
    const hasta = m.detras + 0.02;
    const pared = (id, z0, z1) => ({
      id, material: 'pintura', limite: 0.25,
      anillos: [z0, z1].map((z) => ({ z, puntos: [[0, y], [W - g, y], [W - g, y + h], [0, y + h]] })),
    });
    return [
      {
        id: 'cajaLateral', material: 'pintura', modo: 'par', limite: 0.25, editables: { puntos: [1, 2] },
        anillos: [desde, hasta].map((z) => ({ z, puntos: [[W - g, y], [W, y], [W - 0.01, y + h], [W - g, y + h]] })),
      },
      pared('cajaFrontal', desde, desde - 0.07),
      pared('porton', hasta + 0.07, hasta),
      {
        id: 'cajaSuelo', material: 'plastico', limite: 0.1, editables: false,
        anillos: [desde - 0.07, hasta + 0.07].map((z) => ({ z, puntos: [[0, y], [W - g, y], [W - g, y + 0.03], [0, y + 0.03]] })),
      },
    ];
  };
}

/** Caja cerrada del camión: un bloque sobre el chasis, detrás de la cabina. */
function cajaCamion(desde, alto) {
  return (m) => {
    const y = m.cintura, W = m.ancho * 1.04, hasta = m.detras - 0.04;
    return [{
      id: 'furgon', material: 'techo', limite: 0.35, editables: { anillos: [0, 1], puntos: [2, 3] },
      anillos: [desde, hasta].map((z) => ({ z, puntos: [[0, y], [W, y], [W, alto - 0.04], [W - 0.04, alto], [0, alto]] })),
      detalles: [
        { tapa: 'detras', esquinas: [1, 3], u: [0.04, 0.48], v: [0.04, 0.96], material: 'plastico', sale: 0.006, espejo: true }, // puertas
        { tapa: 'detras', esquinas: [1, 3], u: [0.4, 0.46], v: [0.4, 0.6], material: 'metal', sale: 0.02, espejo: true }, // manillas
      ],
    }];
  };
}

/** Asientos del descapotable y del kart (en pareja, uno a cada lado). */
function asientos(z, ySuelo, alto, x0 = 0.12, x1 = 0.5) {
  return () => [{
    id: 'asientos', material: 'plastico', modo: 'par', limite: 0.15, editables: false,
    anillos: [z, z - 0.14].map((zz) => ({ z: zz, puntos: [[x0, ySuelo], [x1, ySuelo], [x1 - 0.02, alto], [x0 + 0.02, alto]] })),
  }];
}

const RAW = {
  compacto: {
    nombre: 'Compacto',
    color: '#ff7b2e',
    ruedas: { radio: 0.34, ancho: 0.3, x: 0.78, z: [1.15, -1.2] },
    carroceria: [[1.85, 0.64, 0.98, 0.78], [1.62, 0.62, 1.03, 0.88], [0.3, 0.62, 1.06, 0.9], [-1.5, 0.62, 1.06, 0.9], [-1.82, 0.64, 1.0, 0.8]],
    cabina: [[0.8, 1.02, 1.06, 0.78, 0.72], [0.28, 1.02, 1.58, 0.78, 0.66], [-1.0, 1.02, 1.58, 0.78, 0.66], [-1.62, 1.02, 1.12, 0.78, 0.72]],
    ventanas: 2,
  },
  berlina: {
    nombre: 'Berlina',
    color: '#2f6fe4',
    ruedas: { radio: 0.35, ancho: 0.3, x: 0.8, z: [1.35, -1.42] },
    carroceria: [[2.25, 0.62, 0.95, 0.8], [2.0, 0.6, 1.01, 0.9], [0.6, 0.6, 1.05, 0.92], [-1.8, 0.6, 1.1, 0.92], [-2.2, 0.62, 1.07, 0.82]],
    cabina: [[1.05, 1.03, 1.07, 0.8, 0.74], [0.42, 1.03, 1.5, 0.8, 0.66], [-0.75, 1.05, 1.5, 0.8, 0.66], [-1.62, 1.08, 1.12, 0.82, 0.76]],
    ventanas: 2,
  },
  familiar: {
    nombre: 'Familiar',
    color: '#2bb673',
    ruedas: { radio: 0.35, ancho: 0.3, x: 0.8, z: [1.35, -1.42] },
    carroceria: [[2.25, 0.62, 0.95, 0.8], [2.0, 0.6, 1.01, 0.9], [0.6, 0.6, 1.05, 0.92], [-1.85, 0.6, 1.07, 0.92], [-2.2, 0.62, 1.04, 0.84]],
    cabina: [[1.05, 1.03, 1.07, 0.8, 0.74], [0.42, 1.03, 1.52, 0.8, 0.67], [-1.86, 1.05, 1.5, 0.8, 0.66], [-2.1, 1.05, 1.12, 0.82, 0.76]],
    ventanas: 3,
  },
  coupe: {
    nombre: 'Coupé',
    color: '#8a4dff',
    ruedas: { radio: 0.35, ancho: 0.32, x: 0.82, z: [1.3, -1.32] },
    carroceria: [[2.1, 0.54, 0.86, 0.8], [1.85, 0.52, 0.92, 0.92], [0.5, 0.54, 0.98, 0.94], [-1.6, 0.56, 1.04, 0.95], [-2.05, 0.58, 1.0, 0.84]],
    cabina: [[1.0, 0.96, 1.0, 0.8, 0.74], [0.2, 0.96, 1.38, 0.8, 0.6], [-0.55, 0.98, 1.36, 0.8, 0.62], [-1.72, 1.02, 1.06, 0.84, 0.8]],
    ventanas: 1,
  },
  deportivo: {
    nombre: 'Deportivo',
    color: '#ff3b8d',
    ruedas: { radio: 0.34, ancho: 0.32, x: 0.82, z: [1.3, -1.35] },
    carroceria: [[2.12, 0.46, 0.66, 0.8], [1.85, 0.46, 0.8, 0.92], [0.4, 0.5, 0.9, 0.94], [-1.6, 0.52, 0.97, 0.96], [-2.06, 0.56, 0.95, 0.86]],
    cabina: [[0.85, 0.86, 0.9, 0.78, 0.74], [-0.05, 0.88, 1.24, 0.76, 0.58], [-0.7, 0.9, 1.24, 0.78, 0.58], [-1.78, 0.95, 0.99, 0.82, 0.78]],
    ventanas: 1,
    paragolpes: { alto: [-0.16, 0.04] },
  },
  monovolumen: {
    nombre: 'Monovolumen',
    color: '#f2c12e',
    ruedas: { radio: 0.36, ancho: 0.3, x: 0.8, z: [1.32, -1.32] },
    carroceria: [[2.05, 0.64, 1.0, 0.8], [1.82, 0.62, 1.06, 0.9], [0.8, 0.62, 1.1, 0.92], [-1.6, 0.62, 1.12, 0.92], [-1.95, 0.64, 1.1, 0.84]],
    cabina: [[1.72, 1.04, 1.08, 0.8, 0.74], [0.62, 1.08, 1.84, 0.82, 0.7], [-1.62, 1.1, 1.84, 0.82, 0.7], [-1.88, 1.1, 1.16, 0.82, 0.76]],
    ventanas: 3,
  },
  suv: {
    nombre: 'SUV',
    color: '#e8463a',
    ruedas: { radio: 0.4, ancho: 0.34, x: 0.84, z: [1.42, -1.38] },
    carroceria: [[2.18, 0.74, 1.14, 0.82], [1.94, 0.72, 1.2, 0.94], [0.7, 0.72, 1.24, 0.95], [-1.72, 0.72, 1.26, 0.95], [-2.06, 0.74, 1.24, 0.86]],
    cabina: [[1.16, 1.2, 1.24, 0.82, 0.76], [0.52, 1.22, 1.8, 0.84, 0.72], [-1.62, 1.24, 1.8, 0.84, 0.72], [-1.98, 1.24, 1.3, 0.84, 0.78]],
    ventanas: 2,
    aletas: { material: 'plastico' },
    camara: { alto: 0.8 },
  },
  pickup: {
    nombre: 'Pickup',
    color: '#1fa4c4',
    ruedas: { radio: 0.4, ancho: 0.34, x: 0.86, z: [1.62, -1.6] },
    carroceria: [[2.55, 0.76, 1.16, 0.86], [2.3, 0.74, 1.22, 0.96], [0.9, 0.74, 1.24, 0.97], [-2.1, 0.74, 1.24, 0.97], [-2.5, 0.76, 1.22, 0.92]],
    cabina: [[1.28, 1.22, 1.26, 0.84, 0.78], [0.62, 1.22, 1.86, 0.86, 0.72], [-0.42, 1.24, 1.86, 0.86, 0.72], [-0.52, 1.24, 1.3, 0.86, 0.8]],
    ventanas: 2,
    extra: cajaPickup(-0.6),
    camara: { alto: 0.85 },
  },
  todoterreno: {
    nombre: 'Todoterreno',
    color: '#6f8f3a',
    ruedas: { radio: 0.44, ancho: 0.38, x: 0.9, z: [1.28, -1.3] },
    forma: { bajo: 0.72, hombro: 0.62, alto: 0.95, borde: 0.03 },
    carroceria: [[2.02, 0.88, 1.28, 0.86], [1.82, 0.86, 1.34, 0.94], [0.6, 0.86, 1.36, 0.95], [-1.76, 0.86, 1.36, 0.95], [-1.96, 0.88, 1.34, 0.92]],
    cabina: [[0.98, 1.34, 1.38, 0.88, 0.84], [0.72, 1.34, 2.0, 0.88, 0.8], [-1.78, 1.36, 2.0, 0.88, 0.8], [-1.9, 1.36, 1.42, 0.88, 0.84]],
    ventanas: 2,
    luces: {
      faro: { u: [0.04, 0.24], v: [0.3, 0.86] },
      rejilla: { u: [0.28, 0.72], v: [0.22, 0.86] },
    },
    aletas: { material: 'plastico', alto: 1.04 },
    paragolpes: { material: 'metal', alto: [-0.24, 0.02] },
    piezasSerie: { portaRueda: 'ruedaRepuesto' },
    llantas: 'todoterreno',
    neumaticos: 'tacos',
    camara: { alto: 0.95 },
  },
  furgoneta: {
    nombre: 'Furgoneta',
    color: '#f4f4f0',
    ruedas: { radio: 0.38, ancho: 0.32, x: 0.84, z: [1.65, -1.6] },
    carroceria: [[2.45, 0.62, 1.02, 0.82], [2.2, 0.6, 1.1, 0.94], [1.0, 0.6, 1.16, 0.96], [-2.2, 0.6, 1.18, 0.96], [-2.48, 0.62, 1.16, 0.9]],
    cabina: [[1.6, 1.12, 1.16, 0.86, 0.8], [0.85, 1.14, 2.1, 0.9, 0.84], [-2.36, 1.16, 2.1, 0.9, 0.84], [-2.46, 1.16, 1.2, 0.9, 0.86]],
    ventanas: 1,
    cabinaOpciones: { laterales: 0.2 },
    camara: { alto: 0.95, distancia: 9 },
  },
  kart: {
    nombre: 'Kart',
    color: '#d21f26',
    ruedas: { radio: 0.22, ancho: 0.24, x: 0.62, z: [0.7, -0.72] },
    carroceria: [[1.08, 0.16, 0.32, 0.4], [0.9, 0.14, 0.36, 0.52], [0.1, 0.14, 0.4, 0.56], [-0.85, 0.14, 0.42, 0.58], [-1.06, 0.16, 0.4, 0.48]],
    cabina: [[-0.12, 0.4, 0.42, 0.3, 0.28], [-0.3, 0.4, 0.66, 0.3, 0.26], [-0.42, 0.4, 0.7, 0.3, 0.26], [-0.5, 0.4, 0.44, 0.3, 0.28]],
    ventanas: 0,
    cabinaOpciones: { lunas: 'ninguna' },
    cabinaMaterial: 'plastico',
    piezasSerie: { retrovisores: null }, // un kart no lleva retrovisores
    aletas: { material: 'plastico', alto: 0.52 },
    paragolpes: { alto: [-0.08, 0.06] },
    camara: { alto: 0.35, distancia: 5 },
  },
  autobus: {
    nombre: 'Autobús escolar',
    color: '#f2b705',
    ruedas: { radio: 0.5, ancho: 0.38, x: 1.0, z: [2.55, -2.3] },
    carroceria: [[3.8, 0.78, 1.42, 0.9], [3.55, 0.76, 1.5, 1.0], [2.4, 0.76, 1.56, 1.04], [1.75, 0.76, 1.6, 1.12], [-3.7, 0.76, 1.62, 1.12], [-3.82, 0.78, 1.6, 1.08]],
    cabina: [[1.75, 1.6, 1.64, 1.08, 1.02], [1.5, 1.6, 2.85, 1.1, 1.06], [-3.65, 1.62, 2.85, 1.1, 1.06], [-3.8, 1.62, 1.66, 1.1, 1.06]],
    ventanas: 7,
    camara: { alto: 1.3, distancia: 14 },
  },
  camion: {
    nombre: 'Camión',
    color: '#2f6fe4',
    ruedas: { radio: 0.42, ancho: 0.34, x: 0.9, z: [1.9, -1.7] },
    carroceria: [[2.8, 0.7, 1.2, 0.86], [2.6, 0.68, 1.28, 0.96], [1.4, 0.68, 1.3, 0.97], [-2.6, 0.68, 1.3, 0.97], [-2.8, 0.7, 1.28, 0.92]],
    cabina: [[2.62, 1.28, 1.32, 0.9, 0.84], [2.45, 1.3, 2.25, 0.92, 0.86], [1.45, 1.3, 2.25, 0.92, 0.86], [1.35, 1.3, 1.4, 0.92, 0.88]],
    ventanas: 1,
    cabinaOpciones: { luneta: false, laterales: 0.75 },
    extra: cajaCamion(1.25, 2.6),
    camara: { alto: 1.2, distancia: 11 },
  },
  descapotable: {
    nombre: 'Descapotable',
    color: '#d21f26',
    ruedas: { radio: 0.35, ancho: 0.32, x: 0.82, z: [1.3, -1.32] },
    carroceria: [[2.1, 0.54, 0.86, 0.8], [1.85, 0.52, 0.92, 0.92], [0.5, 0.54, 0.98, 0.94], [-1.6, 0.56, 1.02, 0.95], [-2.05, 0.58, 0.98, 0.84]],
    cabina: [[0.95, 0.96, 1.0, 0.8, 0.74], [0.55, 0.96, 1.3, 0.78, 0.7], [0.45, 0.96, 1.02, 0.78, 0.74], [-1.72, 0.98, 1.03, 0.84, 0.8]],
    ventanas: 1,
    cabinaOpciones: { lunas: 'parabrisas' },
    extra: asientos(-0.25, 0.98, 1.38),
  },
};

export const BASES = Object.fromEntries(Object.entries(RAW).map(([id, b]) => [id, { id, ...b, bloques: buildBlocks(b) }]));
export const DEFAULT_BASE = 'compacto';
