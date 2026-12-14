import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { ENVIRONMENTS } from './environments.js';
import { device } from './device.js';

// Escena 3D: renderizador, cámara, luces, suelo y bucle de dibujo.

// Vistas de cámara predefinidas (dirección desde el centro del coche).
export const VIEWS = {
  tresCuartos: { nombre: '3/4 delantera', dir: [1, 0.42, 1.05] },
  frontal: { nombre: 'Frontal', dir: [0, 0.18, 1] },
  lateral: { nombre: 'Lateral', dir: [1, 0.12, 0] },
  trasera: { nombre: 'Trasera', dir: [0, 0.22, -1] },
  tresCuartosTrasera: { nombre: '3/4 trasera', dir: [-1, 0.45, -1.05] },
  cenital: { nombre: 'Cenital', dir: [0.001, 1, 0.0001] },
};

export class Viewport {
  constructor(container) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    // En móvil se limita la resolución interna para ir fluido.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, device.mobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#e9ecf0');
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(5.5, 2.6, 5.5);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.set(0, 0.6, 0);
    orbit.enableDamping = true;
    orbit.maxPolarAngle = Math.PI * 0.49;
    orbit.minDistance = 2.5;
    orbit.maxDistance = 15;
    if (device.compact) camera.position.multiplyScalar(1.35); // más lejos: el coche cabe en vertical

    const sun = new THREE.DirectionalLight('#ffffff', 2.2);
    sun.position.set(4, 8, 3);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(device.mobile ? 1024 : 2048);
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.02;
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 40 });
    scene.add(sun);

    const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.25 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    scene.add(ground);
    Object.assign(this, { renderer, scene, camera, orbit, sun, ground });
    this.setEnvironment('estudioClaro');
    this.beforeRender = new Set();
    // Si se asigna, sustituye al dibujado normal (lo usa el render final).
    this.renderOverride = null;

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
  }

  /** Cambia el entorno de luz (ver environments.js). */
  setEnvironment(key) {
    const e = ENVIRONMENTS[key] ?? ENVIRONMENTS.estudioClaro;
    if (this.envKey === key) return;
    this.envKey = key;
    this.scene.background = new THREE.Color(e.fondo);
    this.scene.environmentIntensity = e.entorno;
    this.renderer.toneMappingExposure = e.exposicion;
    this.sun.color.set(e.luz.color);
    this.sun.intensity = e.luz.intensidad;
    this.sun.position.set(...e.luz.posicion);
    this.ground.material.opacity = e.sombra;
    const visible = this.grid?.visible ?? true;
    if (this.grid) {
      this.scene.remove(this.grid);
      this.grid.dispose();
    }
    this.grid = new THREE.GridHelper(20, 40, e.rejilla[0], e.rejilla[1]);
    this.grid.position.y = 0.001;
    this.grid.visible = visible;
    this.scene.add(this.grid);
  }

  /** Lleva la cámara a una vista predefinida con una transición suave. */
  setView(key, { distance, duration = 450 } = {}) {
    const v = VIEWS[key];
    if (!v) return;
    const { camera, orbit } = this;
    const dist = distance ?? camera.position.distanceTo(orbit.target);
    const from = camera.position.clone();
    const to = new THREE.Vector3(...v.dir).normalize().multiplyScalar(dist).add(orbit.target);
    const maxPolar = orbit.maxPolarAngle;
    orbit.maxPolarAngle = key === 'cenital' ? Math.PI : maxPolar;
    const t0 = performance.now();
    if (this._viewTween) this.beforeRender.delete(this._viewTween);
    const tween = () => {
      const u = Math.min(1, (performance.now() - t0) / duration);
      const e = u * u * (3 - 2 * u);
      camera.position.lerpVectors(from, to, e);
      camera.lookAt(orbit.target);
      if (u >= 1) {
        this.beforeRender.delete(tween);
        orbit.maxPolarAngle = key === 'cenital' ? Math.PI * 0.5 : maxPolar;
      }
    };
    this._viewTween = tween;
    this.beforeRender.add(tween);
  }

  get canvas() {
    return this.renderer.domElement;
  }

  /** Coordenadas normalizadas (-1..1) de un evento de ratón. */
  pointerNDC(e, out = new THREE.Vector2()) {
    const r = this.canvas.getBoundingClientRect();
    return out.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  render() {
    for (const fn of this.beforeRender) fn();
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    this.renderer.setAnimationLoop(() => {
      if (this.renderOverride) {
        this.renderOverride();
        return;
      }
      this.orbit.update();
      this.render();
    });
  }
}
