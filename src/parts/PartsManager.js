import * as THREE from 'three';
import { PART_BY_ID } from './catalog.js';

// Piezas colocadas en el coche.
//
// Cada pieza se ancla a un punto de la carrocería en reposo. Cuando la
// carrocería se deforma, la pieza sigue a ese punto. Encima va el ajuste del
// usuario (desplazamiento, giro y escala). Las piezas simétricas tienen una
// gemela en espejo que copia esos ajustes mientras la simetría está activa.
//
// Ranuras: cada pieza ocupa una ranura (def.ranura, o su id si no tiene).
// Al añadir una pieza se quita la que hubiera en la misma ranura, y la base
// oculta lo que trae de serie en esa ranura (faros, pilotos, escapes…).

/** Ranura que ocupa una definición de pieza. */
export const slotOf = (def) => def.ranura ?? def.id;

let nextUid = 1;

export class PartsManager {
  constructor(app) {
    this.app = app;
    this.group = new THREE.Group();
    app.viewport.scene.add(this.group);
    this.instances = [];
    this.box = new THREE.BoxHelper(undefined, '#ff7a00');
    this.box.visible = false;
    app.viewport.scene.add(this.box);
    app.viewport.beforeRender.add(() => { if (this.box.visible) this.box.update(); });

    app.selection.register({
      kind: 'part',
      priority: 5,
      modes: ['translate', 'rotate', 'scale'],
      objects: () => this.instances.map((i) => i.container),
      resolve: (obj) => {
        while (obj && !obj.userData.part) obj = obj.parent;
        return obj;
      },
      onChange: (container) => this.onTransform(container.userData.part),
      onSelect: (container) => {
        this.box.visible = !!container;
        if (container) this.box.setFromObject(container);
        if (container) this.box.object = container;
      },
      onDelete: (container) => this.remove(container.userData.part),
    });

    app.events.on('car:built', () => this.reanchorAll());
    app.events.on('car:deformed', () => this.sync());
  }

  /** Añade una pieza (y su gemela si es simétrica). Devuelve la principal. */
  add(id, state = {}) {
    const def = PART_BY_ID[id];
    if (!def) return null;
    // Sustituye a la pieza que ocupe su misma ranura.
    for (const other of this.instances.filter((i) => !i.isTwin && slotOf(i.def) === slotOf(def))) {
      this.remove(other, { silent: true });
    }
    const primary = this.createInstance(def, def.simetrica ? 1 : 0, state);
    if (def.simetrica) {
      primary.twin = this.createInstance(def, -1, state);
      primary.twin.twin = primary;
      primary.twin.isTwin = true;
      this.mirrorTo(primary, primary.twin);
    }
    this.sync();
    this.applyStock();
    this.app.events.emit('design:changed');
    return primary;
  }

  createInstance(def, side, state) {
    const container = new THREE.Group();
    const inst = {
      uid: nextUid++,
      def,
      side,
      container,
      inner: null,
      anchorRest: new THREE.Vector3(),
      offset: new THREE.Vector3().fromArray(state.offset ?? [0, 0, 0]),
      acabado: state.acabado ?? def.acabado ?? 'carroceria',
      twin: null,
      isTwin: false,
    };
    if (state.rotation) container.rotation.fromArray(state.rotation);
    if (state.scale) container.scale.fromArray(state.scale);
    container.userData.part = inst;
    this.group.add(container);
    this.instances.push(inst);
    this.build(inst);
    return inst;
  }

  /** (Re)construye la geometría y el anclaje de una pieza para el coche actual. */
  build(inst) {
    const { car, materials } = this.app;
    if (inst.inner) inst.container.remove(inst.inner);
    const finish = materials.acabados[inst.acabado]?.material ?? materials.pintura;
    const mats = { ...materials, base: finish };
    const obj = inst.def.construir(car.frame, mats);
    const holder = new THREE.Group();
    holder.add(obj);
    if (inst.side < 0) holder.scale.x = -1;
    inst.inner = holder;
    inst.container.add(holder);
    this.applyFinish(inst);

    const a = inst.def.anclaje(car.frame);
    let p;
    if (a.punto) p = a.punto.clone();
    else p = car.raycastRest(a.origen, a.direccion)?.point ?? a.origen.clone();
    if (inst.side < 0) p.x = -p.x;
    inst.anchorRest.copy(p);
  }

