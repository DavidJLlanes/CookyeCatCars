// Generador de bases modulares. Una base se describe con unas pocas medidas
// (anillos de la carrocería y de la cabina, ruedas) y aquí se convierten en
// bloques LoftBlock con sus ventanas, luces, aletas, paragolpes y bajos.
//
// Formato de una base (ver index.js):
//   {
//     nombre, color,
//     ruedas: { radio, ancho, x, z: [delantera, trasera] },
//     carroceria: [[z, suelo, alto, ancho], ...]     de delante a detrás
//     cabina:     [[z, base, alto, anchoBase, anchoTecho], ...]  4 anillos:
//                 pie del parabrisas, arriba del parabrisas, final del
//                 techo y pie de la luneta
//     forma:      { bajo, hombro, alto, borde }       proporciones de la sección
//     ventanas:   número de ventanas laterales
//     cabinaOpciones: { luneta, lunas, laterales }   ver cabinWindows()
//     cabinaMaterial: material de la cabina (por defecto 'techo')
//     luces:      { faro, rejilla, piloto, matricula }  cambia u/v de cada luz
//     aletas, paragolpes: { material }               y otras opciones (abajo)
//     extra:      (medidas) → [bloques]              bloques propios (caja del pickup…)
//     piezasSerie: { ranura: pieza }                 piezas puestas de fábrica
//     camara:     { alto, distancia }                a qué altura mira y desde dónde
//   }
//
// Puntos editables: cada bloque puede limitar qué vértices se arrastran con
// `editables: { anillos: [i…], puntos: [k…] }` (sin él, todos; con
// `editables: false`, ninguno). Así el editor muestra solo los útiles.
//
// Todas las bases comparten los mismos ids de bloque (bajos, carroceria,
// cabina, aletaDelantera, aletaTrasera, paragolpesDelantero,
// paragolpesTrasero) y la misma sección, así que las piezas del catálogo se
// anclan igual en todas.

const FORMA = { bajo: 0.56, hombro: 0.55, alto: 0.87, borde: 0.02 };

/** Sección de la carrocería (lado derecho): centro abajo, lateral abajo, hombro, borde superior, centro arriba. */
function bodySection(suelo, alto, ancho, f) {
  return [
    [0, suelo],
    [ancho * f.bajo, suelo],
    [ancho, suelo + (alto - suelo) * f.hombro],
    [ancho * f.alto, alto - f.borde],
    [0, alto],
  ];
}

/**
 * Ventanas de una cabina de 4 anillos con sección [centro, base, techo].
 * Opciones (base.cabinaOpciones):
 *   luneta: false            sin cristal trasero
 *   lunas: 'parabrisas'      solo parabrisas (descapotable)
 *          'ninguna'         sin cristales (kart)
 *   laterales: 0..1          las ventanas laterales solo ocupan ese tramo
 *                            del principio (furgoneta de carga)
 */
export function cabinWindows(divisiones = 2, { luneta = true, lunas = 'todas', laterales = 1 } = {}) {
  const g = 0.006;
  if (lunas === 'ninguna') return [];
  const w = [{ cara: [0, 2], u: [0.07, 0.93], v: [0.14, 0.9], material: 'cristal', sale: g }]; // parabrisas
  if (lunas === 'parabrisas') return w;
  w.push({ cara: [0, 1], u: [0.16, 0.86], v: [0.34, 0.92], material: 'cristal', sale: g, espejo: true });
  if (laterales >= 1) w.push({ cara: [2, 1], u: [0.16, 0.86], v: [0.08, 0.66], material: 'cristal', sale: g, espejo: true });
  if (luneta) w.push({ cara: [2, 2], u: [0.1, 0.9], v: [0.14, 0.86], material: 'cristal', sale: g });
  const paso = laterales / divisiones;
  for (let d = 0; d < divisiones; d++) {
    w.push({ cara: [1, 1], u: [0.14, 0.9], v: [d * paso + 0.035, (d + 1) * paso - 0.035], material: 'cristal', sale: g, espejo: true });
  }
  return w;
}

export const LUCES = {
  faro: { u: [0.02, 0.27], v: [0.45, 0.9] },
  rejilla: { u: [0.34, 0.66], v: [0.2, 0.72] },
  piloto: { u: [0.02, 0.26], v: [0.5, 0.9] },
  matricula: { u: [0.36, 0.64], v: [0.45, 0.75] },
};

