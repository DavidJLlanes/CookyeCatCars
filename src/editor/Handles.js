import * as THREE from 'three';
import { device } from '../core/device.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';

// Puntos arrastrables: uno por vértice editable de cada bloque visible.
// Al soltar, el lado izquierdo es siempre espejo del derecho y cada punto
// queda dentro de sus límites (cerca de su posición de serie, sobre el
// suelo y, si está en el plano central, sin salir de él).
// Los puntos van en su propia capa para elegirlos con el ratón sin tocar
// el resto de la escena.

const LAYER = 1;

// En pantallas táctiles, puntos más grandes: se aciertan mejor con el dedo.
const GEO = new THREE.SphereGeometry(device.touch ? 0.05 : 0.035, 12, 8);
const MAT = new THREE.MeshBasicMaterial({ color: '#2b7bff', depthTest: false, transparent: true, opacity: 0.9 });
const SEL = new THREE.MeshBasicMaterial({ color: '#ff7a00', depthTest: false });

export class Handles {
  constructor(app) {
    this.app = app;
    const { viewport } = app;
    this.group = new THREE.Group();
    this.selected = null;

    viewport.camera.layers.enable(LAYER);
    const tc = new TransformControls(viewport.camera, viewport.canvas);
    tc.setSize(0.7);
    viewport.scene.add(tc.getHelper());
    tc.addEventListener('dragging-changed', (e) => {
      viewport.orbit.enabled = !e.value;
      if (!e.value) app.changed(); // al soltar: guardar e historial
    });
    tc.addEventListener('objectChange', () => this.onDrag());
    this.tc = tc;

    // El reflejo del suelo no dibuja puntos ni gizmo.
    const refl = viewport.reflector;
    if (refl) {
      const draw = refl.onBeforeRender;
      refl.onBeforeRender = (...args) => {
        const prev = [this.group.visible, tc.getHelper().visible];
        this.group.visible = false;
        tc.getHelper().visible = false;
        draw.apply(refl, args);
        [this.group.visible, tc.getHelper().visible] = prev;
      };
    }

    // Clic (sin arrastrar) para elegir un punto.
    const ray = new THREE.Raycaster();
    ray.layers.set(LAYER);
    let down = null;
    viewport.canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    viewport.canvas.addEventListener('pointerup', (e) => {
      if (!down || tc.dragging || tc.axis) return;
      if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
      ray.setFromCamera(viewport.pointerNDC(e), viewport.camera);
      const hit = this.group.visible && ray.intersectObjects(this.group.children.filter((h) => h.visible))[0];
      this.select(hit ? hit.object : null);
      // Clic fuera de los puntos: lo atiende Picker (piezas y pegatinas).
      if (!hit) app.events.emit('pick', { ndc: viewport.pointerNDC(e) });
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.select(null); });
  }

  select(h) {
    if (this.selected) this.selected.material = MAT;
    this.selected = h;
    if (h) {
      h.material = SEL;
      this.tc.attach(h);
    } else this.tc.detach();
    this.app.events.emit('selection:changed', h ? h.userData : null);
  }

  /** Crea los puntos del coche actual (tras cambiar de base o de piezas). */
  rebuild() {
    this.select(null);
    this.group.removeFromParent();
    this.group.clear();
    const car = this.app.car;
    car.body.add(this.group); // sube y baja con la suspensión
    for (const b of car.blocks) {
      if (b.hidden) continue;
      // Sin simetría, los bloques simétricos también enseñan los puntos del lado izquierdo.
      const both = !this.app.design.simetria && b.asimetrico;
      b.verts.forEach((ring, i) => ring.forEach((p, k) => {
        if (!b.editable(i, k)) return;
        for (const lado of both && !b.isCenter(k) ? [1, -1] : [1]) {
          const h = new THREE.Mesh(GEO, MAT);
          h.layers.set(LAYER);
          h.renderOrder = 10;
          h.userData = { b, i, k, lado };
          h.position.copy(lado > 0 ? p : b.leftPoint(i, k));
          this.group.add(h);
        }
      }));
    }
    this.setVisible(this.app.design.verPuntos);
  }

  /** Coloca los puntos donde están sus vértices (tras deshacer, cargar…). */
  sync() {
    for (const h of this.group.children) {
      const { b, i, k, lado } = h.userData;
      h.position.copy(lado < 0 ? b.leftPoint(i, k) : b.verts[i][k]);
    }
  }

  setVisible(on) {
    this.group.visible = on;
    if (!on) this.select(null);
  }

  onDrag() {
    const h = this.tc.object;
    const { b, i, k, lado = 1 } = h.userData;
    const rest = b.rest[i][k];
    const L = b.limite;
    const p = h.position;
    const clamp = THREE.MathUtils.clamp;
    // Mismos límites en los dos lados (el izquierdo, en espejo).
    const x = lado * p.x;
    p.x = lado * (b.isCenter(k) ? 0 : clamp(x, Math.max(0.02, rest.x - L), rest.x + L));
    p.y = clamp(p.y, Math.max(0.05, rest.y - L), rest.y + L);
    p.z = clamp(p.z, rest.z - L, rest.z + L);
    const asym = !this.app.design.simetria && b.asimetrico && !b.isCenter(k);
    if (lado < 0) {
      // Lado izquierdo: solo cambia su desvío respecto al espejo del derecho.
      const m = b.verts[i][k].clone();
      m.x = -m.x;
      b.offL[i][k].copy(p).sub(m);
    } else if (asym) {
      // Lado derecho sin simetría: el izquierdo se queda donde estaba.
      const left = b.leftPoint(i, k);
      b.verts[i][k].copy(p);
      const m = p.clone();
      m.x = -m.x;
      b.offL[i][k].copy(left).sub(m);
    } else b.verts[i][k].copy(p);
    this.app.car.update();
  }
}
