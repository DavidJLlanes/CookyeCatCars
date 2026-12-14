import * as THREE from 'three';
import { sampleCurve, smoothstep, catmull } from './curves.js';
import { CONTROL_POINTS } from './controlPoints.js';

// Generador de carrocerías: convierte la descripción de una base
// (src/model/bases/) en una malla simétrica con grupos de material.

// ---------------------------------------------------------------------------
// Sección transversal
// ---------------------------------------------------------------------------

// Versión de la topología de la malla. Si cambia, la escultura guardada (que
// va por índice de vértice) deja de valer y se descarta al cargar.
export const MESH_VERSION = 2;

// La media sección (lado derecho) va del centro de los bajos al centro del
// techo pasando por estos tramos. Cada tramo tiene un número fijo de muestras,
// así todos los anillos tienen los mismos vértices y la malla es una rejilla.
const SEGMENTS = [
  { n: 4, zona: 'bajos' },        // P0 → P1: suelo
  { n: 3, zona: 'bajos' },        // P1 → P2: hasta la talonera
  { n: 6, zona: 'costado' },      // P2 → P3: costado inferior (puertas)
  { n: 5, zona: 'costadoAlto' },  // P3 → P4: hasta la línea de carácter
  { n: 2, zona: 'hombro' },       // P4 → P5: arista del hombro
  { n: 5, zona: 'cubierta' },     // P5 → P6: capó / cintura
  { n: 7, zona: 'ventanilla' },   // P6 → P7: lateral del habitáculo
  { n: 8, zona: 'techo' },        // P7 → P8: techo / parabrisas
];
const HALF = SEGMENTS.reduce((s, g) => s + g.n, 0); // muestras de la media sección (sin P8)
export const RING = HALF * 2; // vértices por anillo
const SEG_START = [];
const SEG_OF = [];
{
  let k = 0;
  SEGMENTS.forEach((g, i) => {
    SEG_START.push(k);
    for (let j = 0; j < g.n; j++) SEG_OF[k++] = i;
  });
  SEG_OF[HALF] = SEGMENTS.length - 1;
}
// Primer vértice de cada tramo, por nombre de su punto inicial.
const K = { suelo: SEG_START[0], bajo: SEG_START[1], talonera: SEG_START[2], costado: SEG_START[3], caracter: SEG_START[4], hombro: SEG_START[5], cintura: SEG_START[6], techo: SEG_START[7] };

// Alturas de la sección por nombre (para los puntos de control).
const LINEAS = { suelo: 0, bajo: K.bajo, talonera: K.talonera, costado: K.costado, caracter: K.caracter, hombro: K.hombro, cintura: K.cintura, techo: K.techo };

export const curveMax = (c) => Math.max(...c.map((p) => p[1]));

// Frontal y trasera por defecto (alturas relativas entre bajos y cubierta,
// anchos relativos al semiancho). Cada base puede cambiar cualquier valor.
const FRONTAL = {
  faros: 'matriz',         // estilo de faro (HEADLIGHTS en details/lamps.js)
  farosAltura: 0,          // subir (+) o bajar (-) los faros, en metros
  parrilla: [0.28, 0.62],  // banda de altura de la parrilla
  parrillaAncho: 0.56,
  toma: [0.07, 0.22],      // toma inferior
  tomaAncho: 0.78,
  inclinacion: 0.16,       // el capó retrasado respecto al paragolpes (m/m)
};
const TRASERA = {
  pilotos: 'barra',        // estilo de piloto (TAILLIGHTS en details/lamps.js)
  pilotosAltura: 0,
  barraLuz: true,          // tira de luz de lado a lado (si el estilo la admite)
  difusor: 0.2,
  inclinacion: 0.12,
};

/** Ajustes del frontal y la zaga de una base, con los valores por defecto. */
export const frontalOf = (base) => ({ ...FRONTAL, ...base.frontal });
export const traseraOf = (base) => ({ ...TRASERA, ...base.trasera });