/** Faros, parrilla, pilotos y matrícula en las tapas de la carrocería. */
function bodyLights(luces = {}) {
  const L = Object.fromEntries(Object.entries(LUCES).map(([k, v]) => [k, { ...v, ...luces[k] }]));
  // Cada luz lleva carcasa (marco) y un cristal abombado que sale más; la
  // rejilla queda hundida dentro de su marco. Así tienen volumen.
  const tapa = (extremo, k, material, sale, espejo, extra) => ({ tapa: extremo, esquinas: [1, 3], ...L[k], material, sale, espejo, ...extra });
  return [
    tapa('delante', 'faro', 'faro', 0.055, true, { bisel: 0.14, marco: 'plastico', marcoSale: 0.03 }),
    tapa('delante', 'rejilla', 'rejilla', 0.022, false, { bisel: 0.03, marco: 'plastico', marcoSale: 0.04, marcoAncho: 0.06 }),
    tapa('detras', 'piloto', 'piloto', 0.045, true, { bisel: 0.12, marco: 'plastico', marcoSale: 0.025 }),
    tapa('detras', 'matricula', 'matricula', 0.02, false, { marco: 'plastico', marcoSale: 0.012, marcoAncho: 0.05 }),
    { tapa: 'delante', esquinas: [1, 3], u: [L.faro.u[0], L.faro.u[1] * 0.6], v: [L.faro.v[0] - 0.22, L.faro.v[0] - 0.06], material: 'intermitente', sale: 0.035, bisel: 0.12, espejo: true },
    { tapa: 'detras', esquinas: [1, 3], u: [L.piloto.u[0], L.piloto.u[1]], v: [L.piloto.v[0] - 0.2, L.piloto.v[0] - 0.05], material: 'faro', sale: 0.03, bisel: 0.12, espejo: true },
  ];
}

/** Anillo e interpolación (v) de la carrocería donde cae la coordenada z. */
function faceAt(zs, z) {
  for (let i = 0; i < zs.length - 1; i++) {
    if (z <= zs[i] && z >= zs[i + 1]) return { i, v: (zs[i] - z) / (zs[i] - zs[i + 1]), len: zs[i] - zs[i + 1] };
  }
  return null;
}

/**
 * Puertas (juntas finas), tiradores e intermitentes laterales sobre los
 * lados de la carrocería. Las puertas se colocan según las ventanas.
 */
function bodySides(base) {
  const zs = base.carroceria.map((a) => a[0]);
  const cab = base.cabina;
  const div = base.ventanas ?? 2;
  const z1 = cab[1][0], z2 = cab[2][0];
  const juntas = [cab[0][0] - 0.02];
  if (div === 1) juntas.push(z1 + (z2 - z1) * 0.8);
  else for (let k = 1; k <= Math.min(div, 2); k++) juntas.push(z1 + ((z2 - z1) * k) / div);
  const out = [];
  const strip = (z, j, u) => {
    const f = faceAt(zs, z);
    if (!f) return;
    const dv = 0.007 / f.len;
    out.push({ cara: [f.i, j], u, v: [Math.max(0, f.v - dv), Math.min(1, f.v + dv)], material: 'rejilla', sale: 0.004, espejo: true });
  };
  for (const z of juntas) {
    strip(z, 1, [0.12, 1]);
    strip(z, 2, [0, 0.9]);
  }
  // Tirador detrás de cada junta delantera de puerta.
  for (const z of juntas.slice(0, -1)) {
    const f = faceAt(zs, z - 0.12);
    if (!f) continue;
    const dv = 0.07 / f.len;
    out.push({ cara: [f.i, 2], u: [0.5, 0.64], v: [Math.max(0, f.v - dv), Math.min(1, f.v + dv)], material: 'plastico', sale: 0.025, espejo: true });
  }
  // Intermitente lateral, detrás de la rueda delantera.
  const fi = faceAt(zs, base.ruedas.z[0] - base.ruedas.radio * 1.7);
  if (fi) {
    const dv = 0.035 / fi.len;
    out.push({ cara: [fi.i, 2], u: [0.12, 0.26], v: [fi.v - dv, fi.v + dv], material: 'intermitente', sale: 0.02, espejo: true });
  }
  return out;
}

/** Aleta sobre una rueda (bloque en pareja: se copia al otro lado). */
function fender(id, zc, r, x0, x1, top, material) {
  const ring = (dz, y) => ({ z: zc + dz, puntos: [[x0, y], [x1, y], [x1 + 0.01, y + 0.07], [x0 + 0.04, y + 0.1]] });
  return {
    id, material, modo: 'par', limite: 0.3, editables: { puntos: [1, 2] },
    anillos: [ring(r * 1.45, r * 1.35), ring(r * 1.0, top - 0.08), ring(0, top), ring(-r * 1.0, top - 0.08), ring(-r * 1.45, r * 1.35)],
  };
}

