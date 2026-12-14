import * as THREE from 'three';

// Bloque low-poly: un volumen hecho con unos pocos anillos (secciones) a lo
// largo del coche. Sus vértices son los puntos que se arrastran.
//
// Formato de un bloque (ver bases.js):
//   {
//     id: 'carroceria',
//     material: 'pintura',          clave de materiales (Car.js)
//     modo: 'simetrico' | 'par',    simétrico: la sección se da solo del lado
//                                   derecho (x ≥ 0) y se refleja; un punto con
//                                   x = 0 está en el plano central.
//                                   par: la sección es un polígono completo del
//                                   lado derecho y el bloque se copia en espejo
//                                   al lado izquierdo (aletas, por ejemplo).
//     anillos: [{ z, puntos: [[x, y], ...] }, ...]   todos con los mismos puntos
//     limite: 0.4,                  cuánto puede alejarse cada vértice (m)
//     detalles: [...]               ventanas, luces… encajadas en caras (abajo)
//     editables: { anillos, puntos } | false   qué vértices se arrastran
//   }
//
// Caras: la cara (i, j) va del anillo i al i + 1, entre los puntos j y j + 1
// de la sección completa. En simétrico, j cuenta en el lado derecho: 0 es
// el primer tramo desde abajo; los tramos del lado izquierdo son espejo.
//
// Detalles (cajas finas que salen de una cara y la siguen al deformarla):
//   { cara: [i, j], u: [u0, u1], v: [v0, v1], material, sale, espejo }
//   { tapa: 'delante' | 'detras', esquinas: [kAbajo, kArriba], u, v, material, sale, espejo }
// u va a lo largo del tramo (de j a j + 1) y v del anillo i al i + 1. En una
// tapa, u va de la esquina derecha (0) a la izquierda (1) y v de abajo a arriba.

const V3 = THREE.Vector3;