/**
 * Medidas del habitáculo de una base, para colocar las lunas.
 * t va de 0 (morro) a 1 (trasera); las alturas en metros.
 */
export function greenhouseOf(base) {
  const gh = (t) => Math.max(0, sampleCurve(base.habitaculo, t));
  const ghMax = curveMax(base.habitaculo);
  let tFlat0 = 1, tFlat1 = 0;
  for (let t = 0; t <= 1; t += 0.002) {
    if (gh(t) > ghMax * 0.85) { tFlat0 = Math.min(tFlat0, t); tFlat1 = Math.max(tFlat1, t); }
  }
  let tWs = tFlat0; // parabrisas a media altura
  for (let t = tFlat0; t > 0; t -= 0.002) { if (gh(t) < ghMax * 0.5) { tWs = t; break; } }
  let tCowl = 0; // base del parabrisas
  for (let t = tFlat0; t > 0; t -= 0.002) { if (gh(t) < 0.03) { tCowl = t; break; } }
  let tTail = 1; // fin del habitáculo por detrás (1 si llega a la trasera)
  for (let t = tFlat1; t <= 1; t += 0.002) { if (gh(t) < 0.03) { tTail = t; break; } }
  const at = (t) => sectionPoints(base, t).pts;
  return {
    ghMax, tFlat0, tFlat1, tWs, tCowl, tTail,
    tB: tFlat0 + (tFlat1 - tFlat0) * 0.38,
    hatch: tTail >= 0.999, // la zaga es un portón vertical
    gh,
    /** Línea de cintura (base de las ventanillas). */
    cintura: (t) => at(t)[6],
    /** Borde lateral del techo. */
    techoLado: (t) => at(t)[7],
    /** Centro del techo. */
    techoCentro: (t) => at(t)[8],
  };
}

/** Puntos de control de la media sección en la estación t. */
/**
 * Forma de la sección transversal (valores por defecto). Una base o el estilo
 * global (model/style.js) pueden cambiarlos con `seccion`:
 * - fondo: ancho del suelo plano (fracción del semiancho).
 * - esquinaBaja: [x, alto] de la esquina inferior (x en fracción del
 *   semiancho; alto en fracción del costado, con tope esquinaBajaMax).
 * - hombro: [x, alto] del hombro bajo la cubierta (igual que esquinaBaja).
 * - borde: x del borde superior de la cubierta.
 * - baseHabitaculo: ancho de la base del habitáculo (fracción del semiancho).
 * - bombeo: cuánto se abomban capó, techo y maletero (m).
 */
export const SECCION = {
  fondo: 0.86,
  esquinaBaja: [0.975, 0.12], esquinaBajaMax: 0.07,
  hombro: [0.988, 0.14], hombroMax: 0.075,
  borde: 0.955,
  baseHabitaculo: 0.8,
  bombeo: 0.035,
};

function sectionPoints(base, t) {
  const S = { ...SECCION, ...base.seccion };
  // Aletas: el hombro sube y sale un poco sobre cada rueda.
  const L = base.largo;
  let aleta = 0;
  for (const te of base.ruedas.ejes) {
    const d = ((t - te) * L) / (base.ruedas.radio * 2.1);
    if (Math.abs(d) < 1) aleta = Math.max(aleta, (1 - d * d) ** 2);
  }
  const fender = aleta * (base.aletas ?? 0.05);
  const w = sampleCurve(base.semiAncho, t) + fender * 0.35;
  const bot = sampleCurve(base.bajos, t);
  const deck = sampleCurve(base.cubierta, t);
  const gh = Math.max(0, sampleCurve(base.habitaculo, t));
  const ghn = smoothstep(0, curveMax(base.habitaculo) * 0.75, gh);
  const gw = w * S.baseHabitaculo; // base del habitáculo
  const rw = gw * base.anchoTecho;
  const crown = S.bombeo;
  const side = deck - bot;

  return {
    w, bot, deck, gh, fender,
    pts: [
      [0, bot],
      [w * S.fondo, bot],
      [w * S.esquinaBaja[0], bot + Math.min(S.esquinaBajaMax, side * S.esquinaBaja[1])],
      [w, bot + side * 0.42 + fender * 0.4],
      [w * S.hombro[0], deck - Math.min(S.hombroMax, side * S.hombro[1]) + fender],
      [w * S.borde, deck - 0.018 + fender * 0.75],
      [gw, deck + crown],
      // Sin habitáculo, P7 se queda entre P6 y P8 para que el capó salga liso.
      [gw * 0.5 + (rw - gw * 0.5) * ghn, deck + crown * 1.25 + gh * 0.94],
      [0, deck + crown * 1.4 + gh],
    ],
  };
}

