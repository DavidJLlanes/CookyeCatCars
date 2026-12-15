import * as THREE from 'three';

// Circuito del modo conducir: un trazado cerrado con recta de meta,
// horquillas, eses, una curva rápida y una chicane. Asfalto, pianos en las
// curvas, línea central discontinua, salida a cuadros, conos y neumáticos
// en las curvas cerradas. Todo low-poly, como el coche.
//
// Para cambiar el circuito basta con mover los PUNTOS (x, z en metros, en
// orden de marcha): se unen con una curva suave y se redondean las esquinas
// (suavizado) para que ninguna curva sea más cerrada de lo que gira el coche.
// La salida está en el punto `salida` y mira hacia el siguiente.

export const TRACK = {
  ancho: 4.2,
  margen: 7, // distancia máxima al centro de la pista (valla invisible)
  muestras: 800,
  suavizado: 250, // pasadas de redondeo de las esquinas
  salida: 1, // índice del punto de salida (en la recta de meta)
  PUNTOS: [
    [-10, -22], [-10, 0], [-10, 22], // recta de meta
    [-7, 33], [1, 37], [8, 32], // horquilla de arriba
    [9, 22], [15, 13], [24, 16], [31, 12], // eses
    [39, 13], [45, 9], [46, 1], [41, -5], // curva rápida
    [32, -6], [22, -6], [17, -14], // curva de 90º y chicane
    [22, -23], [33, -27], [36, -37], [28, -45], // curvas enlazadas
    [14, -44], [0, -46], [-9, -38], // horquilla final
  ],
};

let cache = null;

/**
 * Trazado ya calculado: puntos del centro (espaciados por igual), tangente,
 * normal (hacia la izquierda), curvatura con signo y caja que lo contiene.
 * Está centrado en el origen.
 */
export function trazado() {
  if (cache) return cache;
  const { PUNTOS, muestras: N, suavizado } = TRACK;
  const V = (x, z) => new THREE.Vector3(x, 0, z);
  let pts = new THREE.CatmullRomCurve3(PUNTOS.map(([x, z]) => V(x, z)), true, 'centripetal').getSpacedPoints(N).slice(0, N);
  for (let k = 0; k < suavizado; k++) {
    pts = pts.map((p, i) => p.clone().add(pts[(i - 1 + N) % N]).add(pts[(i + 1) % N]).divideScalar(3));
  }
  const curva = new THREE.CatmullRomCurve3(pts, true);
  pts = curva.getSpacedPoints(N).slice(0, N);
  const caja = new THREE.Box3().setFromPoints(pts);
  const centro = caja.getCenter(new THREE.Vector3()).setY(0);
  pts.forEach((p) => p.sub(centro));
  caja.translate(centro.clone().negate());
  const tan = pts.map((p, i) => pts[(i + 1) % N].clone().sub(pts[(i - 1 + N) % N]).normalize());
  const nor = tan.map((t) => V(t.z, -t.x)); // izquierda de la marcha
  const paso = curva.getLength() / N;
  const curv = tan.map((t, i) => {
    const t2 = tan[(i + 2) % N], t0 = tan[(i - 2 + N) % N];
    return Math.asin(THREE.MathUtils.clamp(t0.x * t2.z - t0.z * t2.x, -1, 1)) / (4 * paso);
  });
  const p0 = V(...PUNTOS[TRACK.salida]).sub(centro);
  const salida = pts.reduce((best, p, i) => (p.distanceToSquared(p0) < pts[best].distanceToSquared(p0) ? i : best), 0);
  cache = { pts, tan, nor, curv, caja, paso, salida, largo: paso * N };
  return cache;
}

/** Punto del centro de la pista más cercano a (x, z) y su distancia. */
export function nearest(x, z) {
  const { pts } = trazado();
  let i = 0, d = Infinity;
  for (let k = 0; k < pts.length; k++) {
    const dd = (pts[k].x - x) ** 2 + (pts[k].z - z) ** 2;
    if (dd < d) { d = dd; i = k; }
  }
  return { i, p: pts[i], d: Math.sqrt(d) };
}

/** ¿Está el punto (x, z) sobre el asfalto? */
export function onTrack(x, z) {
  return nearest(x, z).d < TRACK.ancho / 2 + 0.2;
}

/** Salida: posición y rumbo (rumbo 0 = hacia +z, como en Drive.js). */
export function startPose() {
  const { pts, tan, salida } = trazado();
  const t = tan[salida];
  return { pos: pts[salida].clone(), heading: Math.atan2(t.x, t.z) };
}

