import * as THREE from 'three';
import { buildCar, mirrorIndex, carFrame } from './bodyGenerator.js';
import { buildWheel } from './wheels.js';
import { Deformer } from '../editor/Deformer.js';

// El coche montado: carrocería deformable, ruedas, accesorios fijos y la
// información que necesitan las piezas para anclarse (marco y malla en reposo).

export class CarModel {
  constructor(base, materials, { radius = 0.7, rimStyle = 'cincoRadios' } = {}) {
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
    for (const c of controlPoints.central) this.deformer.addHandle({ nombre: c.nombre, rest: at(c.index), central: true });
    for (const c of controlPoints.lateral) {
      const right = this.deformer.addHandle({ nombre: `${c.nombre} (dcha.)`, rest: at(c.index) });
      this.deformer.addHandle({ nombre: `${c.nombre} (izda.)`, rest: at(mirrorIndex(c.index)), mirrorOf: right });
    }

    // Objetos que siguen a la carrocería: ruedas y accesorios fijos.
    this.followers = [];
    this.wheelSlots = wheels;
    this.wheelGroup = new THREE.Group();
    this.group.add(this.wheelGroup);
    this.setRimStyle(rimStyle);
    for (const e of extras) {
      const mesh = this.buildExtra(e.tipo);
      if (e.lado < 0) mesh.scale.x = -1;
      this.group.add(mesh);
      this.followers.push({ rest: e.pos, mesh });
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

  buildExtra(tipo) {
    const m = this.materials;
    const g = new THREE.Group();
    if (tipo === 'retrovisor') {
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), m.pintura);
      shell.scale.set(1.0, 0.62, 0.55);
      shell.position.x = 0.1;
      const glass = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), m.cristal);
      glass.scale.set(1.0, 0.62, 1);
      glass.rotation.y = Math.PI;
      glass.position.set(0.1, 0, -0.045);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), m.plastico);
      arm.position.x = -0.01;
      shell.castShadow = true;
      g.add(shell, glass, arm);
    } else if (tipo === 'escape') {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.12, 20, 1, true), m.cromo);
      pipe.rotation.x = Math.PI / 2;
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), m.plastico);
      inner.rotation.y = Math.PI;
      inner.position.z = -0.03;
      g.add(pipe, inner);
    }
    return g;
  }

  /** Recalcula la malla y recoloca ruedas y accesorios. */
  update() {
    this.deformer.update();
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
