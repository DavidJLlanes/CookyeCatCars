import * as THREE from 'three';
import { buildTrack, nearest, startPose, TRACK } from './Track.js';
import { device } from '../core/device.js';
import { sound } from '../core/sound.js';

// Modo conducir: el coche diseñado da vueltas a un circuito. Física arcade
// (velocidad, giro según la batalla), cámara de persecución, ruedas que
// giran y dirección en las delanteras. Teclado (WASD / flechas, espacio
// frena, Esc sale) y botones táctiles. Al salir, todo vuelve a su sitio.
// Las sensaciones de conducción se afinan en DRIVE.

export const DRIVE = {
  aceleracion: 7, // m/s²
  freno: 14,
  maxima: 13, // m/s (fuera del asfalto, la mitad)
  marchaAtras: 4,
  roce: 2.2, // desaceleración sin pisar nada
  giro: 0.5, // ángulo máximo de las ruedas (rad)
  // En móvil (pantalla vertical) la cámara va más lejos para ver la pista.
  camara: device.compact ? { atras: 8.5, alto: 3.4, mira: 3 } : { atras: 6.2, alto: 2.4, mira: 2.2 },
};

const V3 = THREE.Vector3;
const KEYS = {
  arriba: ['arrowup', 'w'], abajo: ['arrowdown', 's'], izquierda: ['arrowleft', 'a'], derecha: ['arrowright', 'd'], freno: [' '],
};

export class Drive {
  constructor(app) {
    this.app = app;
    this.active = false;
    this.input = { arriba: false, abajo: false, izquierda: false, derecha: false, freno: false };
    this.onKey = this.onKey.bind(this);
    this.buildUI();
  }