/** Muestrea la media sección: devuelve HALF + 1 puntos [x, y]. */
function sampleHalfSection(pts) {
  const last = pts.length - 1;
  const P = (i) => {
    if (i < 0) return [-pts[-i][0], pts[-i][1]];
    if (i > last) { const m = pts[2 * last - i]; return [-m[0], m[1]]; }
    return pts[i];
  };
  const out = [];
  SEGMENTS.forEach((g, i) => {
    for (let j = 0; j < g.n; j++) out.push(catmull(P(i - 1), P(i), P(i + 1), P(i + 2), j / g.n, [0, 0]));
  });
  out.push([0, pts[last][1]]);
  return out;
}

// ---------------------------------------------------------------------------
// Malla
// ---------------------------------------------------------------------------

// Materiales de la carrocería (índices de los grupos de la geometría).
export const MAT = { carroceria: 0, cristal: 1, faro: 2, piloto: 3, plastico: 4, junta: 5, techo: 6, led: 7, rejilla: 8, marco: 9 };

const CAP_RINGS = 7; // anillos concéntricos que cierran morro y zaga

/**
 * Genera la carrocería de una base.
 *
 * Devuelve la geometría (con grupos por material), los puntos de control
 * (como índices de vértice) y la posición de las ruedas. La malla es simétrica
 * respecto a x = 0: el vértice r de un anillo tiene su gemelo en (RING - r) % RING.
 *
 * Orden de los vértices: anillos del cuerpo, anillos de la tapa del morro,
 * anillos de la tapa de la zaga, centro del morro y centro de la zaga.
 */
