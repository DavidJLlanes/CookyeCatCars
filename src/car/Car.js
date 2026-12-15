import * as THREE from 'three';
import { LoftBlock, bilinear } from './LoftBlock.js';
import { SLOTS, STOCK_PARTS } from '../parts/index.js';
import { shape } from '../parts/util.js';
import { buildWheel } from './wheels.js';
import { mergeByMaterial } from './merge.js';
import { followLeftSide } from './asym.js';
import { buildStickers } from './stickers.js';

// Coche modular: bloques low-poly, sus detalles encajados en caras, ruedas y
// piezas por ranuras. Todo se recalcula a partir de los vértices de los
// bloques, así que al deformar nada se sale de su sitio.
//
//   group
//   ├─ body     (sube y baja con la suspensión)
//   │  ├─ bloques y detalles
//   │  └─ parts (piezas del catálogo)
//   └─ ruedas

const V3 = THREE.Vector3;

/** Caja de 8 vértices: base (0-3) y cara exterior (4-7), con sus laterales. */
function featureMesh(material) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
  geo.setIndex([4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Caja que sale de un cuadrilátero de la carrocería (ventana, faro…). Con
 * `marco` (material) lleva además una carcasa algo mayor alrededor que sale
 * `marcoSale`: así faros, pilotos y rejillas tienen volumen y no parecen
 * pegatinas.
 */
class Feature {
  constructor(block, spec, mirror, materials) {
    Object.assign(this, { block, spec, mirror });
    this.mesh = featureMesh(materials[spec.material]);
    this.marco = spec.marco ? featureMesh(materials[spec.marco]) : null;
    this.meshes = this.marco ? [this.mesh, this.marco] : [this.mesh];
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
    const flip = mirror && b.modo !== 'par';
    const [u0, u1] = flip ? [1 - s.u[1], 1 - s.u[0]] : s.u;
    const [v0, v1] = s.v;
    const base = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]].map(([u, v]) => bilinear(q, u, v));
    const n = new V3().subVectors(base[1], base[0]).cross(new V3().subVectors(base[3], base[0])).normalize();
    const c = base.reduce((a, p) => a.add(p), new V3()).divideScalar(4);
    const center = b.center();
    if (mirror && b.modo === 'par') center.x = -center.x;
    if (n.dot(new V3().subVectors(c, center)) < 0) n.negate();
    // La cara exterior un poco más pequeña: canto biselado, aspecto de pieza encajada.
    const caja = (mesh, crece, sale, bisel) => {
      const pos = mesh.geometry.attributes.position;
      base.forEach((p, k) => {
        const lo = p.clone().lerp(c, -crece).addScaledVector(n, 0.002);
        const hi = p.clone().lerp(c, bisel - crece).addScaledVector(n, sale);
        pos.setXYZ(k, lo.x, lo.y, lo.z);
        pos.setXYZ(k + 4, hi.x, hi.y, hi.z);
      });
      pos.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
      mesh.geometry.computeBoundingSphere();
    };
    caja(this.mesh, 0, s.sale ?? 0.01, s.bisel ?? 0.06);
    if (this.marco) caja(this.marco, s.marcoAncho ?? 0.1, s.marcoSale ?? 0.02, 0.04);
  }
}

function disposeTree(obj) {
  obj.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
}

export class ModularCar {
  /**
   * opciones: { llantas, neumaticos, suspension, piezas, posPiezas, colorPiezas, numero, pegatinas }
   * piezas: { ranura: variante | null } cambios sobre las de serie.
   */
  constructor(base, materials, opciones = {}) {
    this.base = base;
    this.materials = materials;
    this.design = { ...opciones };
    this.group = new THREE.Group();
    this.body = new THREE.Group();
    this.partsGroup = new THREE.Group();
    this.wheelGroup = new THREE.Group();
    this.group.add(this.body, this.wheelGroup);
    this.stickerGroup = new THREE.Group();
    this.body.add(this.partsGroup, this.stickerGroup);
    this.slotMaterials = new Map(); // materiales con el color propio de una pieza

    this.blocks = base.bloques.map((def) => new LoftBlock(def));
    this.byId = Object.fromEntries(this.blocks.map((b) => [b.id, b]));
    this.features = [];
    for (const b of this.blocks) {
      b.meshes = b.buildMesh(materials[b.def.material]);
      b.featureMeshes = [];
      for (const m of b.meshes) this.body.add(m);
      for (const spec of b.def.detalles ?? []) {
        const sides = spec.espejo || b.modo === 'par' ? [false, true] : [false];
        for (const mirror of sides) {
          const f = new Feature(b, spec, mirror, materials);
          this.features.push(f);
          b.featureMeshes.push(...f.meshes);
          this.body.add(...f.meshes);
        }
      }
    }
    this.setWheels(opciones.llantas ?? base.llantas, opciones.neumaticos ?? base.neumaticos);
    this.setSuspension(opciones.suspension ?? 0);
    this.setParts(opciones.piezas ?? {});
  }

