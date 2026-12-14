import * as THREE from 'three';

// ---------------------------------------------------------------------------
// Curvas
// ---------------------------------------------------------------------------

/**
 * Interpolación cúbica monótona (Fritsch–Carlson) de una curva [[t, v], ...].
 * Pasa por todos los puntos, no hace "rebotes" entre ellos y mantiene la
 * pendiente continua, así que la superficie sale lisa.
 */
export function sampleCurve(curve, t) {
  const n = curve.length;
  if (t <= curve[0][0]) return curve[0][1];
  if (t >= curve[n - 1][0]) return curve[n - 1][1];
  let i = 1;
  while (t > curve[i][0]) i++;
  const slope = (a) => (curve[a + 1][1] - curve[a][1]) / (curve[a + 1][0] - curve[a][0]);
  const tangent = (k) => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const s0 = slope(k - 1), s1 = slope(k);
    if (s0 * s1 <= 0) return 0;
    return (2 * s0 * s1) / (s0 + s1);
  };
  const [t0, v0] = curve[i - 1];
  const [t1, v1] = curve[i];
  const h = t1 - t0;
  const u = (t - t0) / h;
  const m0 = tangent(i - 1) * h;
  const m1 = tangent(i) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}

const smoothstep = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// Catmull-Rom uniforme entre p1 y p2.
function catmull(p0, p1, p2, p3, u, out) {
  const u2 = u * u, u3 = u2 * u;
  for (let c = 0; c < 2; c++) {
    out[c] = 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2
      + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Sección transversal
// ---------------------------------------------------------------------------

// La media sección (lado derecho) va del centro de los bajos al centro del
// techo pasando por estos tramos. Cada tramo tiene un número fijo de muestras,
// así todos los anillos tienen los mismos vértices y la malla es una rejilla.
const SEGMENTS = [
  { n: 4, zona: 'bajos' },        // P0 → P1: suelo
  { n: 2, zona: 'bajos' },        // P1 → P2: hasta la talonera
  { n: 4, zona: 'costado' },      // P2 → P3: costado inferior
  { n: 4, zona: 'costadoAlto' },  // P3 → P4: hasta el hombro
  { n: 3, zona: 'cubierta' },     // P4 → P5: capó / cintura
  { n: 4, zona: 'ventanilla' },   // P5 → P6: lateral del habitáculo
  { n: 5, zona: 'techo' },        // P6 → P7: techo / parabrisas
];
const HALF = SEGMENTS.reduce((s, g) => s + g.n, 0); // muestras de la media sección (sin P7)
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

const curveMax = (c) => Math.max(...c.map((p) => p[1]));

/** Puntos de control de la media sección en la estación t. */
function sectionPoints(base, t) {
  // Aletas: el hombro sube y sale un poco sobre cada rueda.
  const L = base.largo;
  let aleta = 0;
  for (const te of base.ruedas.ejes) {
    const d = ((t - te) * L) / (base.ruedas.radio * 1.9);
    if (Math.abs(d) < 1) aleta = Math.max(aleta, (1 - d * d) ** 2);
  }
  const fender = aleta * (base.aletas ?? 0.05);
  const w = sampleCurve(base.semiAncho, t) + fender * 0.3;
  const bot = sampleCurve(base.bajos, t);
  const deck = sampleCurve(base.cubierta, t);
  const gh = Math.max(0, sampleCurve(base.habitaculo, t));
  const ghn = Math.min(1, gh / (curveMax(base.habitaculo) * 0.6));
  const gw = w * 0.8; // base del habitáculo
  const rw = gw * base.anchoTecho;
  const crown = 0.035;

  return {
    w, bot, deck, gh, fender,
    pts: [
      [0, bot],
      [w * 0.82, bot],
      [w * 0.97, bot + 0.1],
      [w, bot + (deck - bot) * 0.5 + fender * 0.5],
      [w * 0.965, deck - 0.035 + fender],
      [gw, deck + crown],
      // Sin habitáculo, P6 se queda entre P5 y P7 para que el capó salga liso.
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
export const MAT = { carroceria: 0, cristal: 1, faro: 2, piloto: 3, plastico: 4, junta: 5 };

/**
 * Genera la carrocería de una base.
 *
 * Devuelve la geometría (con grupos por material), los puntos de control
 * (como índices de vértice) y la posición de las ruedas. La malla es simétrica
 * respecto a x = 0: el vértice r de un anillo tiene su gemelo en (RING - r) % RING.
 */
export function buildCar(base, { rings = 230 } = {}) {
  const L = base.largo;
  const positions = new Float32Array((rings * RING + 2) * 3);
  const cats = new Uint8Array(rings * RING);
  const wheelZ = base.ruedas.ejes.map((t) => L / 2 - t * L);
  const archR = base.ruedas.radio * 1.14;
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
    return u - (0.6 * Math.sin(2 * Math.PI * u)) / (2 * Math.PI);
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

  for (let i = 0; i < rings; i++) {
    const t = tOf[i];
    const z = L / 2 - t * L;
    const sec = sectionPoints(base, t);
    const half = sampleHalfSection(sec.pts);

    // Morro y zaga redondeados: esquinas en planta (radio grande) y borde
    // superior/inferior del paragolpes (radio pequeño).
    const d = Math.min(t, 1 - t) * L;
    const circ = (q) => Math.sqrt(1 - (1 - Math.min(1, q)) ** 2);
    const fx = 0.62 + 0.38 * circ(d / (base.radioPlanta ?? 0.38));
    const fy = 0.6 + 0.4 * circ(d / 0.13);
    const cy = (sec.bot + sec.deck) / 2;
    const slope = Math.abs(ghSlope(t));

    for (let k = 0; k <= HALF; k++) {
      let [x, y] = half[k];
      x *= fx;
      y = cy + (y - cy) * fy;
      const seg = SEG_OF[k];
      let cat = MAT.carroceria;

      // Pasos de rueda.
      if (seg <= 3) {
        for (const wz of wheelZ) {
          const dz = z - wz;
          if (Math.abs(dz) >= archR) continue;
          const arcTop = Math.min(archY + Math.sqrt(archR * archR - dz * dz), sec.deck + sec.fender - 0.07);
          if (y >= arcTop) continue;
          const wgt = smoothstep(sec.w * 0.5, sec.w * 0.64, x);
          if (wgt <= 0) continue;
          y += (arcTop - y) * wgt;
          if (x < sec.w * 0.9) cat = MAT.plastico; // interior del paso de rueda
        }
      }

      if (cat === MAT.carroceria) {
        const zona = SEGMENTS[seg].zona;
        if (zona === 'bajos') cat = MAT.plastico;
        else if (zona === 'ventanilla' && sec.gh > 0.12 && slope < 0.5 && (base.puertas === 2 || Math.abs(t - tB) > 0.012) && k > SEG_START[5]) cat = MAT.cristal;
        else if (zona === 'techo' && slope > 0.45 && k > SEG_START[6] && sec.gh > 0.04 && sec.gh < ghMax * 0.88) cat = MAT.cristal;
        else if (zona === 'costadoAlto' && t < 0.04 && t > 0.004 && k >= SEG_START[3] + 2) cat = MAT.faro;
        else if (zona === 'costadoAlto' && t > 0.965 && t < 0.996 && k >= SEG_START[3] + 2) cat = MAT.piloto;
        else if (zona === 'costado' && t < 0.03 && k > SEG_START[2] + 1) cat = MAT.plastico; // rejilla
        else if ((zona === 'costado' || zona === 'costadoAlto') && gapRings.has(i) && k > SEG_START[2]) {
          cat = MAT.junta;
          x -= 0.003;
        }
      }

      const o = (i * RING + k) * 3;
      positions[o] = x; positions[o + 1] = y; positions[o + 2] = z;
      cats[i * RING + k] = cat;
      if (k > 0 && k < HALF) {
        const rl = RING - k; // gemelo izquierdo
        const ol = (i * RING + rl) * 3;
        positions[ol] = -x; positions[ol + 1] = y; positions[ol + 2] = z;
        cats[i * RING + rl] = cat;
      }
    }
  }

  // Tapas de morro y zaga.
  const frontCenter = rings * RING;
  const rearCenter = frontCenter + 1;
  for (const [ci, ring] of [[frontCenter, 0], [rearCenter, rings - 1]]) {
    let sy = 0;
    for (let r = 0; r < RING; r++) sy += positions[(ring * RING + r) * 3 + 1];
    positions[ci * 3] = 0;
    positions[ci * 3 + 1] = sy / RING;
    positions[ci * 3 + 2] = ring === 0 ? L / 2 + 0.01 : -L / 2 - 0.01;
  }

  // Triángulos agrupados por material. El material de cada cuadrilátero es el
  // del vértice con menor índice de media sección, así ambos lados coinciden.
  const byMat = Array.from({ length: 6 }, () => []);
  const halfIdx = (r) => (r <= HALF ? r : RING - r);
  for (let i = 0; i < rings - 1; i++) {
    for (let r = 0; r < RING; r++) {
      const rn = (r + 1) % RING;
      const a = i * RING + r, b = i * RING + rn, c = (i + 1) * RING + r, d = (i + 1) * RING + rn;
      const ref = halfIdx(r) < halfIdx(rn) ? a : b;
      byMat[cats[ref]].push(a, c, b, b, c, d);
    }
  }
  for (let r = 0; r < RING; r++) {
    const rn = (r + 1) % RING;
    byMat[MAT.carroceria].push(frontCenter, r, rn);
    const o = (rings - 1) * RING;
    byMat[MAT.carroceria].push(rearCenter, o + rn, o + r);
  }
  const indices = [];
  const geometry = new THREE.BufferGeometry();
  byMat.forEach((list, mat) => {
    geometry.addGroup(indices.length, list.length, mat);
    for (const v of list) indices.push(v);
  });
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Puntos de control: índice de vértice en (t, punto de la sección).
  const vtx = (t, k) => ringAt(t) * RING + k;
  const tCab = (tFlat0 + tFlat1) / 2;
  const controlPoints = {
    central: [
      { nombre: 'Morro', index: frontCenter },
      { nombre: 'Capó', index: vtx(0.14, HALF) },
      { nombre: 'Parabrisas', index: vtx(tWs, HALF) },
      { nombre: 'Techo', index: vtx(tCab, HALF) },
      { nombre: 'Luneta / zaga', index: vtx(Math.min(0.9, tFlat1 + 0.12), HALF) },
      { nombre: 'Trasera', index: rearCenter },
    ],
    lateral: [
      { nombre: 'Aleta delantera', index: vtx(0.12, SEG_START[4]) },
      { nombre: 'Faro', index: vtx(0.03, SEG_START[3] + 2) },
      { nombre: 'Puerta', index: vtx(0.48, SEG_START[3]) },
      { nombre: 'Talonera', index: vtx(0.48, SEG_START[2]) },
      { nombre: 'Aleta trasera', index: vtx(0.88, SEG_START[4]) },
      { nombre: 'Piloto', index: vtx(0.97, SEG_START[3] + 2) },
      { nombre: 'Techo lateral', index: vtx(tCab, SEG_START[6]) },
    ],
  };

  const wheels = [];
  for (const t of base.ruedas.ejes) {
    const z = L / 2 - t * L;
    const x = sampleCurve(base.semiAncho, t) - base.ruedas.ancho / 2 - 0.03;
    wheels.push({ pos: new THREE.Vector3(x, base.ruedas.radio, z), lado: 1 });
    wheels.push({ pos: new THREE.Vector3(-x, base.ruedas.radio, z), lado: -1 });
  }

  // Accesorios fijos que siguen a la carrocería: retrovisores y escapes.
  const extras = [];
  {
    const tm = tWs + 0.035;
    const sec = sectionPoints(base, tm);
    const z = L / 2 - tm * L;
    const x = sec.w * 0.8 + 0.04;
    const y = sec.deck + 0.12;
    extras.push({ tipo: 'retrovisor', pos: new THREE.Vector3(x, y, z), lado: 1 });
    extras.push({ tipo: 'retrovisor', pos: new THREE.Vector3(-x, y, z), lado: -1 });
    const te = 0.992;
    const se = sectionPoints(base, te);
    const ze = L / 2 - te * L - 0.02;
    const xe = se.w * 0.45;
    extras.push({ tipo: 'escape', pos: new THREE.Vector3(xe, se.bot + 0.07, ze), lado: 1 });
    extras.push({ tipo: 'escape', pos: new THREE.Vector3(-xe, se.bot + 0.07, ze), lado: -1 });
  }

  return { geometry, controlPoints, wheels, extras };
}

/** Gemelo simétrico de un vértice de anillo. */
export function mirrorIndex(index) {
  const ring = Math.floor(index / RING);
  const r = index % RING;
  return ring * RING + ((RING - r) % RING);
}

// ---------------------------------------------------------------------------
// Ruedas
// ---------------------------------------------------------------------------

/** Rueda con neumático redondeado y llanta de cinco radios. Eje en X, cara hacia +X. */
export function buildWheel(radius, width, mats) {
  const g = new THREE.Group();

  // Neumático: perfil girado alrededor del eje.
  const rimR = radius * 0.68;
  const hw = width / 2;
  const prof = [new THREE.Vector2(rimR, -hw * 0.85)];
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    const bulge = Math.cos(a);
    prof.push(new THREE.Vector2(rimR + (radius - rimR) * (0.55 + 0.45 * bulge), Math.sin(a) * hw));
  }
  prof.push(new THREE.Vector2(rimR, hw * 0.85));
  const tireGeo = new THREE.LatheGeometry(prof, 56);
  tireGeo.rotateZ(-Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, mats.neumatico);
  tire.castShadow = true;
  g.add(tire);

  // Llanta: barril, aro, cubo y radios.
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width * 0.82, 40, 1, true), mats.interior);
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);

  const face = new THREE.Group();
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.012, 0.014, 8, 48), mats.llanta);
  lip.rotation.y = Math.PI / 2;
  face.add(lip);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.26, 0.05, 20), mats.llanta);
  hub.rotation.z = Math.PI / 2;
  face.add(hub);
  for (let i = 0; i < 5; i++) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.035, rimR * 0.8, rimR * 0.2), mats.llanta);
    spoke.position.y = rimR * 0.5;
    const holder = new THREE.Group();
    holder.rotation.x = (i / 5) * Math.PI * 2;
    holder.add(spoke);
    face.add(holder);
  }
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.8, rimR * 0.8, 0.02, 32), mats.freno);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = -0.05;
  face.add(disc);
  face.position.x = width * 0.36;
  g.add(face);
  return g;
}