export function buildCar(base, { rings = 260 } = {}) {
  const L = base.largo;
  const front = frontalOf(base);
  const rear = traseraOf(base);
  const capN = CAP_RINGS - 1;
  const totalRings = rings + capN * 2;
  const nVerts = totalRings * RING + 2;
  const positions = new Float32Array(nVerts * 3);
  const cats = new Uint8Array(nVerts);
  const wheelZ = base.ruedas.ejes.map((t) => L / 2 - t * L);
  const archR = base.ruedas.radio * 1.1;
  const archY = base.ruedas.radio;
  const ghMax = curveMax(base.habitaculo);

  // Pendiente del habitáculo en m/m (para detectar parabrisas y luneta).
  const ghSlope = (t) => {
    const e = 0.004;
    return (sampleCurve(base.habitaculo, Math.min(1, t + e)) - sampleCurve(base.habitaculo, Math.max(0, t - e))) / (2 * e * L);
  };
  // Zona de techo plano y pilar B (en su primer tercio).
  let tFlat0 = 1, tFlat1 = 0;
  for (let t = 0; t <= 1; t += 0.002) {
    if (sampleCurve(base.habitaculo, t) > ghMax * 0.85) { tFlat0 = Math.min(tFlat0, t); tFlat1 = Math.max(tFlat1, t); }
  }
  const tB = tFlat0 + (tFlat1 - tFlat0) * 0.38;
  let tWs = tFlat0; // parabrisas: donde el habitáculo está a media altura
  for (let t = tFlat0; t > 0; t -= 0.002) { if (sampleCurve(base.habitaculo, t) < ghMax * 0.5) { tWs = t; break; } }

  // Más anillos cerca de morro y zaga, donde la curvatura es mayor.
  const tOf = Array.from({ length: rings }, (_, i) => {
    const u = i / (rings - 1);
    return u - (0.62 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI);
  });
  const ringAt = (t) => {
    let best = 0;
    for (let i = 1; i < rings; i++) if (Math.abs(tOf[i] - t) < Math.abs(tOf[best] - t)) best = i;
    return best;
  };

  // Juntas de puertas: delante de la puerta, pilar B (si es de 4 puertas) y detrás.
  const [ax0, ax1] = base.ruedas.ejes;
  const archT = (base.ruedas.radio * 1.3) / L;
  const tDoor0 = Math.max(ax0 + archT, tWs - 0.03);
  const tDoor1 = Math.min(ax1 - archT, tFlat1 + 0.02);
  const gapT = base.puertas === 2 ? [tDoor0, tDoor1] : [tDoor0, tB, tDoor1];
  const gapRings = new Set(gapT.map(ringAt));

  // Datos de cada anillo que necesita la asignación de materiales.
  const ringInfo = [];
  const circ = (q) => Math.sqrt(1 - (1 - Math.min(1, q)) ** 2);

  for (let i = 0; i < rings; i++) {
    const t = tOf[i];
    const z0 = L / 2 - t * L;
    const sec = sectionPoints(base, t);
    const half = sampleHalfSection(sec.pts);

    // Morro y zaga: esquinas redondeadas en planta (radio grande) y aristas
    // del paragolpes (radio pequeño). El frontal queda casi plano, con su
    // propia superficie para faros y parrilla.
    const d = Math.min(t, 1 - t) * L;
    const fx = 0.72 + 0.28 * circ(d / (base.radioPlanta ?? 0.38));
    const fy = 0.9 + 0.1 * circ(d / 0.07);
    const cy = (sec.bot + sec.deck) / 2;
    const slope = Math.abs(ghSlope(t));
    const isFront = t < 0.5;
    const rake = (isFront ? front.inclinacion : rear.inclinacion) * (1 - smoothstep(0, 0.4, d));
    const botS = cy + (sec.bot - cy) * fy;
    const deckS = cy + (sec.deck - cy) * fy;
    const rakeZ = (y) => z0 + (isFront ? -1 : 1) * rake * Math.max(0, y - botS);
    ringInfo.push({ t, botS, deckS, sec, slope, rakeZ });

    for (let k = 0; k <= HALF; k++) {
      let [x, y] = half[k];
      x *= fx;
      y = cy + (y - cy) * fy;
      // Frontal inclinado: lo alto queda más atrás que el paragolpes.
      const z = rakeZ(y);
      const seg = SEG_OF[k];

      // Pasos de rueda.
      let arch = false;
      if (seg <= 3) {
        for (const wz of wheelZ) {
          const dz = z - wz;
          if (Math.abs(dz) >= archR) continue;
          const arcTop = Math.min(archY + Math.sqrt(archR * archR - dz * dz), sec.deck + sec.fender - 0.08);
          if (y >= arcTop) continue;
          // Comparado con el ancho real en esa estación (fx: esquinas en planta).
          const wgt = smoothstep(sec.w * fx * 0.5, sec.w * fx * 0.64, x);
          if (wgt <= 0) continue;
          y += (arcTop - y) * wgt;
          if (x < sec.w * fx * 0.9) arch = true; // interior del paso de rueda
        }
      }
      setVertex(i, k, x, y, z);
      cats[i * RING + k] = arch ? MAT.plastico : 255; // 255: se decide después
    }
  }

  function setVertex(ring, k, x, y, z) {
    const o = (ring * RING + k) * 3;
    positions[o] = x; positions[o + 1] = y; positions[o + 2] = z;
    if (k > 0 && k < HALF) {
      const ol = (ring * RING + RING - k) * 3; // gemelo izquierdo
      positions[ol] = -x; positions[ol + 1] = y; positions[ol + 2] = z;
    }
  }
  const P = (ring, k) => { const o = (ring * RING + k) * 3; return [positions[o], positions[o + 1], positions[o + 2]]; };

  // Tapas de morro y zaga: anillos concéntricos hacia un centro, un poco
  // abombados. Repiten la forma del último anillo, así los tramos (bajos,
  // costado…) siguen valiendo para colocar faros, parrilla y pilotos.
  const frontCenter = totalRings * RING;
  const rearCenter = frontCenter + 1;
  const caps = [
    { edge: 0, first: rings, center: frontCenter, dir: 1, info: ringInfo[0] },
    { edge: rings - 1, first: rings + capN, center: rearCenter, dir: -1, info: ringInfo[rings - 1] },
  ];
  for (const cap of caps) {
    const { botS, deckS, rakeZ } = cap.info;
    const cy = botS + (deckS - botS) * 0.45;
    for (let j = 1; j <= capN; j++) {
      const s = 1 - j / CAP_RINGS;
      const ring = cap.first + j - 1;
      for (let k = 0; k <= HALF; k++) {
        const [x, y] = P(cap.edge, k);
        const yIn = cy + (y - cy) * s;
        setVertex(ring, k, x * s, yIn, rakeZ(yIn) + cap.dir * 0.01 * (1 - s * s));
        cats[ring * RING + k] = 255;
      }
    }
    positions[cap.center * 3] = 0;
    positions[cap.center * 3 + 1] = cy;
    positions[cap.center * 3 + 2] = rakeZ(cy) + cap.dir * 0.01;
    cap.cy = cy;
  }

  // Materiales por vértice (lado derecho y copia al izquierdo).
  const rearInfo = ringInfo[rings - 1];
  const frontInfo = ringInfo[0];
  for (let ring = 0; ring < totalRings; ring++) {
    const isCap = ring >= rings;
    const inf = !isCap ? ringInfo[ring] : ring < rings + capN ? frontInfo : rearInfo;
    for (let k = 0; k <= HALF; k++) {
      const v = ring * RING + k;
      if (cats[v] === 255) {
        const [x, y, z] = P(ring, k);
        cats[v] = materialAt(x, y, z, k, inf, isCap ? null : ring);
      }
      if (k > 0 && k < HALF) cats[ring * RING + RING - k] = cats[v];
    }
  }
  cats[frontCenter] = MAT.carroceria;
  cats[rearCenter] = MAT.carroceria;

  function materialAt(x, y, z, k, inf, ring) {
    const { t, sec, slope } = inf;
    const seg = SEG_OF[k];
    const zona = SEGMENTS[seg].zona;
    const isLow = zona === 'bajos';

    if (isLow) return MAT.plastico;
    if (zona === 'costado' && k < K.talonera + 2) return MAT.plastico; // faldón lateral
    if (ring == null) return MAT.carroceria;

    // Las lunas no son parte de la malla: son parches con su forma dibujada
    // (ver details/glass.js), así tienen contornos limpios.
    if ((zona === 'costado' || zona === 'costadoAlto' || zona === 'hombro') && gapRings.has(ring) && k > K.talonera) return MAT.junta;
    if (base.lona && t > base.lona[0] && t < base.lona[1] && (zona === 'ventanilla' || zona === 'techo')) return MAT.plastico; // lona
    if (zona === 'techo' && sec.gh > ghMax * 0.6) return MAT.techo;
    return MAT.carroceria;
  }

  // Juntas: hundidas un poco para que se lean como ranuras.
  for (let ring = 0; ring < rings; ring++) {
    for (let k = 0; k <= HALF; k++) {
      if (cats[ring * RING + k] !== MAT.junta) continue;
      const [x, y, z] = P(ring, k);
      setVertex(ring, k, x - 0.004, y, z);
    }
  }

  // Triángulos agrupados por material. El material de cada cuadrilátero es el
  // del vértice con menor índice de media sección, así ambos lados coinciden.
  const byMat = Array.from({ length: Object.keys(MAT).length }, () => []);
  const halfIdx = (r) => (r <= HALF ? r : RING - r);
  const strip = (ra, rb) => {
    for (let r = 0; r < RING; r++) {
      const rn = (r + 1) % RING;
      const a = ra * RING + r, b = ra * RING + rn, c = rb * RING + r, d = rb * RING + rn;
      const ref = halfIdx(r) < halfIdx(rn) ? a : b;
      const refIn = halfIdx(r) < halfIdx(rn) ? c : d;
      // En las tapas manda el anillo interior (los faros y la parrilla se ven de frente).
      const m = ra >= rings || rb >= rings ? cats[refIn] : cats[ref];
      byMat[m].push(a, c, b, b, c, d);
    }
  };
  for (let i = 0; i < rings - 1; i++) strip(i, i + 1);
  for (const cap of caps) {
    // Del borde hacia dentro. El orden se invierte en el morro para que las
    // caras miren hacia fuera.
    let prev = cap.edge;
    for (let j = 0; j < capN; j++) {
      const ring = cap.first + j;
      if (cap.dir > 0) strip(ring, prev); else strip(prev, ring);
      prev = ring;
    }
    for (let r = 0; r < RING; r++) {
      const rn = (r + 1) % RING;
      const a = prev * RING + r, b = prev * RING + rn;
      const m = cats[halfIdx(r) < halfIdx(rn) ? a : b];
      if (cap.dir > 0) byMat[m].push(cap.center, a, b);
      else byMat[m].push(cap.center, b, a);
    }
  }
  const indices = [];
  const geometry = new THREE.BufferGeometry();
  byMat.forEach((list, mat) => {
    if (!list.length) return; // sin grupos vacíos (el path tracer no los admite)
    geometry.addGroup(indices.length, list.length, mat);
    for (const v of list) indices.push(v);
  });
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  // UV planas vistas de frente (bastan para el panal de la parrilla).
  const uv = new Float32Array(nVerts * 2);
  for (let v = 0; v < nVerts; v++) { uv[v * 2] = positions[v * 3] * 9; uv[v * 2 + 1] = positions[v * 3 + 1] * 9; }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Estructura de la malla, para versiones simplificadas (ver CarModel.setFaceted).
  geometry.userData.layout = { rings, RING, HALF, cats, frontCenter, rearCenter };

  // Puntos de control (catálogo en controlPoints.js): índice de vértice.
  const vtx = (t, k) => ringAt(Math.min(1, Math.max(0, t))) * RING + k;
  const g = { tWs, tCab: (tFlat0 + tFlat1) / 2, tFlat0, tFlat1, ejes: base.ruedas.ejes };
  const controlPoints = CONTROL_POINTS.map((c) => {
    if (c.punta) return { nombre: c.nombre, central: true, index: c.punta === 'morro' ? frontCenter : rearCenter };
    const k0 = c.linea === 'arriba' ? HALF : LINEAS[c.linea];
    const k = c.central ? k0 : Math.min(HALF - 1, Math.max(1, k0 + (c.ajuste ?? 0)));
    return { nombre: c.nombre, central: !!c.central, index: vtx(c.t(g), k) };
  });

  const wheels = [];
  for (const t of base.ruedas.ejes) {
    const z = L / 2 - t * L;
    const x = sectionPoints(base, t).w - base.ruedas.ancho / 2 - 0.025;
    wheels.push({ pos: new THREE.Vector3(x, base.ruedas.radio, z), lado: 1 });
    wheels.push({ pos: new THREE.Vector3(-x, base.ruedas.radio, z), lado: -1 });
  }

  // Punto de la superficie lateral (lado derecho) a la altura y en la estación t.
  const sideAt = (t, y) => {
    const ring = ringAt(t);
    let best = null;
    for (let k = K.talonera; k <= K.cintura; k++) {
      const p = P(ring, k);
      if (!best || Math.abs(p[1] - y) < Math.abs(best[1] - y)) best = p;
    }
    return best;
  };

  // Accesorios fijos que siguen a la carrocería: retrovisores, manillas y escapes.
  const extras = [];
  const pair = (tipo, x, y, z) => {
    extras.push({ tipo, pos: new THREE.Vector3(x, y, z), lado: 1 });
    extras.push({ tipo, pos: new THREE.Vector3(-x, y, z), lado: -1 });
  };
  {
    const tm = tWs + 0.03;
    const sec = sectionPoints(base, tm);
    pair('retrovisor', sec.w * 0.8 + 0.02, sec.deck + 0.1, L / 2 - tm * L);
    // Manillas: cerca del borde trasero de cada puerta, bajo la línea de carácter.
    const doors = base.puertas === 2 ? [tDoor1] : [tB, tDoor1];
    for (const td of doors) {
      const t = td - 0.07 / L * 1.2;
      const s = sectionPoints(base, t);
      const y = s.deck - Math.min(0.13, (s.deck - s.bot) * 0.22);
      const p = sideAt(t, y);
      pair('manilla', p[0], p[1], p[2]);
    }
    const te = 0.993;
    const se = sectionPoints(base, te);
    const ze = -L / 2 + 0.01;
    pair('escape', se.w * 0.5, se.bot + 0.08, ze);
  }

  return { geometry, controlPoints, wheels, extras };
}

