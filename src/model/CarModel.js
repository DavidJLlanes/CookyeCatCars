import * as THREE from 'three';
import { buildCar, mirrorIndex, carFrame } from './bodyGenerator.js';
import { buildWheel } from './wheels.js';
import { Deformer } from '../editor/Deformer.js';
import { BodyDetails } from './BodyDetails.js';

// Ranura de cada accesorio de serie: una pieza añadida de la misma ranura lo
// sustituye (ver parts/catalog.js → ranura).
const STOCK_SLOT = { escape: 'escape' };

// El coche montado: carrocería deformable, ruedas, accesorios fijos y la
// información que necesitan las piezas para anclarse (marco y malla en reposo).

export class CarModel {
  constructor(base, materials, { radius = 0.7, rimStyle = 'cincoRadios', lamps = {} } = {}) {
    this.base = base;
    this.materials = materials;
    this.frame = carFrame(base);
    this.group = new THREE.Group();

    const { geometry, controlPoints, wheels, extras } = buildCar(base);
    this.deformer = new Deformer(geometry);
    this.deformer.radius = radius;

    this.body = new THREE.Mesh(geometry, materials.carroceria);
    this.body.castShadow = true;
    this.body.receiveShadow = true;
    this.wire = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#111', wireframe: true, transparent: true, opacity: 0.18 }));
    this.wire.visible = false;
    this.group.add(this.body, this.wire);

    // Gemelo simétrico de cada vértice y vecinos (para el pincel).
    const nVerts = this.deformer.rest.length / 3;
    const ringVerts = nVerts - 2; // los dos últimos son los centros de morro y zaga
    this.mirror = new Uint32Array(nVerts);
    for (let i = 0; i < nVerts; i++) this.mirror[i] = i < ringVerts ? mirrorIndex(i) : i;
    this.neighbors = buildNeighbors(geometry.index.array, nVerts);

    // Malla en reposo (no se dibuja): sirve para anclar piezas con rayos.
    const restGeo = new THREE.BufferGeometry();
    restGeo.setAttribute('position', new THREE.BufferAttribute(this.deformer.rest, 3));
    restGeo.setIndex(geometry.index);
    this.restMesh = new THREE.Mesh(restGeo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    this.restMesh.updateMatrixWorld();

    // Puntos de control.
    const rest = this.deformer.rest;
    const at = (i) => new THREE.Vector3(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
    for (const c of controlPoints) {
      if (c.central) {
        this.deformer.addHandle({ nombre: c.nombre, rest: at(c.index), central: true });
      } else {
        const right = this.deformer.addHandle({ nombre: `${c.nombre} (dcha.)`, rest: at(c.index) });
        this.deformer.addHandle({ nombre: `${c.nombre} (izda.)`, rest: at(mirrorIndex(c.index)), mirrorOf: right });
      }
    }

    // Objetos que siguen a la carrocería: ruedas y accesorios fijos.
    this.followers = [];
    this.wheelSlots = wheels;
    this.wheelGroup = new THREE.Group();
    this.group.add(this.wheelGroup);
    this.setRimStyle(rimStyle);
    // Faros, pilotos, parrilla y demás detalles pegados a la carrocería.
    this.setLampStyles(lamps);

    for (const e of extras) {
      const mesh = this.buildExtra(e.tipo);
      if (e.lado < 0) mesh.scale.x = -1;
      this.group.add(mesh);
      this.followers.push({ rest: e.pos, mesh, ranura: STOCK_SLOT[e.tipo] });
    }
  }

  setRimStyle(style) {
    this.wheelGroup.clear();
    this.followers = this.followers.filter((f) => !f.wheel);
    const { radio, ancho } = this.base.ruedas;
    for (const w of this.wheelSlots) {
      const mesh = buildWheel(radio, ancho, this.materials, style);
      if (w.lado < 0) mesh.rotation.y = Math.PI;
      this.wheelGroup.add(mesh);
      this.followers.push({ rest: w.pos, mesh, wheel: true });
    }
    this.syncFollowers();
  }

  /** Estilos de faros y pilotos: { faros, pilotos } (ver details/lamps.js). */
  setLampStyles(lamps = {}) {
    if (this.details) {
      this.group.remove(this.details.group);
      this.details.dispose();
    }
    this.details = new BodyDetails(this, this.materials, lamps);
    this.group.add(this.details.group);
    this.setStockHidden(this.hiddenStock);
  }

  /**
   * Carrocería facetada (estilo low-poly): una malla de pocas caras que usa
   * los mismos vértices que la carrocería, así sigue la deformación sola.
   * paso: [cada cuántos anillos, cada cuántos vértices de la vuelta].
   */
  setFaceted(on, paso = [9, 4]) {
    if (on && !this.faceted) {
      const { rings, RING, cats, frontCenter, rearCenter } = this.body.geometry.userData.layout;
      const [sr, sk] = paso;
      const rs = [];
      for (let r = 0; r < rings - 1; r += sr) rs.push(r);
      rs.push(rings - 1);
      const ks = [];
      for (let k = 0; k < RING; k += sk) ks.push(k);
      const half = RING / 2;
      const hi = (k) => (k <= half ? k : RING - k);
      const byMat = new Map();
      const push = (m, ...v) => { if (!byMat.has(m)) byMat.set(m, []); byMat.get(m).push(...v); };
      for (let i = 0; i < rs.length - 1; i++) {
        for (let j = 0; j < ks.length; j++) {
          const k0 = ks[j], k1 = ks[(j + 1) % ks.length];
          const a = rs[i] * RING + k0, b = rs[i] * RING + k1, c = rs[i + 1] * RING + k0, d = rs[i + 1] * RING + k1;
          // Material del centro del cuadrilátero (evita bandas de bajos sobre la pintura).
          const mid = rs[i] + Math.floor((rs[i + 1] - rs[i]) / 2);
          const kRef = hi(k0) < hi(k1) ? k0 + Math.floor(sk / 2) : k1 - Math.floor(sk / 2);
          push(cats[mid * RING + ((kRef + RING) % RING)], a, c, b, b, c, d);
        }
      }
      for (const [ring, center, dir] of [[0, frontCenter, 1], [rings - 1, rearCenter, -1]]) {
        for (let j = 0; j < ks.length; j++) {
          const a = ring * RING + ks[j], b = ring * RING + ks[(j + 1) % ks.length];
          if (dir > 0) push(0, center, a, b); else push(0, center, b, a);
        }
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', this.body.geometry.attributes.position);
      const idx = [];
      for (const [m, list] of byMat) {
        geo.addGroup(idx.length, list.length, m);
        idx.push(...list);
      }
      geo.setIndex(idx);
      geo.computeBoundingSphere();
      this.faceted = new THREE.Mesh(geo, this.materials.carroceria);
      this.faceted.castShadow = true;
      this.faceted.receiveShadow = true;
      this.faceted.raycast = () => {}; // se edita sobre la carrocería real
      this.group.add(this.faceted);
    }
    if (!on && this.faceted) {
      this.group.remove(this.faceted);
      this.faceted.geometry.setIndex(null);
      this.faceted = null;
    }
    // La carrocería real sigue ahí (raycast, deformación), pero no se pinta.
    this.body.material = on ? this.hiddenMats ??= this.materials.carroceria.map(() => new THREE.MeshBasicMaterial({ visible: false })) : this.materials.carroceria;
  }

  /**
   * Oculta lo que trae la base de serie (faros, pilotos, escapes, difusor…)
   * en las ranuras que ocupa alguna pieza añadida (Set de nombres de ranura).
   */
  setStockHidden(ranuras = new Set()) {
    this.hiddenStock = ranuras;
    this.details?.setHidden(ranuras);
    for (const f of this.followers ?? []) if (f.ranura) f.mesh.visible = !ranuras.has(f.ranura);
  }

  buildExtra(tipo) {
    const m = this.materials;
    const g = new THREE.Group();
    if (tipo === 'retrovisor') {
      // Carcasa en forma de gota sobre un brazo fino.
      const shellGeo = new THREE.SphereGeometry(0.1, 32, 20);
      shellGeo.scale(1.1, 0.62, 0.5);
      const pos = shellGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i);
        if (z < 0) pos.setZ(i, z * 0.35); // cara trasera plana (el espejo)
        else pos.setZ(i, z * (1.1 - 0.3 * Math.abs(pos.getY(i)) / 0.062));
      }
      shellGeo.computeVertexNormals();
      const shell = new THREE.Mesh(shellGeo, m.pintura);
      shell.position.set(0.13, 0.03, 0);
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.092, 32), m.cromo);
      glass.scale.set(1.05, 0.58, 1);
      glass.rotation.y = Math.PI;
      glass.position.set(0.13, 0.03, -0.018);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.022, 0.05), m.negroBrillo);
      arm.position.set(0.03, 0.0, 0.01);
      arm.rotation.z = 0.3;
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.11), m.negroBrillo);
      shell.castShadow = true;
      g.add(shell, glass, arm, base);
    } else if (tipo === 'manilla') {
      const geo = new THREE.CapsuleGeometry(0.012, 0.11, 4, 12);
      geo.rotateX(Math.PI / 2);
      geo.scale(0.6, 1, 1);
      const h = new THREE.Mesh(geo, m.negroBrillo);
      h.position.x = 0.002;
      g.add(h);
    } else if (tipo === 'escape') {
      // Doble salida cromada.
      for (const dx of [-0.05, 0.05]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 24, 1, true), m.cromo);
        pipe.rotation.x = Math.PI / 2;
        pipe.position.x = dx;
        const lip = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.006, 8, 24), m.cromo);
        lip.position.set(dx, 0, -0.07);
        const inner = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), m.plastico);
        inner.rotation.y = Math.PI;
        inner.position.set(dx, 0, -0.03);
        g.add(pipe, lip, inner);
      }
    }
    return g;
  }

  /** Recalcula la malla y recoloca ruedas y accesorios. */
  update() {
    this.deformer.update();
    this.details.update();
    this.syncFollowers();
  }

  syncFollowers() {
    for (const f of this.followers) {
      this.deformer.deformPoint(f.rest, f.mesh.position);
      if (f.wheel) f.mesh.position.y = f.rest.y; // las ruedas siguen apoyadas en el suelo
    }
  }

  /**
   * Lanza un rayo contra la carrocería en reposo y devuelve el punto de
   * impacto (en reposo) y su normal, o null si no toca.
   */
  raycastRest(origin, dir) {
    const rc = new THREE.Raycaster(origin, dir.clone().normalize(), 0, 20);
    const hit = rc.intersectObject(this.restMesh, false)[0];
    if (!hit) return null;
    const normal = hit.face.normal.clone();
    if (normal.dot(dir) > 0) normal.negate();
    return { point: hit.point.clone(), normal };
  }

  dispose() {
    this.body.geometry.dispose();
    this.restMesh.geometry.dispose();
    this.details.dispose();
  }
}

/** Vecinos de cada vértice en formato compacto: { offsets, list }. */
function buildNeighbors(index, n) {
  const sets = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i], b = index[i + 1], c = index[i + 2];
    sets[a].add(b).add(c);
    sets[b].add(a).add(c);
    sets[c].add(a).add(b);
  }
  const offsets = new Uint32Array(n + 1);
  for (let i = 0; i < n; i++) offsets[i + 1] = offsets[i] + sets[i].size;
  const list = new Uint32Array(offsets[n]);
  sets.forEach((s, i) => { let k = offsets[i]; for (const v of s) list[k++] = v; });
  return { offsets, list };
}
