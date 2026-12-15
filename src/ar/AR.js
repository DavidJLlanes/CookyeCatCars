import * as THREE from 'three';
import { toast } from '../ui/Toast.js';
import { hideHelpers } from '../io/export.js';
import { slug } from '../io/files.js';

// Ver el coche en tu salón (realidad aumentada), sin instalar nada:
// - iPhone / iPad: se exporta a USDZ y se abre con AR Quick Look.
// - Android (Chrome con ARCore): WebXR; se busca el suelo con la cámara y
//   se toca para poner el coche. Tamaño real o de juguete.
// En el resto de dispositivos avisa de dónde funciona. Se carga al usarlo.

export const AR = {
  juguete: 0.12, // escala del modo juguete (el coche cabe en una mesa)
};

const quickLook = () => document.createElement('a').relList?.supports?.('ar');
const webxr = async () => {
  try { return !!(await navigator.xr?.isSessionSupported('immersive-ar')); } catch { return false; }
};

export async function openAR(app) {
  if (quickLook()) return openQuickLook(app);
  if (await webxr()) return new WebXRView(app).start();
  toast('La realidad aumentada funciona en el móvil: iPhone o iPad, y Android con Chrome', 4500);
  return null;
}

/** El coche en USDZ (el formato de Apple), como Blob. */
export async function exportUSDZ(app) {
  const { USDZExporter } = await import('three/addons/exporters/USDZExporter.js');
  const restore = hideHelpers(app);
  try {
    const data = await new USDZExporter().parseAsync(app.car.group);
    return new Blob([data], { type: 'model/vnd.usdz+zip' });
  } finally {
    restore();
  }
}

/** iPhone / iPad: USDZ y AR Quick Look. */
async function openQuickLook(app) {
  toast('Preparando el coche…');
  const url = URL.createObjectURL(await exportUSDZ(app));
  const a = document.createElement('a');
  a.rel = 'ar';
  a.href = url;
  a.download = `${slug(app.design.nombre)}.usdz`;
  a.appendChild(document.createElement('img')); // Quick Look lo pide
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Android: sesión WebXR con detección del suelo. */
class WebXRView {
  constructor(app) {
    this.app = app;
    this.escala = 1;
  }

  async start() {
    const { app } = this;
    const vp = app.viewport;
    const ui = document.createElement('div');
    ui.className = 'ar-ui';
    ui.innerHTML = `<p>Mueve el móvil para buscar el suelo y tócalo para poner el coche</p>
      <div><button type="button" data-act="size">🧸 Tamaño juguete</button><button type="button" data-act="exit">✕ Salir</button></div>`;
    document.body.appendChild(ui);
    this.ui = ui;
    let session;
    try {
      session = await navigator.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: ui },
      });
    } catch {
      ui.remove();
      toast('No se pudo abrir la cámara para la realidad aumentada');
      return;
    }
    this.session = session;
    ui.addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      if (act === 'exit') session.end();
      if (act === 'size') {
        this.escala = this.escala === 1 ? AR.juguete : 1;
        e.target.textContent = this.escala === 1 ? '🧸 Tamaño juguete' : '🚗 Tamaño real';
        app.car.group.scale.setScalar(this.escala);
      }
    });

    // Lo que no se ve en la realidad aumentada: fondo, suelo, escenario, ayudas.
    this.saved = {
      bg: vp.scene.background, fog: vp.scene.fog, pos: app.car.group.position.clone(), visible: app.car.group.visible,
      floor: vp.floor.visible, platform: vp.platform.visible, scenery: vp.scenery?.visible,
    };
    this.restoreHelpers = hideHelpers(app);
    vp.scene.background = null;
    vp.scene.fog = null;
    vp.floor.visible = false;
    vp.platform.visible = false;
    vp.ground.visible = true; // sombra sobre el suelo de verdad
    if (vp.scenery) vp.scenery.visible = false;
    app.car.group.visible = false;

    // Aro que marca dónde va el coche.
    this.reticle = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ff7a00' }));
    this.reticle.matrixAutoUpdate = false;
    this.reticle.visible = false;
    vp.scene.add(this.reticle);

    const r = vp.renderer;
    r.xr.enabled = true;
    r.xr.setReferenceSpaceType('local');
    await r.xr.setSession(session);
    const viewer = await session.requestReferenceSpace('viewer');
    this.hitSource = await session.requestHitTestSource({ space: viewer });
    session.addEventListener('select', () => this.place());
    session.addEventListener('end', () => this.stop());
    vp.renderOverride = () => this.frame();
  }

  frame() {
    const vp = this.app.viewport;
    const frame = vp.renderer.xr.getFrame();
    if (frame && this.hitSource) {
      const hit = frame.getHitTestResults(this.hitSource)[0];
      const pose = hit?.getPose(vp.renderer.xr.getReferenceSpace());
      this.reticle.visible = !!pose;
      if (pose) this.reticle.matrix.fromArray(pose.transform.matrix);
    }
    vp.renderer.render(vp.scene, vp.camera);
  }

  /** Pone el coche donde está el aro, mirando hacia el móvil. */
  place() {
    if (!this.reticle.visible) return;
    const { app } = this;
    const vp = app.viewport;
    const p = new THREE.Vector3().setFromMatrixPosition(this.reticle.matrix);
    const car = app.car.group;
    car.position.copy(p);
    car.scale.setScalar(this.escala);
    const cam = vp.renderer.xr.getCamera().position;
    car.rotation.y = Math.atan2(cam.x - p.x, cam.z - p.z);
    car.visible = true;
    vp.ground.position.y = p.y + 0.002;
    vp.blob.visible = false;
    this.ui.querySelector('p').textContent = 'Toca otro sitio para moverlo';
  }

  stop() {
    const { app } = this;
    const vp = app.viewport;
    const s = this.saved;
    vp.renderOverride = null;
    vp.renderer.xr.enabled = false;
    this.hitSource?.cancel?.();
    vp.scene.remove(this.reticle);
    const car = app.car.group;
    car.position.copy(s.pos);
    car.rotation.set(0, 0, 0);
    car.scale.setScalar(1);
    car.visible = s.visible;
    vp.ground.position.y = 0.002;
    vp.blob.visible = true;
    vp.floor.visible = s.floor;
    vp.platform.visible = s.platform;
    if (vp.scenery) vp.scenery.visible = s.scenery;
    this.restoreHelpers();
    vp.applySceneryLook();
    this.ui.remove();
    vp.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}