/** Gemelo simétrico de un vértice de anillo. */
export function mirrorIndex(index) {
  const ring = Math.floor(index / RING);
  const r = index % RING;
  return ring * RING + ((RING - r) % RING);
}

/**
 * Marco de referencia de una base: medidas útiles para colocar piezas sin
 * conocer la malla (posición a lo largo, ancho, alturas…). t va de 0 (morro) a 1.
 */
/**
 * Dónde va el faro (cual = 'faros') o el piloto ('pilotos') del lado derecho
 * (x > 0) para una unidad de tamaño [ancho, alto]: en la esquina superior del
 * frontal o de la zaga. Devuelve { punto, normal, w }: un punto sobre el plano
 * del frontal, hacia dónde mira la unidad y el semiancho útil del frontal.
 * Lo usan los parches de details/index.js y las piezas de faros y pilotos.
 * Opciones (las da cada estilo de lamps.js): dentro, cuánto se mete hacia el
 * centro (fracción del ancho de la unidad); envolver, cuánto mira hacia el
 * lado (0 = de frente); subir, desplazamiento vertical (m).
 */
export function lampMount(base, frame, cual, [ancho, alto], { dentro = 0, envolver = 0.5, subir = 0 } = {}) {
  const front = cual === 'faros';
  const t = front ? 0.01 : 0.99;
  const bot = frame.bajos(t);
  const deck = frame.cubierta(t);
  const w = frame.semiAncho(front ? 0.03 : 0.97) * 0.86;
  const zFront = frame.zAt(front ? 0 : 1);
  const cfg = front ? frontalOf(base) : traseraOf(base);
  const y = deck - alto * 0.5 - (front ? 0.015 : 0.04) + (front ? cfg.farosAltura : cfg.pilotosAltura) + subir;
  const z = zFront + (front ? -1 : 1) * cfg.inclinacion * Math.max(0, y - bot);
  return {
    punto: new THREE.Vector3(w * 0.98 - ancho * (0.42 + dentro), y, z),
    normal: new THREE.Vector3(envolver, front ? 0.3 : 0.25, front ? 1 : -1).normalize(),
    w,
    inclinacion: cfg.inclinacion,
  };
}

