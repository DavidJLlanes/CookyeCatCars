import * as THREE from 'three';
import { LoftBlock, bilinear } from './LoftBlock.js';
import { MODULAR_PARTS } from './parts.js';

// Coche modular: bloques low-poly, sus detalles encajados en caras, ruedas y
// piezas ancladas. Todo se recalcula a partir de los vértices de los bloques,
// así que al deformar nada se sale de su sitio.

const V3 = THREE.Vector3;

export function createMaterials() {
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, flatShading: true, side: THREE.DoubleSide, ...extra });
  return {
    pintura: std('#ff7b2e', { roughness: 0.42 }),
    plastico: std('#2b2e35', { roughness: 0.8 }),
    cristal: std('#1d2a3a', { roughness: 0.12, metalness: 0.3 }),
    faro: std('#fff6d8', { emissive: '#fff1c2', emissiveIntensity: 0.9 }),
    piloto: std('#d0142a', { emissive: '#ff1030', emissiveIntensity: 0.8 }),
    rejilla: std('#16181c', { roughness: 0.9 }),
    matricula: std('#f4f4f0', { roughness: 0.6 }),
    neumatico: std('#1b1c20', { roughness: 0.9 }),
    llanta: std('#e9ebef', { roughness: 0.35, metalness: 0.2 }),
    cromo: std('#cfd3da', { roughness: 0.25, metalness: 0.8 }),
  };
}

/** Caja que sale de un cuadrilátero de la carrocería (ventana, faro…). */
class Feature {
  constructor(block, spec, mirror, material) {
    Object.assign(this, { block, spec, mirror });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
    // Base (0-3) y cara exterior (4-7), con sus laterales.
    geo.setIndex([4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
    this.mesh = new THREE.Mesh(geo, material);
    this.mesh.castShadow = true;
  }

  quad() {
    const { block: b, spec: s, mirror } = this;
    let q;
    if (s.tapa) q = b.capQuad(s.tapa, s.esquinas);
    else {
      const [i, j] = s.cara;
      q = b.modo === 'simetrico' && mirror ? b.faceQuad(i, b.mirrorSeg(j)) : b.faceQuad(i, j);
    }
    if (mirror && b.modo === 'par') q.forEach((p) => { p.x = -p.x; });
    return q;
  }

  update() {
    const { block: b, spec: s, mirror } = this;
    const q = this.quad();
    // En las caras espejo (y en las tapas) la u va al revés.
    const flip = mirror && !(b.modo === 'par');
    const [u0, u1] = flip ? [1 - s.u[1], 1 - s.u[0]] : s.u;
    const [v0, v1] = s.v;
    const base = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => bilinear(q, u, v));
    const n = new V3().subVectors(base[1], base[0]).cross(new V3().subVectors(base[3], base[0])).normalize();
    const c = base.reduce((a, p) => a.add(p), new V3()).divideScalar(4);
    const center = mirror && b.modo === 'par' ? b.center().setX(-b.center().x) : b.center();
    if (n.dot(new V3().subVectors(c, center)) < 0) n.negate();
    const pos = this.mesh.geometry.attributes.position;
    const sale = s.sale ?? 0.01;
    base.forEach((p, k) => {
      const lo = p.clone().addScaledVector(n, 0.002);
      // La cara exterior un poco más pequeña: canto biselado, aspecto de pieza encajada.
      const hi = p.clone().lerp(c, 0.06).addScaledVector(n, sale);
      pos.setXYZ(k, lo.x, lo.y, lo.z);
      pos.setXYZ(k + 4, hi.x, hi.y, hi.z);
    });
    pos.needsUpdate = true;
    this.mesh.geometry.computeVertexNormals();
    this.mesh.geometry.computeBoundingSphere();
  }
}

function buildWheel(r, w, m) {
  const g = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(r, r, w, 12), m.neumatico);
  tire.rotation.z = Math.PI / 2;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.6, r * 0.6, w * 1.04, 8), m.llanta);
  rim.rotation.z = Math.PI / 2;
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.18, r * 0.24, w * 1.16, 6), m.cromo);
  cap.rotation.z = Math.PI / 2;
  for (const o of [tire, rim, cap]) { o.castShadow = true; g.add(o); }
  return g;
}

export class ModularCar {
  constructor(base, materials) {
    this.base = base;
    this.materials = materials;
    this.group = new THREE.Group();
    this.blocks = base.bloques.map((def) => new LoftBlock(def));
    this.byId = Object.fromEntries(this.blocks.map((b) => [b.id, b]));
    this.features = [];
    for (const b of this.blocks) {
      for (const mesh of b.buildMesh(materials[b.def.material])) this.group.add(mesh);
      for (const spec of b.def.detalles ?? []) {
        const sides = spec.espejo || b.modo === 'par' ? [false, true] : [false];
        for (const mirror of sides) {
          const f = new Feature(b, spec, mirror, materials[spec.material]);
          this.features.push(f);
          this.group.add(f.mesh);
        }
      }
    }
    const { radio, ancho, x, z } = base.ruedas;
    this.wheels = [];
    for (const zz of z) for (const s of [1, -1]) {
      const w = buildWheel(radio, ancho, materials);
      w.position.set(s * x, radio, zz);
      this.wheels.push(w);
      this.group.add(w);
    }
    this.parts = new Map();
    this.update();
  }

  update() {
    for (const b of this.blocks) b.update();
    for (const f of this.features) f.update();
    for (const [id, obj] of this.parts) this.placePart(id, obj);
  }

  /** Pone o quita una pieza del catálogo (parts.js). */
  togglePart(id, on) {
    if (!on && this.parts.has(id)) {
      this.group.remove(this.parts.get(id));
      this.parts.delete(id);
    }
    if (on && !this.parts.has(id)) {
      const obj = new THREE.Group();
      this.parts.set(id, obj);
      this.group.add(obj);
      this.placePart(id, obj);
    }
  }

  placePart(id, obj) {
    const def = MODULAR_PARTS[id];
    const a = def.anclaje(this);
    obj.clear();
    const built = def.construir(a, this.materials);
    built.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    obj.add(built);
    obj.position.copy(a.punto);
  }

  reset() {
    for (const b of this.blocks) b.verts.forEach((r, i) => r.forEach((p, k) => p.copy(b.rest[i][k])));
    this.update();
  }
}
