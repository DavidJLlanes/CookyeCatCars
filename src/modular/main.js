import * as THREE from 'three';
import GUI from 'lil-gui';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { Viewport } from '../core/Viewport.js';
import { ModularCar, createMaterials } from './Car.js';
import { MODULAR_BASES } from './bases.js';
import { MODULAR_PARTS } from './parts.js';
import '../styles/main.css';

// Prototipo del editor modular low-poly: bloques con pocos vértices que se
// arrastran con simetría y límites; ventanas, luces y piezas encajadas.

const viewport = new Viewport(document.getElementById('app'));
viewport.setEnvironment('estudioClaro');
const materials = createMaterials();
const state = { base: 'compacto', color: MODULAR_BASES.compacto.color, suavizado: false, puntos: true };
for (const id of Object.keys(MODULAR_PARTS)) state[id] = false;

let car = null;
const handles = new THREE.Group();
viewport.scene.add(handles);
const handleGeo = new THREE.SphereGeometry(0.035, 12, 8);
const handleMat = new THREE.MeshBasicMaterial({ color: '#2b7bff', depthTest: false, transparent: true, opacity: 0.9 });
const handleSel = new THREE.MeshBasicMaterial({ color: '#ff7a00', depthTest: false });

function load(id) {
  if (car) viewport.scene.remove(car.group);
  car = new ModularCar(MODULAR_BASES[id], materials);
  viewport.scene.add(car.group);
  for (const p of Object.keys(MODULAR_PARTS)) if (state[p]) car.togglePart(p, true);
  buildHandles();
  viewport.setFootprint?.(4.4, 2);
}

function buildHandles() {
  handles.clear();
  for (const b of car.blocks) {
    b.verts.forEach((ring, i) => ring.forEach((p, k) => {
      const h = new THREE.Mesh(handleGeo, handleMat);
      h.renderOrder = 10;
      h.userData = { b, i, k };
      h.position.copy(p);
      handles.add(h);
    }));
  }
  handles.visible = state.puntos;
}

// Gizmo para mover el punto elegido.
const tc = new TransformControls(viewport.camera, viewport.canvas);
tc.setSize(0.7);
viewport.scene.add(tc.getHelper());
tc.addEventListener('dragging-changed', (e) => { viewport.orbit.enabled = !e.value; });
tc.addEventListener('objectChange', () => {
  const h = tc.object;
  const { b, i, k } = h.userData;
  const rest = b.rest[i][k];
  const L = b.limite;
  const p = h.position;
  // Límites: cerca de su posición original, por encima del suelo y, si está
  // en el plano central, sin salir de él. El lado izquierdo es siempre espejo.
  p.x = b.isCenter(k) ? 0 : THREE.MathUtils.clamp(p.x, Math.max(0.02, rest.x - L), rest.x + L);
  p.y = THREE.MathUtils.clamp(p.y, Math.max(0.05, rest.y - L), rest.y + L);
  p.z = THREE.MathUtils.clamp(p.z, rest.z - L, rest.z + L);
  b.verts[i][k].copy(p);
  car.update();
});

const ray = new THREE.Raycaster();
let down = null;
viewport.canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
viewport.canvas.addEventListener('pointerup', (e) => {
  if (!down || tc.dragging || tc.axis) return;
  if (Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 4) return;
  ray.setFromCamera(viewport.pointerNDC(e), viewport.camera);
  const hit = handles.visible && ray.intersectObjects(handles.children)[0];
  for (const h of handles.children) h.material = handleMat;
  if (hit) {
    hit.object.material = handleSel;
    tc.attach(hit.object);
  } else tc.detach();
});
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') tc.detach(); });

// Panel.
const gui = new GUI({ title: 'CookyeCat · Modular (prototipo)' });
function setBase(id) {
  state.base = id;
  state.color = MODULAR_BASES[id].color;
  materials.pintura.color.set(state.color);
  tc.detach();
  load(id);
  gui.controllersRecursive().forEach((c) => c.updateDisplay());
}
gui.add(state, 'base', Object.fromEntries(Object.entries(MODULAR_BASES).map(([k, v]) => [v.nombre, k]))).name('Base').onChange(setBase);
gui.addColor(state, 'color').name('Color').onChange((c) => materials.pintura.color.set(c));
gui.add(state, 'suavizado').name('Suavizado').onChange((on) => {
  for (const m of Object.values(materials)) { m.flatShading = !on; m.needsUpdate = true; }
});
gui.add(state, 'puntos').name('Ver puntos').onChange((on) => { handles.visible = on; if (!on) tc.detach(); });
const fp = gui.addFolder('Piezas');
for (const [id, def] of Object.entries(MODULAR_PARTS)) fp.add(state, id).name(def.nombre).onChange((on) => car.togglePart(id, on));
gui.add({ reset: () => { tc.detach(); car.reset(); buildHandles(); } }, 'reset').name('Restablecer forma');

materials.pintura.color.set(state.color);
load(state.base);
viewport.start();
window.modular = { get car() { return car; }, viewport, state, handles, tc, setBase, materials };