function bumper(id, z0, z1, y0, y1, w, material, exterior) {
  const tapa = exterior === 0 ? 'delante' : 'detras';
  const detalles = exterior === 0
    ? [
      { tapa, esquinas: [1, 3], u: [0.3, 0.7], v: [0.18, 0.62], material: 'rejilla', sale: 0.02, bisel: 0.04 },
      { tapa, esquinas: [1, 3], u: [0.05, 0.16], v: [0.3, 0.6], material: 'faro', sale: 0.04, bisel: 0.16, marco: 'cromo', marcoSale: 0.022, espejo: true },
    ]
    : [
      { tapa, esquinas: [1, 3], u: [0.04, 0.13], v: [0.35, 0.62], material: 'piloto', sale: 0.035, bisel: 0.16, marco: 'cromo', marcoSale: 0.02, espejo: true },
      { tapa, esquinas: [1, 3], u: [0.32, 0.68], v: [0.12, 0.3], material: 'rejilla', sale: 0.018, bisel: 0.04 },
    ];
  return {
    id, material, limite: 0.25, editables: { anillos: [exterior], puntos: [2, 3, 4] }, detalles,
    anillos: [z0, z1].map((z) => ({ z, puntos: [[0, y0], [w, y0], [w + 0.02, y1 - 0.03], [w - 0.06, y1], [0, y1]] })),
  };
}

/** Medidas útiles que se calculan de la base (las usan extra() y las piezas). */
export function medidas(base) {
  const c = base.carroceria;
  const f = c[0], r = c[c.length - 1];
  const ancho = Math.max(...c.map((a) => a[3]));
  const cintura = Math.max(...c.map((a) => a[2]));
  const suelo = Math.min(...c.map((a) => a[1]));
  return { delante: f[0], detras: r[0], ancho, cintura, suelo, frente: f, cola: r };
}

/** Convierte una base descrita con medidas en la lista de bloques del coche. */
export function buildBlocks(base) {
  const f = { ...FORMA, ...base.forma };
  const m = medidas(base);
  const { radio: R, ancho: anchoRueda, x: xr, z: zr } = base.ruedas;
  const blocks = [];

  // Bajos: el chasis oscuro que asoma entre las ruedas.
  const yb = Math.max(0.14, R * 0.7);
  const tb = m.suelo + 0.08;
  blocks.push({
    id: 'bajos', material: 'plastico', limite: 0.2, editables: false,
    anillos: [
      { z: m.delante - 0.13, puntos: [[0, yb + 0.06], [m.ancho * 0.53, yb + 0.06], [m.ancho * 0.58, tb - 0.02], [0, tb - 0.02]] },
      { z: m.delante - 0.29, puntos: [[0, yb], [m.ancho * 0.61, yb], [m.ancho * 0.64, tb], [0, tb]] },
      { z: m.detras + 0.29, puntos: [[0, yb], [m.ancho * 0.61, yb], [m.ancho * 0.64, tb], [0, tb]] },
      { z: m.detras + 0.13, puntos: [[0, yb + 0.06], [m.ancho * 0.53, yb + 0.06], [m.ancho * 0.58, tb - 0.02], [0, tb - 0.02]] },
    ],
  });

  blocks.push({
    id: 'carroceria', material: 'pintura', limite: 0.4,
    anillos: base.carroceria.map(([z, suelo, alto, ancho]) => ({ z, puntos: bodySection(suelo, alto, ancho, f) })),
    detalles: [...bodyLights(base.luces), ...bodySides(base)],
  });

  blocks.push({
    id: 'cabina', material: base.cabinaMaterial ?? 'techo', limite: 0.45,
    anillos: base.cabina.map(([z, b, alto, wb, wt]) => ({ z, puntos: [[0, b], [wb, b], [wt, alto]] })),
    detalles: cabinWindows(base.ventanas ?? 2, base.cabinaOpciones),
  });

  // Material propio: copia el de serie (base.aletas.material) o el color elegido.
  const matAleta = 'aleta';
  const x0 = xr - anchoRueda / 2, x1 = xr + anchoRueda / 2 + 0.02;
  const top = base.aletas?.alto ?? 2 * R + 0.12;
  blocks.push(fender('aletaDelantera', zr[0], R, x0, x1, top, matAleta));
  blocks.push(fender('aletaTrasera', zr[1], R, x0, x1, top, matAleta));

  const pb = base.paragolpes ?? {};
  const matPar = 'paragolpes'; // igual: copia pb.material o el color elegido
  const [d0, d1] = pb.alto ?? [-0.2, 0.04];
  const wf = m.frente[3] + 0.04, wr = m.cola[3] + 0.04;
  blocks.push(bumper('paragolpesDelantero', m.delante + 0.13, m.delante - 0.07, m.frente[1] + d0, m.frente[1] + d1, wf, matPar, 0));
  blocks.push(bumper('paragolpesTrasero', m.detras + 0.04, m.detras - 0.14, m.cola[1] + d0, m.cola[1] + d1, wr, matPar, 1));

  if (base.extra) blocks.push(...base.extra(m));
  return blocks;
}
