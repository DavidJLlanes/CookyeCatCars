import * as THREE from 'three';

// Pincel de escultura: modela la carrocería directamente arrastrando sobre ella.
//
// Herramientas:
//   empujar   hunde la superficie
//   tirar     la saca hacia fuera
//   suavizar  alisa bultos y arrugas
//   aplanar   la lleva hacia un plano
//
// Con simetría, cada trazo se repite en espejo en el otro lado.
// Para añadir una herramienta: una entrada en TOOLS con su función.

export const TOOLS = {
  tirar: { nombre: 'Tirar (sacar)' },
  empujar: { nombre: 'Empujar (hundir)' },
  suavizar: { nombre: 'Suavizar' },
  aplanar: { nombre: 'Aplanar' },
};

export class SculptBrush {
  constructor(app) {
    this.app = app;
    this.active = false;
    this.tool = 'tirar';
    this.size = 0.35; // radio en metros
    this.strength = 0.5;

    this.raycaster = new THREE.Raycaster();
    this.stroking = false;
    this.pendingEvent = null;
    this.delta = null;

    // Cursor: anillo orientado según la superficie.
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.96, 1, 48),
      new THREE.MeshBasicMaterial({ color: '#ff7a00', depthTest: false, transparent: true, opacity: 0.9, side: THREE.DoubleSide }),
    );
    ring.renderOrder = 20;
    ring.visible = false;
    this.cursor = ring;
    app.viewport.scene.add(ring);

    const canvas = app.viewport.canvas;
    canvas.addEventListener('pointerdown', (e) => this.onDown(e));
    canvas.addEventListener('pointermove', (e) => this.onMove(e));
    window.addEventListener('pointerup', () => this.onUp());
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey) return;
      if (e.key === 'b' || e.key === 'B') this.setActive(!this.active);
      if (!this.active) return;
      if (e.key === '[') this.setSize(this.size * 0.85);
      if (e.key === ']') this.setSize(this.size / 0.85);
    });
    app.viewport.beforeRender.add(() => this.flush());
  }

  setActive(v) {
    this.active = v;
    this.app.selection.enabled = !v;
    if (v) this.app.selection.select(null);
    this.cursor.visible = false;
    this.app.events.emit('brush:changed', this);
  }

  setSize(s) {
    this.size = Math.min(1.5, Math.max(0.05, s));
    this.app.events.emit('brush:changed', this);
  }

  hit(e) {
    const { viewport, car } = this.app;
    this.raycaster.setFromCamera(viewport.pointerNDC(e), viewport.camera);
    return this.raycaster.intersectObject(car.body, false)[0] ?? null;
  }

  onDown(e) {
    if (!this.active || e.button !== 0) return;
    const h = this.hit(e);
    if (!h) return; // fuera del coche: la cámara gira como siempre
    this.stroking = true;
    this.app.viewport.orbit.enabled = false;
    this.pendingEvent = e;
  }

  onMove(e) {
    if (!this.active) return;
    if (this.stroking) this.pendingEvent = e;
    else this.updateCursor(this.hit(e));
  }

  onUp() {
    if (!this.stroking) return;
    this.stroking = false;
    this.app.viewport.orbit.enabled = true;
    this.app.events.emit('design:changed');
  }

  updateCursor(h) {
    this.cursor.visible = !!h;
    if (!h) return;
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld);
    this.cursor.position.copy(h.point).addScaledVector(n, 0.005);
    this.cursor.lookAt(h.point.clone().add(n));
    this.cursor.scale.setScalar(this.size);
  }

  /** Aplica, como mucho una vez por fotograma, el último movimiento del trazo. */
  flush() {
    if (!this.stroking || !this.pendingEvent) return;
    const e = this.pendingEvent;
    this.pendingEvent = null;
    const h = this.hit(e);
    this.updateCursor(h);
    if (h) this.stamp(h);
  }

  stamp(h) {
    const { car, design } = this.app;
    const def = car.deformer;
    const pos = car.body.geometry.attributes.position.array;
    const nor = car.body.geometry.attributes.normal.array;
    const n = pos.length / 3;
    if (!this.delta || this.delta.length !== pos.length) this.delta = new Float32Array(pos.length);
    const D = this.delta;
    D.fill(0);

    const P = h.point;
    // Normal de la malla (mismo convenio que las normales de vértice) y
    // normal orientada hacia la cámara (hacia «fuera» de lo que se ve).
    const Nraw = h.face.normal.clone().normalize();
    const toCam = this.app.viewport.camera.position.clone().sub(P);
    const N = Nraw.dot(toCam) < 0 ? Nraw.clone().negate() : Nraw;
    const R = this.size;
    const R2 = R * R;
    const k = this.strength;
    const { offsets, list } = car.neighbors;
    const touched = [];

    for (let i = 0; i < n; i++) {
      const o = i * 3;
      const dx = pos[o] - P.x, dy = pos[o + 1] - P.y, dz = pos[o + 2] - P.z;
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R2) continue;
      // Solo la cara visible: no se arrastra el lado contrario de una pieza fina.
      if (nor[o] * Nraw.x + nor[o + 1] * Nraw.y + nor[o + 2] * Nraw.z < 0.1) continue;
      const f = (1 - d2 / R2) ** 2;
      touched.push(i);

      if (this.tool === 'tirar' || this.tool === 'empujar') {
        const s = (this.tool === 'tirar' ? 1 : -1) * 0.006 * k * f;
        D[o] = N.x * s; D[o + 1] = N.y * s; D[o + 2] = N.z * s;
      } else if (this.tool === 'suavizar') {
        let ax = 0, ay = 0, az = 0;
        const a = offsets[i], b = offsets[i + 1];
        for (let j = a; j < b; j++) {
          const q = list[j] * 3;
          ax += pos[q]; ay += pos[q + 1]; az += pos[q + 2];
        }
        const c = b - a || 1;
        const s = 0.5 * k * f;
        D[o] = (ax / c - pos[o]) * s; D[o + 1] = (ay / c - pos[o + 1]) * s; D[o + 2] = (az / c - pos[o + 2]) * s;
      } else if (this.tool === 'aplanar') {
        const dist = dx * N.x + dy * N.y + dz * N.z;
        const s = -dist * 0.3 * k * f;
        D[o] = N.x * s; D[o + 1] = N.y * s; D[o + 2] = N.z * s;
      }
    }

    // Se pasa a coordenadas de reposo (sin la escala global) y, con simetría,
    // se suma el trazo reflejado en el otro lado.
    const sc = def.scale;
    const S = def.sculpt;
    const mirror = car.mirror;
    const apply = (i, x, y, z) => {
      const o = i * 3;
      S[o] += x / sc.x; S[o + 1] += y / sc.y; S[o + 2] += z / sc.z;
    };
    for (const i of touched) {
      const o = i * 3;
      const m = mirror[i];
      if (!design.simetria) {
        apply(i, D[o], D[o + 1], D[o + 2]);
      } else if (m === i) {
        apply(i, 0, D[o + 1], D[o + 2]); // vértice central: no se mueve hacia los lados
      } else {
        apply(i, D[o], D[o + 1], D[o + 2]);
        apply(m, -D[o], D[o + 1], D[o + 2]);
      }
    }
    this.app.updateCar({ silent: true });
  }
}
