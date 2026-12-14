import * as THREE from 'three';
import { WebGLPathTracer, GradientEquirectTexture } from 'three-gpu-pathtracer';
import { ENVIRONMENTS, DEFAULT_ENVIRONMENT } from '../core/environments.js';
import { hideHelpers } from './helpers.js';

// Render final con path tracing (three-gpu-pathtracer).
//
// Mientras dura, el visor deja de dibujarse en tiempo real y acumula
// muestras de luz hasta llegar a la calidad pedida. La escena se prepara
// para el path tracer: cielo de estudio en degradado, dos luces de área
// tipo caja de luz y un suelo real en lugar del de solo sombras.

/**
 * El path tracer no reparte bien los materiales de una malla con varios
 * grupos, así que durante el render cada grupo se convierte en una malla
 * propia con un solo material. Devuelve una función que lo deshace.
 */
function splitMultiMaterial(root) {
  const created = [];
  const hidden = [];
  root.traverseVisible((o) => {
    if (!o.isMesh || !Array.isArray(o.material)) return;
    for (const g of o.geometry.groups) {
      const geo = new THREE.BufferGeometry();
      for (const [name, attr] of Object.entries(o.geometry.attributes)) geo.setAttribute(name, attr);
      geo.setIndex(new THREE.BufferAttribute(o.geometry.index.array.slice(g.start, g.start + g.count), 1));
      const m = new THREE.Mesh(geo, o.material[g.materialIndex]);
      m.matrixAutoUpdate = false;
      m.matrix.copy(o.matrix);
      o.parent.add(m);
      created.push(m);
    }
    hidden.push(o);
  });
  hidden.forEach((o) => { o.visible = false; });
  return () => {
    for (const m of created) {
      m.parent.remove(m);
      m.geometry.setIndex(null);
      m.geometry.dispose();
    }
    hidden.forEach((o) => { o.visible = true; });
  };
}

export class FinalRender {
  constructor(app) {
    this.app = app;
    this.pathTracer = null;
    this.active = null;
  }

  get running() {
    return !!this.active;
  }

  /**
   * Empieza a renderizar. onProgress(muestras, objetivo) se llama en cada
   * fotograma; onDone(urlPng) al llegar al objetivo.
   */
  startRaster({ scale, samples, onProgress, onDone }) {
    const { viewport } = this.app;
    const { renderer, orbit } = viewport;
    const restoreHelpers = hideHelpers(this.app);
    const prevRatio = renderer.getPixelRatio();
    const prevOrbit = orbit.enabled;
    orbit.enabled = false;
    renderer.setPixelRatio(prevRatio * scale);
    let frames = 0;
    viewport.renderOverride = () => {
      renderer.render(viewport.scene, viewport.camera);
      if (++frames === 3) {
        onProgress?.(samples, samples);
        onDone?.(renderer.domElement.toDataURL('image/png'));
      }
    };
    this.active = () => {
      viewport.renderOverride = null;
      renderer.setPixelRatio(prevRatio);
      orbit.enabled = prevOrbit;
      restoreHelpers();
    };
  }

  start({ samples = 256, scale = 1, onProgress, onDone } = {}) {
    if (this.active) this.stop();
    const { viewport, selection, design } = this.app;
    const { renderer, scene, camera, orbit } = viewport;
    selection.select(null);

    // Estilos de dibujo (cómic): el path tracer no sabe pintarlos, así que el
    // render final es el propio visor a la resolución pedida.
    if (this.app.look?.aspecto.toon) return this.startRaster({ scale, samples, onProgress, onDone });

    const env = ENVIRONMENTS[design.entorno] ?? ENVIRONMENTS[DEFAULT_ENVIRONMENT];
    const restoreHelpers = hideHelpers(this.app);

    // Entorno: degradado de estudio.
    const sky = new GradientEquirectTexture(256);
    sky.topColor.set(env.fondo).lerp(new THREE.Color('#ffffff'), 0.6);
    sky.bottomColor.set(env.fondo).multiplyScalar(0.35);
    sky.exponent = 1.4;
    sky.update();

    // Luces de estudio: dos cajas de luz y el sol del entorno.
    const lights = new THREE.Group();
    const box1 = new THREE.RectAreaLight('#ffffff', 6 * env.entorno, 6, 3);
    box1.position.set(0, 6, 0);
    box1.lookAt(0, 0, 0);
    const box2 = new THREE.RectAreaLight(env.luz.color, 3 * env.entorno, 3, 6);
    box2.position.set(-5, 3, 3);
    box2.lookAt(0, 0.6, 0);
    lights.add(box1, box2);
    scene.add(lights);

    // Suelo real (el visor usa uno que solo recibe sombras).
    const ground = viewport.ground;
    const groundMat = ground.material;
    ground.material = new THREE.MeshStandardMaterial({ color: env.suelo.color, roughness: Math.max(0.12, 0.9 - env.suelo.reflejo * 1.6) });
    const prev = {
      environment: scene.environment,
      background: scene.background,
      pixelRatio: renderer.getPixelRatio(),
      orbit: orbit.enabled,
    };
    scene.environment = sky;
    scene.background = new THREE.Color(env.fondo);
    orbit.enabled = false;
    renderer.setPixelRatio(prev.pixelRatio * scale);

    if (!this.pathTracer) {
      const pt = new WebGLPathTracer(renderer);
      pt.tiles.set(2, 2);
      pt.bounces = 6;
      pt.filterGlossyFactor = 0.5;
      pt.renderDelay = 0;
      pt.fadeDuration = 0;
      pt.minSamples = 1;
      this.pathTracer = pt;
    }
    const pt = this.pathTracer;
    pt.pausePathTracing = false;
    scene.updateMatrixWorld(true);
    const unsplit = splitMultiMaterial(scene);
    pt.setScene(scene, camera);

    let done = false;
    viewport.renderOverride = () => {
      pt.renderSample();
      if (done) return;
      const n = Math.floor(pt.samples);
      onProgress?.(Math.min(n, samples), samples);
      if (n >= samples) {
        done = true;
        pt.pausePathTracing = true;
        onDone?.(renderer.domElement.toDataURL('image/png'));
      }
    };

    this.active = () => {
      viewport.renderOverride = null;
      unsplit();
      scene.remove(lights);
      box1.dispose?.();
      box2.dispose?.();
      sky.dispose();
      ground.material.dispose();
      ground.material = groundMat;
      scene.environment = prev.environment;
      scene.background = prev.background;
      renderer.setPixelRatio(prev.pixelRatio);
      orbit.enabled = prev.orbit;
      restoreHelpers();
    };
  }

  stop() {
    this.active?.();
    this.active = null;
  }
}