  reanchorAll() {
    if (this.app.selection.current?.provider.kind === 'part') this.app.selection.select(null);
    for (const inst of this.instances) this.build(inst);
    this.sync();
    this.applyStock();
  }

  sync() {
    const { deformer } = this.app.car;
    const dragged = this.app.selection.gizmo.dragging ? this.app.selection.current?.object : null;
    const tmp = new THREE.Vector3();
    for (const inst of this.instances) {
      if (inst.container === dragged) continue;
      deformer.deformPoint(inst.anchorRest, tmp);
      inst.container.position.copy(tmp).add(inst.offset);
    }
  }

  anchorWorld(inst, out = new THREE.Vector3()) {
    return this.app.car.deformer.deformPoint(inst.anchorRest, out);
  }

  onTransform(inst) {
    inst.offset.copy(inst.container.position).sub(this.anchorWorld(inst));
    if (inst.twin && this.app.design.simetria) {
      this.mirrorTo(inst, inst.twin);
      inst.twin.container.position.copy(this.anchorWorld(inst.twin)).add(inst.twin.offset);
    }
  }

  /** Copia los ajustes de una pieza a su gemela, reflejados en X. */
  mirrorTo(src, dst) {
    dst.offset.set(-src.offset.x, src.offset.y, src.offset.z);
    const r = src.container.rotation;
    dst.container.rotation.set(r.x, -r.y, -r.z);
    dst.container.scale.copy(src.container.scale);
  }

  applyFinish(inst) {
    const mat = this.app.materials.acabados[inst.acabado]?.material;
    if (!mat || !inst.inner) return;
    inst.inner.traverse((o) => { if (o.userData.pintable) o.material = mat; });
  }

  setFinish(inst, key) {
    for (const i of [inst, inst.twin].filter(Boolean)) {
      i.acabado = key;
      this.applyFinish(i);
    }
    this.app.events.emit('design:changed');
  }

  resetTransform(inst) {
    for (const i of [inst, inst.twin].filter(Boolean)) {
      i.offset.set(0, 0, 0);
      i.container.rotation.set(0, 0, 0);
      i.container.scale.set(1, 1, 1);
    }
    this.sync();
    this.app.events.emit('design:changed');
  }

  remove(inst, { silent = false } = {}) {
    for (const i of [inst, inst.twin].filter(Boolean)) {
      this.app.selection.forget(i.container);
      this.group.remove(i.container);
      this.instances = this.instances.filter((x) => x !== i);
    }
    this.box.visible = false;
    if (silent) return;
    this.applyStock();
    this.app.events.emit('design:changed');
  }

  /** Oculta en el coche lo de serie de las ranuras que ocupan las piezas. */
  applyStock() {
    this.app.car?.setStockHidden(new Set(this.instances.map((i) => slotOf(i.def))));
  }

  clear() {
    for (const inst of [...this.instances]) if (!inst.isTwin) this.remove(inst);
  }

  /** Estado guardable: solo las piezas principales (las gemelas se recrean). */
  toJSON() {
    return this.instances.filter((i) => !i.isTwin).map((i) => ({
      id: i.def.id,
      offset: i.offset.toArray(),
      rotation: i.container.rotation.toArray().slice(0, 3),
      scale: i.container.scale.toArray(),
      acabado: i.acabado,
      ...(i.twin ? { twin: {
        offset: i.twin.offset.toArray(),
        rotation: i.twin.container.rotation.toArray().slice(0, 3),
        scale: i.twin.container.scale.toArray(),
      } } : {}),
    }));
  }

  fromJSON(list = []) {
    this.clear();
    for (const s of list) {
      const p = this.add(s.id, s);
      if (p?.twin && s.twin) {
        p.twin.offset.fromArray(s.twin.offset);
        p.twin.container.rotation.fromArray(s.twin.rotation);
        p.twin.container.scale.fromArray(s.twin.scale);
      }
    }
    this.sync();
  }
}
