import * as THREE from 'three';
import { device } from '../core/device.js';

// Puntos de control visibles (esferas) para deformar la carrocería.

const matNormal = new THREE.MeshBasicMaterial({ color: '#1f7aff', depthTest: false, transparent: true, opacity: 0.85 });
const matSel = new THREE.MeshBasicMaterial({ color: '#ff7a00', depthTest: false });
const matMirror = new THREE.MeshBasicMaterial({ color: '#ffb366', depthTest: false, transparent: true, opacity: 0.85 });
const sphere = new THREE.SphereGeometry(device.touch ? 0.075 : 0.045, 16, 12); // más grandes para el dedo

export class ControlPoints {
  constructor(app) {
    this.app = app;
    this.group = new THREE.Group();
    app.viewport.scene.add(this.group);
    this.meshes = [];
    this.visible = true;

    app.selection.register({
      kind: 'handle',
      priority: 10,
      modes: ['translate'],
      objects: () => this.meshes,
      onChange: (mesh) => this.onDrag(mesh),
      onSelect: (mesh) => this.highlight(mesh),
    });
    app.events.on('car:built', () => this.rebuild());
    app.events.on('car:deformed', () => this.sync());
  }

  rebuild() {
    this.group.clear();
    this.meshes = this.app.car.deformer.handles.map((h) => {
      const m = new THREE.Mesh(sphere, matNormal);
      m.renderOrder = 10;
      m.userData.handle = h;
      m.visible = this.visible;
      this.group.add(m);
      return m;
    });
    this.sync();
  }

  setVisible(v) {
    this.visible = v;
    for (const m of this.meshes) m.visible = v;
    if (!v && this.app.selection.current?.provider.kind === 'handle') this.app.selection.select(null);
  }

  sync() {
    const { deformer } = this.app.car;
    const dragging = this.app.selection.gizmo.dragging ? this.app.selection.current?.object : null;
    for (const m of this.meshes) {
      if (m === dragging) continue;
      deformer.handlePosition(m.userData.handle, m.position);
    }
  }

  onDrag(mesh) {
    const { car, design } = this.app;
    const h = mesh.userData.handle;
    const offset = mesh.position.clone().divide(car.deformer.scale).sub(h.rest);
    car.deformer.setOffset(h, offset, design.simetria);
    if (design.simetria && h.central) car.deformer.handlePosition(h, mesh.position);
    this.app.updateCar();
  }

  highlight(mesh) {
    for (const m of this.meshes) m.material = matNormal;
    if (!mesh) return;
    mesh.material = matSel;
    const mirror = mesh.userData.handle.mirror;
    if (mirror && this.app.design.simetria) {
      const twin = this.meshes.find((m) => m.userData.handle === mirror);
      if (twin) twin.material = matMirror;
    }
  }
}
