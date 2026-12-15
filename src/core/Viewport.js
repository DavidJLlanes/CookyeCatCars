import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { ENVIRONMENTS, DEFAULT_ENVIRONMENT } from './environments.js';
import { studioEnvironment, gradientBackground, radialTexture } from './studio.js';
import { sky as skyTexture, rng } from '../scenes/kit.js';
import { device } from './device.js';
import { CALIDADES } from './quality.js';
import { ESCENARIOS, HORAS } from '../scenes/index.js';
import { mergeByMaterial } from '../car/merge.js';
import { addFade, fadeUniforms } from '../scenes/fade.js';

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

/** Alto de la plataforma del escaparate (el coche sube lo mismo). */
export const PLATFORM_HEIGHT = 0.09;

/** ¿Está o dentro de a (o es a)? */
const isInside = (o, a) => {
  for (let p = o; p; p = p.parent) if (p === a) return true;
  return false;
};

export class Viewport {
  constructor(container) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }); // alpha: fotos con fondo transparente
    // En móvil se limita la resolución interna para ir fluido.
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, device.mobile ? 1.5 : 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envCache = new Map();

    const camera = new THREE.PerspectiveCamera(40, window.innerWidth / window.innerHeight, 0.1, 100);
    camera.position.set(5.5, 2.6, 5.5);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.set(0, 0.6, 0);
    orbit.enableDamping = true;
    orbit.maxPolarAngle = Math.PI * 0.49;
    orbit.minDistance = 2.5;
    orbit.maxDistance = 22;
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
    ground.position.y = 0.002;
    ground.receiveShadow = true;
    scene.add(ground);
    Object.assign(this, { renderer, scene, camera, orbit, sun, ground });
    this.buildFloor();
    this.buildShowroom();
    this.setEnvironment(DEFAULT_ENVIRONMENT);
    this.beforeRender = new Set([() => this.animateScenery()]);
    this.hora = 'auto';
    // Si se asigna, sustituye al dibujado normal (lo usa el render final).
    this.renderOverride = null;

    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
      const pr = renderer.getPixelRatio();
      this.reflector?.getRenderTarget().setSize(window.innerWidth * pr * 0.6, window.innerHeight * pr * 0.6);
    });
  }

  /**
   * Suelo de exposición: espejo (solo en ordenador), un disco que lo funde
   * con el fondo y una sombra de contacto bajo el coche.
   */
  buildFloor() {
    const floor = new THREE.Group();
    if (!device.mobile) {
      const pr = this.renderer.getPixelRatio();
      this.reflector = new Reflector(new THREE.CircleGeometry(11, 64), {
        clipBias: 0.003,
        textureWidth: window.innerWidth * pr * 0.6,
        textureHeight: window.innerHeight * pr * 0.6,
        color: '#6f6f6f',
      });
      this.reflector.rotation.x = -Math.PI / 2;
      floor.add(this.reflector);
    }
    this.floorMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const disc = new THREE.Mesh(new THREE.CircleGeometry(18, 64), this.floorMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.0008;
    disc.renderOrder = -1;
    floor.add(disc);
    this.disc = disc;
    this.blob = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: '#000000', alphaMap: radialTexture(0.1, 1), transparent: true, depthWrite: false, opacity: 0.55 }),
    );
    this.blob.rotation.x = -Math.PI / 2;
    this.blob.position.y = 0.0015;
    floor.add(this.blob);
    this.floor = floor;
    this.scene.add(floor);
  }

  /**
   * Escaparate: plataforma bajo el coche y focos de colores. Se activan con
   * setShowroom(); el giro es el de la cámara (OrbitControls.autoRotate).
   */
  buildShowroom() {
    const g = new THREE.Group();
    const H = PLATFORM_HEIGHT;
    const top = new THREE.Mesh(
      new THREE.CylinderGeometry(3.1, 3.2, H, 72),
      new THREE.MeshStandardMaterial({ color: '#2a2d33', roughness: 0.35, metalness: 0.5, flatShading: true }),
    );
    top.position.y = H / 2;
    top.receiveShadow = true;
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(3.15, 0.018, 6, 96),
      new THREE.MeshStandardMaterial({ color: '#7fd4ff', emissive: '#5fc8ff', emissiveIntensity: 1.4 }),
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = H * 0.55;
    g.add(top, rim);
    g.visible = false;
    this.platform = g;

    const spots = new THREE.Group();
    for (const [color, pos] of [['#ff3fb4', [-4.5, 2.6, 2.5]], ['#22a7ff', [4.5, 2.6, -2.5]], ['#ffb020', [0.5, 3.2, -5.5]], ['#7c4dff', [0, 3.5, 5.5]]]) {
      const l = new THREE.PointLight(color, 26, 14, 1.6);
      l.position.set(...pos);
      spots.add(l);
    }
    spots.visible = false;
    this.spots = spots;
    this.scene.add(g, spots);
  }

  /** { plataforma, girar, luces }: activa cada parte del escaparate. */
  setShowroom({ plataforma = false, girar = false, luces = false } = {}) {
    this.platform.visible = plataforma;
    this.plataforma = plataforma;
    this.placeBlob();
    this.orbit.autoRotate = girar;
    this.orbit.autoRotateSpeed = 1.6;
    this.spots.visible = luces;
  }

  /** La sombra de contacto queda justo encima del suelo (o de la calle del escenario). */
  placeBlob() {
    this.blob.position.y = 0.0015 + (this.plataforma ? PLATFORM_HEIGHT : 0) + (this.scenery ? 0.035 : 0);
  }

  /**
   * Escenario de fondo (ver scenes/index.js), o el estudio si key no tiene
   * escenario. Se construye una vez y se guarda; cambiar es instantáneo.
   */
  setScenery(key) {
    const spec = ESCENARIOS[key]?.construir ? ESCENARIOS[key] : null;
    if (this.sceneryKey === key && (spec ? this.scenery : !this.scenery)) return this.applySceneryLook();
    this.sceneryKey = key;
    if (this.scenery) this.scene.remove(this.scenery);
    this.scenery = null;
    if (spec) {
      this.sceneryCache ??= new Map();
      if (!this.sceneryCache.has(key)) {
        const built = spec.construir(rng(key.length * 7919 + key.charCodeAt(0)));
        // El suelo se queda aparte (colores por cara); el resto se une por material.
        // Lo que se mueve (anima() en kit.js) también, en su sitio y sin unir.
        built.updateMatrixWorld(true);
        const suelos = [], animados = [];
        built.traverse((o) => {
          if (o.userData.suelo) suelos.push(o);
          else if (o.userData.anima && !animados.some((a) => isInside(o, a))) animados.push(o);
        });
        for (const o of animados) o.matrixWorld.decompose(o.position, o.quaternion, o.scale);
        [...suelos, ...animados].forEach((o) => o.removeFromParent());
        const g = mergeByMaterial(built);
        if (suelos.length) g.add(...suelos);
        if (animados.length) g.add(...animados);
        g.userData.animados = animados;
        const deSuelo = new Set();
        for (const o of suelos) o.traverse((m) => deSuelo.add(m));
        g.traverse((o) => {
          if (!o.isMesh) return;
          o.receiveShadow = true;
          o.castShadow = false;
          // Lo que no es suelo se aclara si tapa el coche (scenes/fade.js).
          if (!deSuelo.has(o)) [].concat(o.material).forEach(addFade);
        });
        g.userData.spec = spec;
        this.sceneryCache.set(key, g);
      }
      this.scenery = this.sceneryCache.get(key);
      this.scene.add(this.scenery);
    }
    this.applySceneryLook();
  }

  /** Calidad de imagen (ver core/quality.js): resolución, sombras y reflejo. */
  setQuality(key) {
    const q = CALIDADES[key]?.resolucion ? CALIDADES[key] : CALIDADES.alta;
    this.quality = CALIDADES[key]?.resolucion ? key : 'alta';
    const { renderer, sun } = this;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, q.resolucion));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.shadowMap.enabled = q.sombras > 0;
    if (q.sombras && sun.shadow.mapSize.x !== q.sombras) {
      sun.shadow.mapSize.setScalar(q.sombras);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    // Los materiales tienen que saber que las sombras han cambiado.
    this.scene.traverse((o) => { if (o.material) [].concat(o.material).forEach((m) => { m.needsUpdate = true; }); });
    if (this.reflejo !== q.reflejo) {
      this.reflejo = q.reflejo;
      const key0 = this.envKey;
      this.envKey = null;
      this.setEnvironment(key0); // rehace el suelo con o sin espejo
    }
    this.applySceneryLook();
  }

  /** Hora del día del escenario (ver HORAS en scenes/index.js). */
  setHour(key) {
    this.hora = HORAS[key] ? key : 'auto';
    this.applySceneryLook();
  }

  /** Cielo (con caché) de un escenario a una hora. */
  skyFor(spec, hora) {
    const cielo = hora?.cielo ?? spec.cielo;
    const estrellas = hora ? !!hora.estrellas : !!spec.estrellas;
    const key = `${cielo.join()}|${estrellas}`;
    this.skyCache ??= new Map();
    if (!this.skyCache.has(key)) this.skyCache.set(key, skyTexture(cielo, estrellas));
    return this.skyCache.get(key);
  }

  /**
   * Cielo, niebla, luz y suelo según haya escenario (visible) o no, y la
   * hora del día. Sin escenario todo vuelve a ser el del entorno de luz.
   */
  applySceneryLook() {
    const g = this.scenery?.visible ? this.scenery : null;
    const spec = g?.userData.spec;
    let e = ENVIRONMENTS[this.envKey];
    if (this.reflector) this.reflector.visible = !g && this.reflejo !== false;
    this.disc.visible = !g;
    this.ground.visible = !g; // el escenario recibe las sombras él mismo
    const hora = spec && !spec.horaFija && this.hora !== 'auto' ? HORAS[this.hora] : null;
    // Reflejos: los de la hora si la trae (de noche no se refleja un estudio claro).
    const envHora = hora?.entorno && ENVIRONMENTS[hora.entorno] ? hora.entorno : this.envKey;
    if (envHora !== this.envKey) e = ENVIRONMENTS[envHora];
    this.scene.environment = this.envTextures(envHora).env;
    // Luz: la del entorno, cambiada por la hora si la hay.
    this.sun.color.set(hora?.sol.color ?? e.luz.color);
    this.sun.intensity = e.luz.intensidad * (hora?.sol.intensidad ?? 1);
    this.sun.position.set(...(hora?.sol.posicion ?? e.luz.posicion));
    this.scene.environmentIntensity = e.entorno * (hora?.reflejos ?? 1);
    this.renderer.toneMappingExposure = e.exposicion * (hora?.exposicion ?? 1);
    if (!spec) {
      this.scene.background = this.envCache.get(this.envKey)?.bg ?? null;
      this.scene.fog = null;
    } else {
      this.scene.background = this.skyFor(spec, hora);
      const [color, cerca, lejos] = spec.niebla ?? ['#ffffff', 40, 90];
      this.scene.fog = spec.niebla || hora ? new THREE.Fog(hora ? (hora.niebla ?? hora.cielo[1]) : color, cerca, lejos) : null;
    }
    // Escenarios con paredes alrededor: la cámara no sale de ellas.
    this.orbit.maxDistance = spec?.distanciaMax ?? 22;
    this.placeBlob();
  }

  /** Muestra u oculta el escenario sin cambiarlo (conducir, foto transparente). */
  showScenery(on) {
    if (!this.scenery) return;
    this.scenery.visible = on;
    this.applySceneryLook();
  }

  /** Mueve lo animado del escenario (nubes, aspas, olas…). */
  animateScenery() {
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - (this.lastTick ?? now));
    this.lastTick = now;
    if (!this.scenery?.visible) return;
    fadeUniforms.uFadeCam.value.copy(this.camera.position);
    fadeUniforms.uFadeTarget.value.copy(this.orbit.target);
    for (const o of this.scenery.userData.animados) o.userData.anima(o, now, dt);
  }

  /** Altura del suelo bajo el coche (sube con la plataforma). */
  get floorY() {
    return this.platform.visible ? PLATFORM_HEIGHT : 0;
  }

  /**
   * Coloca la cámara al instante en una vista, a la distancia justa para que
   * quepa el objeto. Devuelve la función que deja la cámara como estaba.
   */
  frame(key, object, margen = 1.12) {
    const { camera, orbit } = this;
    const prev = { pos: camera.position.clone(), target: orbit.target.clone() };
    const sphere = new THREE.Box3().setFromObject(object).getBoundingSphere(new THREE.Sphere());
    const fov = THREE.MathUtils.degToRad(camera.fov) / 2;
    const fit = Math.min(fov, Math.atan(Math.tan(fov) * camera.aspect));
    const dist = (sphere.radius / Math.sin(fit)) * margen;
    orbit.target.copy(sphere.center);
    camera.position.copy(new THREE.Vector3(...VIEWS[key].dir).normalize().multiplyScalar(dist).add(sphere.center));
    camera.lookAt(orbit.target);
    return () => {
      camera.position.copy(prev.pos);
      orbit.target.copy(prev.target);
      camera.lookAt(orbit.target);
    };
  }

  /** Tamaño de la sombra de contacto (largo y ancho del coche). */
  setFootprint(largo, ancho) {
    this.blob.scale.set(ancho * 1.25, largo * 1.12, 1);
  }

  /** Opacidad del suelo según la distancia: deja ver el reflejo cerca del coche. */
  floorAlpha(reflejo) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    const near = Math.round((1 - reflejo) * 255);
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, `rgb(${near},${near},${near})`);
    grd.addColorStop(0.12, `rgb(${near},${near},${near})`);
    grd.addColorStop(0.5, '#ffffff');
    grd.addColorStop(0.62, '#ffffff');
    grd.addColorStop(1, '#000000');
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  /** Reflejos y fondo de un entorno de luz (se hacen una vez). */
  envTextures(key) {
    if (!this.envCache.has(key)) {
      const e = ENVIRONMENTS[key];
      this.envCache.set(key, { env: studioEnvironment(this.pmrem, e.estudio).texture, bg: gradientBackground(e.degradado) });
    }
    return this.envCache.get(key);
  }

  /** Cambia el entorno de luz (ver environments.js). */
  setEnvironment(key) {
    if (!ENVIRONMENTS[key]) key = DEFAULT_ENVIRONMENT;
    const e = ENVIRONMENTS[key];
    if (this.envKey === key) return;
    this.envKey = key;
    const cached = this.envTextures(key);
    this.scene.environment = cached.env;
    this.scene.background = cached.bg;
    this.scene.environmentIntensity = e.entorno;
    this.renderer.toneMappingExposure = e.exposicion;
    this.sun.color.set(e.luz.color);
    this.sun.intensity = e.luz.intensidad;
    this.sun.position.set(...e.luz.posicion);
    if (this.disc) this.applySceneryLook(); // luz y cielo con el escenario y la hora
    this.ground.material.opacity = e.sombra;
    this.blob.material.opacity = 0.35 + e.sombra * 0.5;
    this.floorMat.color.set(e.suelo.color);
    this.floorMat.alphaMap?.dispose();
    this.floorMat.alphaMap = this.floorAlpha(this.reflector && this.reflejo !== false ? e.suelo.reflejo : 0);
    this.floorMat.needsUpdate = true;
    const visible = this.grid?.visible ?? false;
    if (this.grid) {
      this.scene.remove(this.grid);
      this.grid.dispose();
    }
    this.grid = new THREE.GridHelper(20, 40, e.rejilla[0], e.rejilla[1]);
    this.grid.position.y = 0.003;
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
