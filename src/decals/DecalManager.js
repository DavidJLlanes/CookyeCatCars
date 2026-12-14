import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';
import { DECAL_BY_ID } from './catalog.js';
import { decalTexture } from './textures.js';
import { MAT } from '../model/bodyGenerator.js';

// Vinilos proyectados sobre la pintura del coche.
//
// Cada vinilo se ancla a un vértice de la carrocería en reposo y se vuelve a
// proyectar cuando la carrocería cambia, así sigue a la deformación, a la
// escultura y a las proporciones. Solo se proyecta sobre la pintura (no
// sobre cristales, faros ni plásticos).

let nextUid = 1;
const PAINT_GROUPS = new Set([MAT.carroceria, MAT.junta, MAT.techo]);

export class DecalManager {
  constructor(app) {
    this.app = app;
    this.group = new THREE.Group();
    app.viewport.scene.add(this.group);
    this.instances = [];
    this.paintMesh = null;
    this.dirty = false;
    this.placing = null;

    app.selection.register({
      kind: 'decal',
      priority: 4,
      modes: [],
      objects: () => this.instances.flatMap((i) => i.meshes),
      resolve: (obj) => obj,
      onChange: () => {},
      onSelect: (mesh) => {
        for (const i of this.instances) for (const m of i.meshes) m.material.emissive?.set(0x000000);
        if (mesh) for (const m of mesh.userData.decal.meshes) m.material.emissive.set('#331a00');
      },
      onDelete: (mesh) => this.remove(mesh.userData.decal),
    });

    app.events.on('car:built', () => {
      this.buildPaintMesh();
      for (const i of this.instances) i.vertex = null;
      this.dirty = true;
    });
    app.events.on('car:deformed', () => { this.dirty = true; });
    app.viewport.beforeRender.add(() => {
      if (this.dirty) {
        this.dirty = false;
        for (const i of this.instances) this.project(i);
      }
    });

    // Colocar con un clic.
    app.viewport.canvas.addEventListener('pointerdown', (e) => {
      if (!this.placing || e.button !== 0) return;
      const hit = this.raycastPaint(e);
      if (!hit) return;
      e.stopImmediatePropagation();
      const inst = this.placing;
      this.stopPlacing();
      const idx = this.nearestOnFace(hit);
      inst.restPos.copy(this.restOf(idx));
      inst.vertex = idx;
      this.project(inst);
      app.events.emit('design:changed');
      app.events.emit('decal:placed', inst);
    }, true);
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.placing) this.stopPlacing(); });
  }

  // --- Malla de pintura ----------------------------------------------------

  buildPaintMesh() {
    const body = this.app.car.body;
    const src = body.geometry;
    const idx = [];
    const arr = src.index.array;
    for (const g of src.groups) {
      if (!PAINT_GROUPS.has(g.materialIndex)) continue;
      for (let k = g.start; k < g.start + g.count; k++) idx.push(arr[k]);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', src.attributes.position); // mismos datos: sigue la deformación
    geo.setAttribute('normal', src.attributes.normal);
    geo.setIndex(idx);
    this.paintMesh?.geometry.setIndex(null);
    this.paintMesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    this.paintMesh.updateMatrixWorld();
  }

  restOf(i, out = new THREE.Vector3()) {
    const r = this.app.car.deformer.rest;
    return out.set(r[i * 3], r[i * 3 + 1], r[i * 3 + 2]);
  }

  nearestVertex(p) {
    const r = this.app.car.deformer.rest;
    let best = 0, bestD = Infinity;
    for (let i = 0; i < r.length; i += 3) {
      const d = (r[i] - p.x) ** 2 + (r[i + 1] - p.y) ** 2 + (r[i + 2] - p.z) ** 2;
      if (d < bestD) { bestD = d; best = i / 3; }
    }
    return best;
  }

  nearestOnFace(hit) {
    const pos = this.paintMesh.geometry.attributes.position;
    const v = new THREE.Vector3();
    let best = hit.face.a, bestD = Infinity;
    for (const i of [hit.face.a, hit.face.b, hit.face.c]) {
      const d = v.fromBufferAttribute(pos, i).distanceToSquared(hit.point);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  raycastPaint(e) {
    const rc = new THREE.Raycaster();
    rc.setFromCamera(this.app.viewport.pointerNDC(e), this.app.viewport.camera);
    this.paintMesh.geometry.computeBoundingSphere();
    return rc.intersectObject(this.paintMesh, false)[0] ?? null;
  }

  // --- Vinilos -------------------------------------------------------------

  add(id, state = {}) {
    const def = DECAL_BY_ID[id];
    if (!def) return null;
    const inst = {
      uid: nextUid++,
      def,
      color: state.color ?? def.color,
      color2: state.color2 ?? def.color2,
      texto: state.texto ?? def.texto ?? '',
      imagen: state.imagen ?? null,
      aspecto: state.aspecto ?? 1,
      tamano: state.tamano ? [...state.tamano] : [...def.tamano],
      giro: state.giro ?? 0,
      opacidad: state.opacidad ?? 1,
      simetrico: state.simetrico ?? !!def.simetrico,
      restPos: new THREE.Vector3(),
      vertex: null,
      texture: null,
      meshes: [],
    };
    if (state.pos) inst.restPos.fromArray(state.pos);
    else if (def.anclaje) {
      const a = def.anclaje(this.app.car.frame);
      inst.restPos.copy(this.app.car.raycastRest(a.origen, a.direccion)?.point ?? a.origen);
    }
    this.refreshTexture(inst);
    this.instances.push(inst);
    this.project(inst);
    this.app.events.emit('design:changed');
    return inst;
  }

  refreshTexture(inst) {
    inst.texture?.dispose();
    inst.texture = decalTexture(inst.def.dibujo, inst);
  }

  /** Vuelve a dibujar y proyectar un vinilo tras cambiar sus opciones. */
  update(inst, { texture = false } = {}) {
    if (texture) this.refreshTexture(inst);
    this.project(inst);
    this.app.events.emit('design:changed');
  }

  makeMaterial(inst) {
    return new THREE.MeshPhysicalMaterial({
      map: inst.texture,
      transparent: true,
      opacity: inst.opacidad,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      emissive: 0x000000,
    });
  }

  /** Base ortonormal: z = dirección de proyección (hacia fuera), y = «arriba» del vinilo. */
  static orientation(normal, up, giro) {
    const z = normal.clone().normalize();
    let y = up.clone().addScaledVector(z, -up.dot(z));
    if (y.lengthSq() < 1e-4) y = new THREE.Vector3(0, 0, 1).addScaledVector(z, -z.z);
    y.normalize();
    const x = new THREE.Vector3().crossVectors(y, z);
    const m = new THREE.Matrix4().makeBasis(x, y, z);
    const q = new THREE.Quaternion().setFromRotationMatrix(m);
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(z, THREE.MathUtils.degToRad(giro)));
    return new THREE.Euler().setFromQuaternion(q);
  }

  projectors(inst) {
    const geo = this.paintMesh.geometry;
    const pos = geo.attributes.position;
    const nor = geo.attributes.normal;
    const out = [];
    const def = inst.def;
    const box = new THREE.Box3().setFromBufferAttribute(pos);
    const len = box.max.z - box.min.z;
    const UP = new THREE.Vector3(0, 1, 0);

    if (def.proyeccion === 'franjaTop') {
      const top = box.max.y + 0.1;
      const low = box.min.y + (box.max.y - box.min.y) * 0.45;
      out.push({
        position: new THREE.Vector3(0, (top + low) / 2, (box.max.z + box.min.z) / 2),
        orientation: DecalManager.orientation(UP, new THREE.Vector3(0, 0, 1), inst.giro),
        size: new THREE.Vector3(inst.tamano[0], len * 1.05, top - low),
      });
      return out;
    }

    if (inst.vertex == null) inst.vertex = this.nearestVertex(inst.restPos);
    const sides = [inst.vertex];
    if (inst.simetrico) {
      const m = this.app.car.mirror[inst.vertex];
      if (m !== inst.vertex && Math.abs(this.restOf(inst.vertex).x) > 0.05) sides.push(m);
    }
    for (const v of sides) {
      const p = new THREE.Vector3().fromBufferAttribute(pos, v);
      if (def.proyeccion === 'franjaLado') {
        const side = Math.sign(p.x) || 1;
        out.push({
          position: new THREE.Vector3(side * box.max.x * 0.8, p.y, (box.max.z + box.min.z) / 2),
          orientation: DecalManager.orientation(new THREE.Vector3(side, 0, 0), UP, inst.giro),
          size: new THREE.Vector3(len * 1.02, inst.tamano[1], box.max.x * 0.7),
        });
        continue;
      }
      // Normal hacia fuera: se compara con la dirección desde el eje del coche.
      const n = new THREE.Vector3().fromBufferAttribute(nor, v);
      const radial = new THREE.Vector3(p.x, p.y - (box.min.y + box.max.y) / 2, 0);
      if (n.dot(radial) < 0) n.negate();
      const w = inst.tamano[0];
      const h = def.dibujo === 'imagen' ? w / (inst.aspecto || 1) : inst.tamano[1];
      out.push({
        position: p,
        orientation: DecalManager.orientation(n, Math.abs(n.y) > 0.8 ? new THREE.Vector3(0, 0, 1) : UP, inst.giro),
        size: new THREE.Vector3(w, h, 0.35),
      });
    }
    return out;
  }

  project(inst) {
    if (!this.paintMesh) return;
    for (const m of inst.meshes) {
      this.group.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    inst.meshes = this.projectors(inst).map(({ position, orientation, size }) => {
      const mesh = new THREE.Mesh(new DecalGeometry(this.paintMesh, position, orientation, size), this.makeMaterial(inst));
      mesh.renderOrder = 2;
      mesh.userData.decal = inst;
      this.group.add(mesh);
      return mesh;
    });
    const sel = this.app.selection.current;
    if (sel?.provider.kind === 'decal' && sel.object.userData.decal === inst) {
      this.app.selection.select(sel.provider, inst.meshes[0]);
    }
  }

  startPlacing(inst) {
    this.placing = inst;
    this.app.selection.enabled = false;
    this.app.viewport.canvas.style.cursor = 'crosshair';
    this.app.events.emit('decal:placing', inst);
  }

  stopPlacing() {
    this.placing = null;
    this.app.selection.enabled = !this.app.brush?.active;
    this.app.viewport.canvas.style.cursor = '';
    this.app.events.emit('decal:placing', null);
  }

  remove(inst) {
    for (const m of inst.meshes) {
      this.app.selection.forget(m);
      this.group.remove(m);
      m.geometry.dispose();
      m.material.dispose();
    }
    inst.texture?.dispose();
    this.instances = this.instances.filter((i) => i !== inst);
    this.app.events.emit('design:changed');
  }

  clear() {
    for (const i of [...this.instances]) this.remove(i);
  }

  toJSON() {
    return this.instances.map((i) => ({
      id: i.def.id,
      pos: i.restPos.toArray().map((v) => Math.round(v * 1000) / 1000),
      tamano: i.tamano,
      giro: i.giro,
      opacidad: i.opacidad,
      simetrico: i.simetrico,
      color: i.color,
      color2: i.color2,
      ...(i.texto ? { texto: i.texto } : {}),
      ...(i.imagen ? { imagen: i.imagen, aspecto: i.aspecto } : {}),
    }));
  }

  fromJSON(list = []) {
    this.clear();
    for (const s of list) this.add(s.id, s);
  }
}