export function carFrame(base) {
  const L = base.largo;
  const ghMax = curveMax(base.habitaculo);
  let tRoof0 = 1, tRoof1 = 0;
  for (let t = 0; t <= 1; t += 0.002) {
    if (sampleCurve(base.habitaculo, t) > ghMax * 0.85) { tRoof0 = Math.min(tRoof0, t); tRoof1 = Math.max(tRoof1, t); }
  }
  const frame = {
    largo: L,
    zAt: (t) => L / 2 - t * L,
    semiAncho: (t) => sampleCurve(base.semiAncho, t),
    semiAnchoTecho: (t) => sampleCurve(base.semiAncho, t) * (base.seccion?.baseHabitaculo ?? SECCION.baseHabitaculo) * base.anchoTecho,
    bajos: (t) => sampleCurve(base.bajos, t),
    cubierta: (t) => sampleCurve(base.cubierta, t),
    techo: (t) => sampleCurve(base.cubierta, t) + Math.max(0, sampleCurve(base.habitaculo, t)),
    techoDesde: tRoof0,
    techoHasta: tRoof1,
    ejes: base.ruedas.ejes,
    /**
     * Semiancho real en planta en la estación t: igual que semiAncho, pero con
     * las esquinas redondeadas de morro y zaga (sirve para seguir el contorno).
     */
    planta: (t) => {
      const d = Math.min(t, 1 - t) * L;
      const q = Math.min(1, d / (base.radioPlanta ?? 0.38));
      return sampleCurve(base.semiAncho, t) * (0.72 + 0.28 * Math.sqrt(1 - (1 - q) ** 2));
    },
    /**
     * Semiancho real de la carrocería sin deformar en la estación t y a la
     * altura y (incluye las esquinas redondeadas y el redondeo inferior).
     * Sirve para que faldones y piezas bajas se pongan pegados a la chapa.
     */
    contorno: (t, y) => {
      const sec = sectionPoints(base, t);
      const half = sampleHalfSection(sec.pts);
      const d = Math.min(t, 1 - t) * L;
      const circ = (q) => Math.sqrt(1 - (1 - Math.min(1, q)) ** 2);
      const fx = 0.72 + 0.28 * circ(d / (base.radioPlanta ?? 0.38));
      const fy = 0.9 + 0.1 * circ(d / 0.07);
      const cy = (sec.bot + sec.deck) / 2;
      const pts = half.map(([x, yy]) => [x * fx, cy + (yy - cy) * fy]);
      const yq = Math.max(y, pts[0][1] + 0.005);
      for (let k = 0; k < pts.length - 1; k++) {
        const [xa, ya] = pts[k], [xb, yb] = pts[k + 1];
        if ((ya - yq) * (yb - yq) <= 0 && ya !== yb) return xa + ((yq - ya) / (yb - ya)) * (xb - xa);
      }
      return sec.w * fx;
    },
    /**
     * Punto de la chapa sin deformar en la estación t y la altura y, lado
     * derecho: [x, z]. Como contorno, pero con la inclinación del frontal y
     * de la zaga (lo alto del morro queda más atrás). Sirve para piezas que
     * envuelven el morro o la zaga, como los paragolpes.
     */
    superficie: (t, y) => {
      const front = t < 0.5;
      const d = Math.min(t, 1 - t) * L;
      const sec = sectionPoints(base, t);
      const circ = (q) => Math.sqrt(1 - (1 - Math.min(1, q)) ** 2);
      const fy = 0.9 + 0.1 * circ(d / 0.07);
      const cy = (sec.bot + sec.deck) / 2;
      const botS = cy + (sec.bot - cy) * fy;
      const incl = (front ? frontalOf(base).inclinacion : traseraOf(base).inclinacion) * (1 - smoothstep(0, 0.4, d));
      return [frame.contorno(t, y), L / 2 - t * L + (front ? -1 : 1) * incl * Math.max(0, y - botS)];
    },
    radioRueda: base.ruedas.radio,
    anchoRueda: base.ruedas.ancho,
    /** Montaje de faros o pilotos: ver lampMount. */
    montajeLuz: (cual, tamano, opts) => lampMount(base, frame, cual, tamano, opts),
  };
  return frame;
}