  /** Piezas de serie de esta base (comunes + las suyas). */
  get stockParts() {
    return { ...STOCK_PARTS, ...this.base.piezasSerie };
  }

  /** Pieza puesta en cada ranura: la de serie salvo que el diseño la cambie. */
  effectiveParts() {
    const out = { ...this.stockParts };
    for (const [slot, v] of Object.entries(this.overrides ?? {})) out[slot] = v;
    for (const [slot, v] of Object.entries(out)) {
      const def = SLOTS[slot];
      if (!v || !def?.variantes[v] || (def.disponible && !def.disponible(this))) delete out[slot];
    }
    return out;
  }

  setParts(overrides) {
    this.overrides = { ...overrides };
    // Los bloques que una pieza sustituye se ocultan.
    const hidden = new Set();
    const eff = this.effectiveParts();
    for (const [slot, def] of Object.entries(SLOTS)) {
      if (!def.reemplaza) continue;
      if (slot in this.overrides || eff[slot]) for (const id of def.reemplaza) hidden.add(id);
    }
    for (const b of this.blocks) {
      b.hidden = hidden.has(b.id);
      for (const m of [...b.meshes, ...b.featureMeshes]) m.visible = !b.hidden;
    }
    this.active = eff;
    this.update();
  }

  setWheels(llantas = 'disco', neumaticos = 'calle') {
    this.design.llantas = llantas;
    this.design.neumaticos = neumaticos;
    for (const w of this.wheelGroup.children) disposeTree(w);
    this.wheelGroup.clear();
    const { radio, ancho, x, z } = this.base.ruedas;
    for (const zz of z) for (const s of [1, -1]) {
      const w = buildWheel(radio, ancho, this.materials, llantas, neumaticos, s);
      w.position.set(s * x, radio, zz);
      this.wheelGroup.add(w);
    }
    this.applyStance();
    if (this.active?.portaRueda) this.update(); // la de repuesto usa la misma llanta
  }

  /**
   * Postura para las fotos: ruedas delanteras giradas (design.giroRuedas, en
   * grados) y carrocería inclinada (design.inclinacion, en grados; positivo
   * = morro arriba). No cambia la forma ni las piezas.
   */
  setStance(giroRuedas = 0, inclinacion = 0) {
    Object.assign(this.design, { giroRuedas, inclinacion });
    this.applyStance();
  }

  applyStance() {
    const z = this.base.ruedas.z;
    const medio = (Math.max(...z) + Math.min(...z)) / 2;
    const giro = THREE.MathUtils.degToRad(this.design.giroRuedas ?? 0);
    for (const w of this.wheelGroup.children) w.rotation.y = w.position.z > medio ? giro : 0;
    this.body.rotation.x = -THREE.MathUtils.degToRad(this.design.inclinacion ?? 0);
  }

  /** Altura de la carrocería sobre las ruedas (m): positiva = elevada. */
  setSuspension(v) {
    this.body.position.y = v;
    if (this.active) this.update(); // las piezas que tocan ruedas o suelo se recolocan
  }

  update() {
    for (const b of this.blocks) b.update();
    for (const f of this.features) f.update();
    disposeTree(this.partsGroup);
    this.partsGroup.clear();
    if (!this.active) return;
    const s = shape(this);
    for (const [slot, v] of Object.entries(this.active)) {
      const obj = this.placePart(slot, this.paintPart(slot, followLeftSide(this, mergeByMaterial(SLOTS[slot].variantes[v].construir(s, this.materials, this)))));
      obj.traverse((o) => { if (o.isMesh && !o.userData.sinSombra) o.castShadow = true; });
      obj.userData.ranura = slot;
      this.partsGroup.add(obj);
    }
    this.updateStickers();
  }