export class LoftBlock {
  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.modo = def.modo ?? 'simetrico';
    this.limite = def.limite ?? 0.4;
    // Vértices editables: [anillo][punto] (solo lado derecho en simétrico).
    this.rest = def.anillos.map((a) => a.puntos.map(([x, y]) => new V3(x, y, a.z)));
    this.verts = this.rest.map((r) => r.map((p) => p.clone()));
    // Asimetría (solo en 'simetrico'): cuánto se aparta el lado izquierdo
    // del espejo exacto del derecho, por vértice. Todo ceros = simétrico.
    this.offL = this.rest.map((r) => r.map(() => new V3()));
    this.m = this.rest[0].length;
    this.buildRingMap();
  }

  /** ¿Se puede arrastrar el vértice k del anillo i? (def.editables) */
  editable(i, k) {
    const e = this.def.editables;
    if (e === false) return false;
    if (!e) return true;
    return (!e.anillos || e.anillos.includes(i)) && (!e.puntos || e.puntos.includes(k));
  }

  /** Índices de la sección completa y su espejo. */
  buildRingMap() {
    const pts = this.rest[0];
    const m = this.m;
    // full[n] = { k: índice derecho, mirror: bool }
    const full = [];
    if (this.modo === 'par') {
      for (let k = 0; k < m; k++) full.push({ k, mirror: false });
    } else {
      const first = pts[0].x === 0, last = pts[m - 1].x === 0;
      for (let k = 0; k < m; k++) full.push({ k, mirror: false });
      for (let k = m - (last ? 2 : 1); k >= (first ? 1 : 0); k--) full.push({ k, mirror: true });
    }
    this.full = full;
    this.n = full.length;
  }

  /** ¿Admite que su lado izquierdo sea distinto? */
  get asimetrico() { return this.modo === 'simetrico'; }

  /** Posición del vértice izquierdo (espejo de k) en el anillo i. */
  leftPoint(i, k, out = new V3()) {
    out.copy(this.verts[i][k]);
    out.x = -out.x;
    return out.add(this.offL[i][k]);
  }

  /** ¿Tiene el lado izquierdo distinto del derecho? */
  get isAsym() { return this.offL.some((r) => r.some((o) => o.lengthSq() > 1e-10)); }

  isCenter(k) { return this.modo === 'simetrico' && this.rest[0][k].x === 0; }

  /** Posición del punto completo n del anillo i (copia en espejo si toca). */
  P(i, n, out = new V3()) {
    const f = this.full[((n % this.n) + this.n) % this.n];
    out.copy(this.verts[i][f.k]);
    if (f.mirror) {
      out.x = -out.x;
      out.add(this.offL[i][f.k]);
    }
    return out;
  }

  /** Índice completo del espejo del punto derecho k (el mismo si está en el centro). */
  mirrorIndex(k) {
    const n = this.full.findIndex((f) => f.k === k && f.mirror);
    return n < 0 ? k : n;
  }

  /**
   * Tramo espejo del tramo derecho j: empieza en el espejo de j + 1 (la u va
   * al revés: u' = 1 − u).
   */
  mirrorSeg(j) { return this.mirrorIndex(j + 1); }

  /** Malla (una por bloque; en 'par' son dos, derecha e izquierda). */
  buildMesh(material) {
    const rings = this.verts.length, n = this.n;
    const count = rings * n + 2;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const idx = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let j = 0; j < n; j++) {
        const a = i * n + j, b = i * n + ((j + 1) % n), c = (i + 1) * n + ((j + 1) % n), d = (i + 1) * n + j;
        idx.push(a, b, c, a, c, d);
      }
    }
    const c0 = rings * n, c1 = c0 + 1;
    for (let j = 0; j < n; j++) {
      idx.push(c0, (j + 1) % n, j);
      const L = (rings - 1) * n;
      idx.push(c1, L + j, L + ((j + 1) % n));
    }
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.userData.bloque = this;
    this.mesh = mesh;
    if (this.modo === 'par') {
      this.twin = new THREE.Mesh(geo, material);
      this.twin.scale.x = -1;
      this.twin.castShadow = this.twin.receiveShadow = true;
      this.twin.userData.bloque = this;
    }
    this.update();
    // Comprueba que las caras miran hacia fuera.
    geo.computeVertexNormals();
    const p = new V3().fromBufferAttribute(geo.attributes.position, 0);
    const nrm = new V3().fromBufferAttribute(geo.attributes.normal, 0);
    if (p.sub(this.center()).dot(nrm) < 0) {
      for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
      geo.setIndex(idx);
      geo.computeVertexNormals();
    }
    return this.twin ? [mesh, this.twin] : [mesh];
  }

  center() {
    const c = new V3();
    let k = 0;
    for (let i = 0; i < this.verts.length; i++) for (let n = 0; n < this.n; n++) { c.add(this.P(i, n)); k++; }
    return c.divideScalar(k);
  }

  ringCenter(i) {
    const c = new V3();
    for (let n = 0; n < this.n; n++) c.add(this.P(i, n));
    return c.divideScalar(this.n);
  }

  update() {
    if (!this.mesh) return;
    const pos = this.mesh.geometry.attributes.position;
    const tmp = new V3();
    const rings = this.verts.length;
    for (let i = 0; i < rings; i++) for (let n = 0; n < this.n; n++) pos.setXYZ(i * this.n + n, ...this.P(i, n, tmp).toArray());
    const a = this.ringCenter(0), b = this.ringCenter(rings - 1);
    pos.setXYZ(rings * this.n, a.x, a.y, a.z);
    pos.setXYZ(rings * this.n + 1, b.x, b.y, b.z);
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
  }

  /** Esquinas de una cara (i, j completa): A, B en el anillo i; D, C en el i+1. */
  faceQuad(i, j) {
    return [this.P(i, j), this.P(i, j + 1), this.P(i + 1, j + 1), this.P(i + 1, j)];
  }

  /** Esquinas de una tapa: derecha abajo, izquierda abajo, izquierda arriba, derecha arriba. */
  capQuad(extremo, [kb, kt]) {
    const i = extremo === 'delante' ? 0 : this.verts.length - 1;
    const R = (k) => this.verts[i][k].clone();
    const L = (k) => { const p = this.verts[i][k].clone(); p.x = -p.x; return p; };
    return [R(kb), L(kb), L(kt), R(kt)];
  }
}

/** Punto de un cuadrilátero [A, B, C, D] en (u, v): u de A a B, v de A a D. */
export function bilinear([A, B, C, D], u, v, out = new V3()) {
  const top = new V3().lerpVectors(D, C, u);
  return out.lerpVectors(A, B, u).lerp(top, v);
}