  buildUI() {
    const el = document.createElement('div');
    el.className = 'drive-ui';
    el.innerHTML = `
      <button class="drive-exit" type="button">✕ Salir</button>
      <div class="drive-speed"><b>0</b> km/h</div>
      <div class="drive-help">W A S D o flechas · Espacio frena · Esc sale</div>
      <div class="drive-pad left">
        <button type="button" data-k="izquierda" aria-label="Izquierda">◀</button>
        <button type="button" data-k="derecha" aria-label="Derecha">▶</button>
      </div>
      <div class="drive-pad right">
        <button type="button" data-k="abajo" aria-label="Frenar o atrás">▼</button>
        <button type="button" data-k="arriba" aria-label="Acelerar">▲</button>
      </div>`;
    document.body.appendChild(el);
    el.querySelector('.drive-exit').onclick = () => this.exit();
    for (const b of el.querySelectorAll('[data-k]')) {
      const k = b.dataset.k;
      const set = (on) => (e) => { e.preventDefault(); this.input[k] = on; b.classList.toggle('on', on); };
      b.addEventListener('pointerdown', set(true));
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, set(false));
    }
    this.ui = el;
    this.speedEl = el.querySelector('.drive-speed b');
  }

  enter() {
    if (this.active) return;
    const { app } = this;
    const vp = app.viewport;
    const car = app.car;
    this.active = true;
    // Lo que se cambia y hay que dejar como estaba al salir.
    this.saved = {
      cam: vp.camera.position.clone(), target: vp.orbit.target.clone(),
      handles: app.handles.group.visible, carY: car.group.position.y,
      sun: vp.sun.position.clone(), platform: vp.platform.visible, autoRotate: vp.orbit.autoRotate,
    };
    app.handles.tc.detach?.();
    app.handles.group.visible = false;
    vp.platform.visible = false;
    vp.showScenery(false); // se conduce en el circuito propio
    vp.orbit.enabled = false;
    vp.orbit.autoRotate = false;
    vp.scene.add(vp.sun.target);
    this.track = buildTrack();
    vp.scene.add(this.track);
    document.body.classList.add('driving');

    const { z } = car.base.ruedas;
    this.batalla = Math.abs(z[0] - z[1]);
    this.radio = car.base.ruedas.radio;
    this.ejeMedio = (z[0] + z[1]) / 2; // las ruedas por delante de esto giran
    const salida = startPose(); // en la recta de meta, mirando hacia delante
    this.pos = salida.pos.addScaledVector(new V3(Math.sin(salida.heading), 0, Math.cos(salida.heading)), -2);
    this.heading = salida.heading;
    this.speed = 0;
    this.steer = 0;
    car.group.position.y = 0;
    car.group.rotation.y = this.heading;
    for (const w of car.wheelGroup.children) w.rotation.order = 'YXZ';
    car.body.rotation.x = 0;
    this.place();
    vp.camera.position.copy(this.chasePoint());
    this.last = performance.now();
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKey);
    vp.renderOverride = () => this.frame();
    sound.startEngine();
  }

  exit() {
    if (!this.active) return;
    const { app } = this;
    const vp = app.viewport;
    const car = app.car;
    const s = this.saved;
    this.active = false;
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKey);
    vp.renderOverride = null;
    sound.stopEngine();
    vp.scene.remove(this.track);
    this.track.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
    this.track = null;
    document.body.classList.remove('driving');
    car.group.position.set(0, s.carY, 0);
    car.group.rotation.set(0, 0, 0);
    for (const w of car.wheelGroup.children) w.rotation.set(0, 0, 0);
    car.applyStance(); // vuelve la postura del diseño
    vp.blob.position.x = vp.blob.position.z = 0;
    vp.blob.rotation.z = 0;
    vp.sun.position.copy(s.sun);
    vp.sun.target.position.set(0, 0, 0);
    vp.sun.target.updateMatrixWorld();
    vp.platform.visible = s.platform;
    vp.showScenery(true);
    vp.orbit.autoRotate = s.autoRotate;
    vp.camera.position.copy(s.cam);
    vp.orbit.target.copy(s.target);
    vp.orbit.enabled = true;
    app.handles.group.visible = s.handles;
    Object.keys(this.input).forEach((k) => { this.input[k] = false; });
  }

  onKey(e) {
    const k = e.key.toLowerCase();
    if (e.type === 'keydown' && k === 'escape') { this.exit(); return; }
    for (const [name, keys] of Object.entries(KEYS)) {
      if (keys.includes(k)) {
        this.input[name] = e.type === 'keydown';
        e.preventDefault();
      }
    }
  }

  frame() {
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    this.step(dt);
    this.app.viewport.render();
  }

  step(dt) {
    const D = DRIVE;
    const i = this.input;
    const cerca = nearest(this.pos.x, this.pos.z);
    const asfalto = cerca.d < TRACK.ancho / 2 + 0.2;
    const max = asfalto ? D.maxima : D.maxima * 0.5;
    let v = this.speed;
    if (i.arriba) v += D.aceleracion * dt;
    else if (i.abajo) v -= (v > 0.1 ? D.freno : D.aceleracion * 0.6) * dt;
    else v -= Math.sign(v) * Math.min(Math.abs(v), D.roce * dt);
    if (i.freno) v -= Math.sign(v) * Math.min(Math.abs(v), D.freno * dt);
    if (v > max) v = Math.max(max, v - D.freno * dt); // al salirse frena poco a poco
    v = Math.max(-D.marchaAtras, v);
    this.speed = v;
    sound.setEngine(Math.min(1, Math.abs(v) / D.maxima), i.arriba ? 1 : 0);

    // La dirección vuelve sola al centro; con velocidad gira menos (más estable).
    const want = (i.izquierda ? 1 : 0) - (i.derecha ? 1 : 0);
    const lim = D.giro / (1 + Math.abs(v) * 0.06);
    this.steer += (want * lim - this.steer) * Math.min(1, dt * 8);
    this.heading += (v * Math.tan(this.steer) / this.batalla) * dt;
    this.pos.x += Math.sin(this.heading) * v * dt;
    this.pos.z += Math.cos(this.heading) * v * dt;
    // Valla invisible: no se aleja del circuito.
    const fuera = nearest(this.pos.x, this.pos.z);
    if (fuera.d > TRACK.margen) {
      this.pos.sub(fuera.p).setLength(TRACK.margen).add(fuera.p).setY(0);
      this.speed *= 0.3;
    }
    this.place(dt);
  }

  /** Coloca coche, ruedas, sombra, sol y cámara. */
  place(dt = 0) {
    const { app } = this;
    const vp = app.viewport;
    const car = app.car;
    car.group.position.set(this.pos.x, 0, this.pos.z);
    car.group.rotation.y = this.heading;
    const spin = (this.speed * dt) / this.radio;
    for (const w of car.wheelGroup.children) {
      w.rotation.x += spin;
      w.rotation.y = w.position.z > this.ejeMedio ? this.steer : 0;
    }
    vp.blob.position.set(this.pos.x, vp.blob.position.y, this.pos.z);
    vp.blob.rotation.z = this.heading;
    // El sol sigue al coche para que su sombra no se salga del mapa de sombras.
    vp.sun.target.position.copy(this.pos);
    vp.sun.target.updateMatrixWorld();
    vp.sun.position.copy(this.pos).add(this.saved.sun);
    const cam = this.chasePoint();
    const k = dt ? Math.min(1, dt * 4) : 1;
    vp.camera.position.lerp(cam, k);
    const fwd = new V3(Math.sin(this.heading), 0, Math.cos(this.heading));
    vp.camera.lookAt(this.pos.clone().addScaledVector(fwd, DRIVE.camara.mira).setY(0.7));
    this.speedEl.textContent = Math.round(Math.abs(this.speed) * 3.6 * 2); // escala de juguete
  }

  chasePoint() {
    const c = DRIVE.camara;
    const fwd = new V3(Math.sin(this.heading), 0, Math.cos(this.heading));
    return this.pos.clone().addScaledVector(fwd, -c.atras).setY(c.alto);
  }
}
