import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { device } from '../core/device.js';

// Selección y gizmo de transformación únicos para todo el editor.
//
// Cualquier módulo puede registrar un "proveedor" de objetos seleccionables:
//   {
//     kind: 'handle' | 'part' | …,
//     priority: número (mayor = se elige antes si hay varios bajo el ratón),
//     objects(): Object3D[]            objetos que se pueden pinchar
//     resolve?(hitObject): Object3D    objeto a seleccionar a partir del pinchado
//     modes: ['translate', 'rotate', 'scale']   (vacío = sin gizmo)
//     onChange(object)                  llamado mientras se arrastra el gizmo
//     onSelect?(object | null)          llamado al seleccionar/deseleccionar
//   }

export class Selection {
  constructor(viewport, events) {
    this.viewport = viewport;
    this.events = events;
    this.providers = [];
    this.current = null; // { provider, object }
    this.mode = 'translate';
    this.enabled = true; // el pincel de escultura la desactiva mientras se usa

    const tc = new TransformControls(viewport.camera, viewport.canvas);
    tc.setSize(device.touch ? 1.25 : 0.8); // más grande con el dedo
    viewport.scene.add(tc.getHelper());
    tc.addEventListener('dragging-changed', (e) => {
      viewport.orbit.enabled = !e.value;
      if (!e.value) events.emit('design:changed');
    });
    tc.addEventListener('objectChange', () => this.current?.provider.onChange(this.current.object));
    this.gizmo = tc;

    this.raycaster = new THREE.Raycaster();
    let downAt = null;
    viewport.canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
    viewport.canvas.addEventListener('pointerup', (e) => {
      if (!downAt || tc.dragging) return;
      const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
      downAt = null;
      if (moved > 4 || tc.axis) return; // giro de cámara o clic en el gizmo
      this.pick(e);
    });
    window.addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLInputElement || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') this.select(null);
      if (e.key === 'w' || e.key === 'W') this.setMode('translate');
      if (e.key === 'e' || e.key === 'E') this.setMode('rotate');
      if (e.key === 'r' || e.key === 'R') this.setMode('scale');
      if ((e.key === 'Delete' || e.key === 'Backspace') && this.current?.provider.onDelete) {
        this.current.provider.onDelete(this.current.object);
      }
    });
  }

  register(provider) {
    this.providers.push(provider);
    this.providers.sort((a, b) => (b.priority ?? 0) - (a.priority ?? 0));
  }

  pick(e) {
    if (!this.enabled) return;
    this.raycaster.setFromCamera(this.viewport.pointerNDC(e), this.viewport.camera);
    for (const p of this.providers) {
      const objs = p.objects().filter((o) => o.visible);
      const hit = this.raycaster.intersectObjects(objs, true)[0];
      if (hit) {
        this.select(p, p.resolve ? p.resolve(hit.object) : hit.object);
        return;
      }
    }
    this.select(null);
  }

  /** select(provider, object) o select(null) para deseleccionar. */
  select(provider, object) {
    const prev = this.current;
    if (prev) prev.provider.onSelect?.(null, prev.object);
    if (!provider || !object) {
      this.current = null;
      this.gizmo.detach();
    } else {
      this.current = { provider, object };
      if (provider.modes.length) {
        if (!provider.modes.includes(this.mode)) this.mode = provider.modes[0];
        this.gizmo.setMode(this.mode);
        this.gizmo.attach(object);
      } else {
        this.gizmo.detach(); // sin gizmo (p. ej. vinilos: se ajustan desde el panel)
      }
      provider.onSelect?.(object);
    }
    this.events.emit('selection:changed', this.current ? { kind: provider.kind, object } : { kind: null });
  }

  setMode(mode) {
    if (this.current && !this.current.provider.modes.includes(mode)) return;
    this.mode = mode;
    this.gizmo.setMode(mode);
    this.events.emit('selection:changed', this.current ? { kind: this.current.provider.kind, object: this.current.object } : { kind: null });
  }

  /** Si el objeto seleccionado deja de existir. */
  forget(object) {
    if (this.current?.object === object) this.select(null);
  }
}