/** Cinta a lo largo del trazado entre las distancias a y b del centro (a < b, izquierda positiva). */
function cinta(desde, hasta, a, b, y, filtro = () => true) {
  const { pts, nor } = trazado();
  const N = pts.length;
  const pos = [];
  for (let i = desde; i < hasta; i++) {
    const i0 = i % N, i1 = (i + 1) % N;
    if (!filtro(i0)) continue;
    const P = (k, d) => pts[k].clone().addScaledVector(nor[k], d).setY(y).toArray();
    const A = P(i0, a), B = P(i0, b), C = P(i1, b), D = P(i1, a);
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildTrack() {
  const { ancho: W } = TRACK;
  const { pts, tan, nor, curv, caja, paso, salida } = trazado();
  const N = pts.length;
  const g = new THREE.Group();
  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, side: THREE.DoubleSide, ...extra });
  const plano = (geo, mat) => {
    const m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    g.add(m);
    return m;
  };

  // Césped alrededor (debajo de la pista; la sombra del coche cae encima).
  const tam = caja.getSize(new THREE.Vector3());
  const grass = plano(new THREE.PlaneGeometry(tam.x + 160, tam.z + 160), std('#86b85e', { roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = 0.001;

  // Asfalto y arcén de tierra clara.
  plano(cinta(0, N, -W / 2 - 1.2, W / 2 + 1.2, 0.006), std('#c9b48a', { roughness: 1 }));
  plano(cinta(0, N, -W / 2, W / 2, 0.012), std('#3a3d42'));

  // Pianos rojos y blancos solo en las curvas, por los dos lados.
  const enCurva = (i) => Math.abs(curv[i]) > 1 / 22;
  const tramo = Math.max(1, Math.round(0.9 / paso)); // trozos de ~0.9 m
  const rojo = std('#d21f26'), blanco = std('#f4f4f0');
  for (const [a, b] of [[W / 2, W / 2 + 0.45], [-W / 2 - 0.45, -W / 2]]) {
    plano(cinta(0, N, a, b, 0.02, (i) => enCurva(i) && Math.floor(i / tramo) % 2 === 0), rojo);
    plano(cinta(0, N, a, b, 0.02, (i) => enCurva(i) && Math.floor(i / tramo) % 2 === 1), blanco);
  }

  // Línea central discontinua (en las rectas y curvas suaves).
  const raya = Math.max(1, Math.round(1.5 / paso));
  plano(cinta(0, N, -0.06, 0.06, 0.017, (i) => Math.floor(i / raya) % 2 === 0 && Math.abs(i - salida) > 3), std('#f4f4f0', { roughness: 0.6 }));

  // Línea de salida a cuadros, de lado a lado de la pista.
  const negro = std('#15171c');
  const t = tan[salida], n = nor[salida], p = pts[salida];
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(W / 14, 0.012, 0.3), (i + j) % 2 ? negro : blanco);
    c.position.copy(p).addScaledVector(n, -W / 2 + (i + 0.5) * (W / 14)).addScaledVector(t, 0.15 + j * 0.3).setY(0.018);
    c.rotation.y = Math.atan2(t.x, t.z);
    g.add(c);
  }
  // Pórtico de meta.
  const portico = std('#2b2e35');
  for (const s of [-1, 1]) {
    const poste = new THREE.Mesh(new THREE.BoxGeometry(0.25, 3.2, 0.25), portico);
    poste.position.copy(p).addScaledVector(n, s * (W / 2 + 1.4)).setY(1.6);
    g.add(poste);
  }
  const cartel = new THREE.Mesh(new THREE.BoxGeometry(W + 3.05, 0.6, 0.2), std('#d21f26'));
  cartel.position.copy(p).setY(3.1);
  cartel.rotation.y = Math.atan2(t.x, t.z);
  g.add(cartel);

  // Conos por fuera de las curvas cerradas y pilas de neumáticos en las horquillas.
  const cono = std('#ff7a00'), banda = std('#f4f4f0'), goma = std('#1d1f24');
  const ponerCono = (pos) => {
    const c = new THREE.Group();
    c.add(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 8), cono));
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.08, 8), banda);
    b.position.y = 0.02;
    c.add(b);
    const pie = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.4), cono);
    pie.position.y = -0.23;
    c.add(pie);
    c.position.copy(pos).setY(0.27);
    g.add(c);
  };
  const ponerRuedas = (pos) => {
    for (let k = 0; k < 3; k++) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.14, 6, 10), goma);
      r.rotation.x = Math.PI / 2;
      r.position.copy(pos).setY(0.14 + k * 0.26);
      g.add(r);
    }
  };
  const cada = Math.round(4 / paso);
  for (let i = 0; i < N; i += cada) {
    const k = curv[i];
    if (Math.abs(k) < 1 / 16) continue;
    const fuera = Math.sign(k); // por fuera de la curva
    const pos = pts[i].clone().addScaledVector(nor[i], fuera * (W / 2 + 1.9));
    if (Math.abs(k) > 1 / 9) ponerRuedas(pos);
    else ponerCono(pos);
  }
  g.traverse((o) => { if (o.isMesh) o.castShadow = o.geometry.type !== 'BufferGeometry' && o.geometry.type !== 'PlaneGeometry'; });
  return g;
}