  /** Vuelve a proyectar las pegatinas sobre la forma actual. */
  updateStickers() {
    disposeTree(this.stickerGroup);
    this.stickerGroup.clear();
    this.stickerGroup.add(buildStickers(this, this.design.pegatinas ?? []));
  }

  /**
   * Color propio de una pieza (design.colorPiezas[ranura]): sus materiales
   * pintables pasan a una copia con ese color. Luces, cristales, neones y
   * neumáticos no cambian.
   */
  paintPart(slot, obj) {
    const color = this.design.colorPiezas?.[slot];
    if (!color) return obj;
    const m = this.materials;
    const pintables = new Set([m.pintura, m.techo, m.plastico, m.metal, m.cromo, m.accesorio, m.rojo, m.tela, m.franja, m.aleta, m.paragolpes]);
    obj.traverse((o) => {
      if (!o.isMesh || !pintables.has(o.material)) return;
      const key = `${slot}|${o.material.uuid}`;
      let mat = this.slotMaterials.get(key);
      if (!mat) {
        mat = o.material.clone();
        this.slotMaterials.set(key, mat);
      }
      const flat = mat.flatShading;
      mat.copy(o.material);
      mat.color.set(color);
      if (flat !== mat.flatShading) mat.needsUpdate = true;
      o.material = mat;
    });
    return obj;
  }

  /**
   * Ajuste fino de una pieza puesta (design.posPiezas[ranura]):
   * { y: altura, z: adelante/atrás (m), s: tamaño } respecto a su sitio.
   * El tamaño crece desde el centro de la pieza, así que no se despega.
   */
  placePart(slot, obj) {
    const a = this.design.posPiezas?.[slot];
    if (!a || (!a.y && !a.z && (a.s ?? 1) === 1)) return obj;
    const s = a.s ?? 1;
    const c = new THREE.Box3().setFromObject(obj).getCenter(new V3());
    const wrap = new THREE.Group();
    wrap.add(obj);
    wrap.scale.setScalar(s);
    wrap.position.copy(c).multiplyScalar(1 - s).add(new V3(0, a.y ?? 0, a.z ?? 0));
    return wrap;
  }

  /** Cambia los ajustes finos de las piezas (ver placePart). */
  setPartOffsets(posPiezas) {
    this.design.posPiezas = posPiezas;
    this.update();
  }

  /** Desplazamientos de cada vértice respecto a su posición de serie (mm). */
  getShape() {
    const out = {};
    for (const b of this.blocks) {
      const list = [];
      b.verts.forEach((r, i) => r.forEach((p, k) => {
        const d = p.clone().sub(b.rest[i][k]).multiplyScalar(1000).round();
        list.push(d.x, d.y, d.z);
      }));
      if (list.some((v) => v)) out[b.id] = list;
      // Lado izquierdo distinto (asimetría): «id|izq» con sus desvíos.
      if (b.isAsym) {
        const izq = [];
        b.offL.forEach((r) => r.forEach((o) => { const d = o.clone().multiplyScalar(1000).round(); izq.push(d.x, d.y, d.z); }));
        out[`${b.id}|izq`] = izq;
      }
    }
    return out;
  }

  setShape(data = {}) {
    for (const b of this.blocks) {
      const list = data[b.id];
      let n = 0;
      b.verts.forEach((r, i) => r.forEach((p, k) => {
        p.copy(b.rest[i][k]);
        if (list && n + 2 < list.length) p.add(new V3(list[n], list[n + 1], list[n + 2]).multiplyScalar(0.001));
        n += 3;
      }));
      const izq = data[`${b.id}|izq`];
      let m = 0;
      b.offL.forEach((r) => r.forEach((o) => {
        if (izq && m + 2 < izq.length) o.set(izq[m], izq[m + 1], izq[m + 2]).multiplyScalar(0.001);
        else o.set(0, 0, 0);
        m += 3;
      }));
    }
    this.update();
  }

  reset() {
    this.setShape({});
  }

  /** Vuelve a hacer el lado izquierdo espejo del derecho. */
  symmetrize() {
    for (const b of this.blocks) b.offL.forEach((r) => r.forEach((o) => o.set(0, 0, 0)));
    this.update();
  }

  /** Largo y ancho totales (para la sombra de contacto). */
  footprint() {
    const box = new THREE.Box3().setFromObject(this.group);
    const size = box.getSize(new V3());
    return [size.z, size.x];
  }

  dispose() {
    disposeTree(this.group);
    for (const m of this.slotMaterials.values()) m.dispose();
  }
}
