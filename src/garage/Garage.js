import * as THREE from 'three';
import { ModularCar } from '../car/Car.js';
import { createMaterials, applyDesign } from '../car/materials.js';
import { BASES } from '../bases/index.js';
import { misDisenos } from '../io/myDesigns.js';
import { renderImage } from '../io/export.js';
import { serialize, cleanDesign } from '../io/design.js';
import { slug } from '../io/files.js';
import { saveImage } from '../io/saveImage.js';
import { toast } from '../ui/Toast.js';

// Garaje 3D: el coche abierto y los de «Mis diseños» aparcados en fila en el
// escenario Aparcamiento (scenes/index.js), para verlos juntos y sacar una
// foto de grupo. Al salir vuelve el escenario que había.
// Tocar un nombre abre ese diseño. Se carga bajo demanda (App.openGarage).

export const GARAJE = {
  maximo: 8,             // coches guardados que se aparcan (los más recientes)
  plaza: 3,              // m de ancho de cada plaza (las rayas del escenario)
  escenario: 'aparcamiento',
  camara: [0.35, 0.55, 1], // dirección de la cámara
};

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class Garage {
  constructor(app) {
    this.app = app;
    this.active = false;
    const el = document.createElement('div');
    el.className = 'garage-ui';
    el.innerHTML = `
      <header>
        <b>🅿️ Mi garaje</b>
        <span>
          <button type="button" data-act="photo">📷 Foto</button>
          <button type="button" data-act="exit">✕ Salir</button>
        </span>
      </header>
      <nav class="garage-cars"></nav>`;
    document.body.appendChild(el);
    this.el = el;
    this.nav = el.querySelector('.garage-cars');
    el.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'exit') this.exit();
      else if (act === 'photo') this.photo();
      const i = e.target.closest('[data-car]')?.dataset.car;
      if (i !== undefined) this.open(Number(i));
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.active) this.exit(); });
  }

  /** Construye un coche guardado con sus propios materiales. */
  build(data) {
    data = cleanDesign(data, this.app.defaults); // pueden venir de una copia importada
    if (!data) return null;
    const d = { ...structuredClone(this.app.defaults), ...data.ajustes };
    const base = BASES[d.base];
    if (!base) return null;
    const m = createMaterials();
    applyDesign(m, d, base);
    const car = new ModularCar(base, m, {
      llantas: d.llantas, neumaticos: d.neumaticos, suspension: d.suspension, piezas: d.piezas,
      posPiezas: d.posPiezas, colorPiezas: d.colorPiezas, numero: d.numero, pegatinas: d.pegatinas,
      giroRuedas: d.giroRuedas, inclinacion: d.inclinacion,
    });
    if (data.forma) car.setShape(data.forma);
    car.materials = m;
    return car;
  }

  enter() {
    const { app } = this;
    if (this.active || app.drive?.active) return;
    const guardados = misDisenos.list().slice(0, GARAJE.maximo)
      .map((nombre) => ({ nombre, data: misDisenos.get(nombre) }))
      .filter((c) => c.data?.ajustes && BASES[c.data.ajustes.base]);
    if (!guardados.length) {
      toast('Guarda coches en «Mis diseños» (Guardar y compartir) para verlos en el garaje', 4000);
      return;
    }
    const vp = app.viewport;
    this.active = true;
    this.saved = {
      handles: app.handles.group.visible, platform: vp.platform.visible, blob: vp.blob.visible,
      shadow: (({ left, right, top, bottom }) => ({ left, right, top, bottom }))(vp.sun.shadow.camera), autoRotate: vp.orbit.autoRotate,
    };
    app.handles.tc.detach?.();
    app.handles.group.visible = false;
    app.car.group.visible = false;
    vp.platform.visible = false;
    vp.blob.visible = false;
    vp.orbit.autoRotate = false;

    // En fila mirando a la cámara: el abierto en el centro y los guardados a los lados.
    this.list = [{ nombre: `${app.design.nombre || 'Sin nombre'} (abierto)`, actual: true, data: serialize(app) }, ...guardados];
    this.group = new THREE.Group();
    this.cars = [];
    const n = this.list.length;
    this.list.forEach((c, i) => {
      const built = this.build(c.data);
      if (!built) return;
      this.cars.push(built);
      const car = built.group;
      const plaza = Math.ceil(i / 2) * (i % 2 ? 1 : -1); // 0, +1, −1, +2, −2…
      car.position.set(plaza * GARAJE.plaza + (n % 2 ? 0 : GARAJE.plaza / 2), 0, 0);
      this.group.add(car);
    });
    vp.scene.add(this.group);
    this.saved.escenario = vp.sceneryKey;
    vp.setScenery(GARAJE.escenario);
    // Sombras para toda la fila.
    const ancho = (n / 2 + 1) * GARAJE.plaza;
    Object.assign(vp.sun.shadow.camera, { left: -ancho, right: ancho, top: ancho, bottom: -ancho });
    vp.sun.shadow.camera.updateProjectionMatrix();
    const cam = vp.camera, prev = { pos: cam.position.clone(), target: vp.orbit.target.clone() };
    const esfera = new THREE.Box3().setFromObject(this.group).getBoundingSphere(new THREE.Sphere());
    const fov = THREE.MathUtils.degToRad(cam.fov) / 2;
    const dist = (esfera.radius / Math.sin(Math.min(fov, Math.atan(Math.tan(fov) * cam.aspect)))) * 0.92;
    vp.orbit.target.copy(esfera.center);
    cam.position.copy(new THREE.Vector3(...GARAJE.camara).normalize().multiplyScalar(dist).add(esfera.center));
    cam.lookAt(vp.orbit.target);
    this.restoreCam = () => { cam.position.copy(prev.pos); vp.orbit.target.copy(prev.target); cam.lookAt(prev.target); };

    this.nav.innerHTML = this.list.map((c, i) => `<button type="button" data-car="${i}">${c.actual ? '★ ' : ''}${esc(c.nombre)}</button>`).join('');
    document.body.classList.add('in-garage');
  }

  /** Abre uno de los coches del garaje en el editor. */
  open(i) {
    const c = this.list?.[i];
    if (!c) return;
    this.exit();
    if (c.actual) return;
    if (this.app.load(c.data)) {
      this.app.changed();
      toast(`Abierto «${c.nombre}»`);
    }
  }

  photo() {
    const url = renderImage(this.app, { encuadre: 'actual', escala: 2 });
    return saveImage(url, `${slug('garaje-cookyecat')}.png`, { titulo: 'Mi garaje CookyeCat', aviso: '📷 Foto del garaje guardada' });
  }

  exit() {
    if (!this.active) return;
    const { app } = this;
    const vp = app.viewport;
    const s = this.saved;
    this.active = false;
    vp.scene.remove(this.group);
    for (const car of this.cars) {
      car.dispose();
      Object.values(car.materials).forEach((m) => m.dispose());
    }
    this.cars = [];
    this.group = null;
    Object.assign(vp.sun.shadow.camera, s.shadow);
    vp.sun.shadow.camera.updateProjectionMatrix();
    app.car.group.visible = true;
    app.handles.group.visible = s.handles;
    vp.platform.visible = s.platform;
    vp.blob.visible = s.blob;
    vp.orbit.autoRotate = s.autoRotate;
    this.restoreCam?.();
    vp.setScenery(s.escenario);
    document.body.classList.remove('in-garage');
  }
}
