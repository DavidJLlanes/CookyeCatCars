import * as THREE from 'three';

/**
 * Deformación por puntos de control.
 *
 * Cada punto de control tiene una posición de reposo y un desplazamiento.
 * Cada vértice se mueve con la suma de los desplazamientos de los puntos,
 * ponderada por una caída gaussiana según su distancia al punto. Así la malla
 * se deforma de forma suave y nunca se rompe.
 *
 * Además, cada vértice puede llevar un desplazamiento propio de escultura
 * (pincel), guardado en coordenadas de reposo.
 *
 * Después se aplica una escala global (largo, ancho, alto) para "estirar".
 */
export class Deformer {
  constructor(geometry) {
    this.geometry = geometry;
    this.rest = Float32Array.from(geometry.attributes.position.array);
    this.handles = [];
    this.scale = new THREE.Vector3(1, 1, 1);
    this.radius = 0.7;
    this.sculpt = new Float32Array(this.rest.length);
  }

  addHandle({ nombre, rest, central = false, mirrorOf = null }) {
    const h = { nombre, rest: rest.clone(), offset: new THREE.Vector3(), central, mirror: null };
    this.handles.push(h);
    if (mirrorOf) {
      h.mirror = mirrorOf;
      mirrorOf.mirror = h;
    }
    return h;
  }

  /** Desplazamiento (sin escalar) del campo en el punto p de reposo. */
  displacementAt(p, out = new THREE.Vector3()) {
    out.set(0, 0, 0);
    const inv = 1 / (this.radius * this.radius * 0.5);
    for (const h of this.handles) {
      if (h.offset.lengthSq() === 0) continue;
      const d2 = p.distanceToSquared(h.rest);
      const w = Math.exp(-d2 * inv);
      if (w < 1e-4) continue;
      out.addScaledVector(h.offset, w);
    }
    return out;
  }

  /** Posición final (deformada y escalada) de un punto de reposo. */
  deformPoint(p, out = new THREE.Vector3()) {
    this.displacementAt(p, out);
    return out.add(p).multiply(this.scale);
  }

  /** Recalcula todos los vértices de la malla. */
  update() {
    const pos = this.geometry.attributes.position;
    const arr = pos.array;
    const p = new THREE.Vector3();
    const d = new THREE.Vector3();
    const sc = this.sculpt;
    const s = this.scale;
    for (let i = 0; i < arr.length; i += 3) {
      p.set(this.rest[i], this.rest[i + 1], this.rest[i + 2]);
      this.displacementAt(p, d);
      arr[i] = (p.x + d.x + sc[i]) * s.x;
      arr[i + 1] = (p.y + d.y + sc[i + 1]) * s.y;
      arr[i + 2] = (p.z + d.z + sc[i + 2]) * s.z;
    }
    pos.needsUpdate = true;
    this.geometry.computeVertexNormals();
    this.geometry.computeBoundingSphere();
  }

  /**
   * Fija el desplazamiento de un punto. Con simetría, el gemelo recibe el
   * mismo desplazamiento reflejado en X, y los puntos centrales no se pueden
   * mover hacia los lados.
   */
  setOffset(h, offset, symmetry) {
    h.offset.copy(offset);
    if (!symmetry) return;
    if (h.central) h.offset.x = 0;
    if (h.mirror) h.mirror.offset.set(-h.offset.x, h.offset.y, h.offset.z);
  }

  /** Posición final del propio punto de control (para dibujarlo). */
  handlePosition(h, out = new THREE.Vector3()) {
    return out.copy(h.rest).add(h.offset).multiply(this.scale);
  }

  reset() {
    for (const h of this.handles) h.offset.set(0, 0, 0);
    this.sculpt.fill(0);
    this.scale.set(1, 1, 1);
  }

  /** Estado serializable (para guardar diseños más adelante). */
  toJSON() {
    return {
      radius: this.radius,
      scale: this.scale.toArray(),
      offsets: this.handles.map((h) => h.offset.toArray()),
    };
  }
}
