import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import GUI from 'lil-gui';
import { BASES } from './bases.js';
import { buildCar, buildWheel, mirrorIndex } from './carGeometry.js';
import { Deformer } from './deformer.js';
import './style.css';

// ---------- Escena ----------
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
document.getElementById('app').appendChild(renderer.domElement);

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

const sun = new THREE.DirectionalLight('#ffffff', 2.2);
sun.position.set(4, 8, 3);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.02;
Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5 });
scene.add(sun);

const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.25 }));
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);
const grid = new THREE.GridHelper(20, 40, '#b8bec7', '#d3d8de');
grid.position.y = 0.001;
scene.add(grid);

// ---------- Estado ----------
const params = {
  base: 'berlina',
  color: BASES.berlina.color,
  simetria: true,
  radio: 0.7,
  largo: 1,
  ancho: 1,
  alto: 1,
  verPuntos: true,
  verMalla: false,
  restablecer: () => resetDesign(),
};

const bodyMaterial = new THREE.MeshPhysicalMaterial({
  color: params.color, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05,
  side: THREE.DoubleSide,
});
const glassMaterial = new THREE.MeshPhysicalMaterial({ color: '#0d1116', metalness: 0, roughness: 0.04, clearcoat: 1, side: THREE.DoubleSide });
const headlightMaterial = new THREE.MeshPhysicalMaterial({ color: '#e8eef5', emissive: '#cfe2ff', emissiveIntensity: 0.35, metalness: 0.2, roughness: 0.05, clearcoat: 1, side: THREE.DoubleSide });
const taillightMaterial = new THREE.MeshPhysicalMaterial({ color: '#7a0008', emissive: '#c8000f', emissiveIntensity: 0.45, roughness: 0.1, clearcoat: 1, side: THREE.DoubleSide });
const trimMaterial = new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: 0.65, side: THREE.DoubleSide });
const gapMaterial = new THREE.MeshStandardMaterial({ roughness: 0.6, side: THREE.DoubleSide });
const chromeMaterial = new THREE.MeshStandardMaterial({ color: '#d7dade', metalness: 1, roughness: 0.15 });
// En el mismo orden que MAT en carGeometry.js.
const carMaterials = [bodyMaterial, glassMaterial, headlightMaterial, taillightMaterial, trimMaterial, gapMaterial];
function setBodyColor(c) {
  bodyMaterial.color.set(c);
  gapMaterial.color.set(c).multiplyScalar(0.4);
}
setBodyColor(params.color);
const wheelMaterials = {
  neumatico: new THREE.MeshStandardMaterial({ color: '#18181a', roughness: 0.92 }),
  llanta: new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 1, roughness: 0.22 }),
  interior: new THREE.MeshStandardMaterial({ color: '#2a2b2e', metalness: 0.6, roughness: 0.5, side: THREE.DoubleSide }),
  freno: new THREE.MeshStandardMaterial({ color: '#55585e', metalness: 0.9, roughness: 0.4 }),
};
const wireMaterial = new THREE.MeshBasicMaterial({ color: '#111', wireframe: true, transparent: true, opacity: 0.18 });
const handleMaterial = new THREE.MeshBasicMaterial({ color: '#1f7aff', depthTest: false, transparent: true, opacity: 0.85 });
const handleSelMaterial = new THREE.MeshBasicMaterial({ color: '#ff7a00', depthTest: false });
const handleMirrorMaterial = new THREE.MeshBasicMaterial({ color: '#ffb366', depthTest: false, transparent: true, opacity: 0.85 });

let car = null; // { group, body, wire, deformer, handleMeshes, wheels }
let selected = null;

const transform = new TransformControls(camera, renderer.domElement);
transform.setSize(0.8);
scene.add(transform.getHelper());
transform.addEventListener('dragging-changed', (e) => { orbit.enabled = !e.value; });
transform.addEventListener('objectChange', onHandleMoved);

function loadBase(key) {
  if (car) {
    transform.detach();
    scene.remove(car.group);
    car.body.geometry.dispose();
  }
  selected = null;
  setInfo(null);
  const base = BASES[key];
  const { geometry, controlPoints, wheels: wheelRest, extras: extraRest } = buildCar(base);
  const deformer = new Deformer(geometry);
  deformer.radius = params.radio;

  const group = new THREE.Group();
  const body = new THREE.Mesh(geometry, carMaterials);
  body.castShadow = true;
  body.receiveShadow = true;
  const wire = new THREE.Mesh(geometry, wireMaterial);
  wire.visible = params.verMalla;
  group.add(body, wire);

  // Puntos de control: cada uno parte de un vértice concreto de la malla.
  const rest = deformer.rest;
  const at = (i) => new THREE.Vector3(rest[i * 3], rest[i * 3 + 1], rest[i * 3 + 2]);
  for (const c of controlPoints.central) {
    deformer.addHandle({ nombre: c.nombre, rest: at(c.index), central: true });
  }
  for (const c of controlPoints.lateral) {
    const right = deformer.addHandle({ nombre: `${c.nombre} (dcha.)`, rest: at(c.index) });
    deformer.addHandle({ nombre: `${c.nombre} (izda.)`, rest: at(mirrorIndex(c.index)), mirrorOf: right });
  }

  const handleGeo = new THREE.SphereGeometry(0.045, 16, 12);
  const handleMeshes = deformer.handles.map((h) => {
    const m = new THREE.Mesh(handleGeo, handleMaterial);
    m.renderOrder = 10;
    m.userData.handle = h;
    m.visible = params.verPuntos;
    group.add(m);
    return m;
  });

  const wheels = wheelRest.map((w) => {
    const mesh = buildWheel(base.ruedas.radio, base.ruedas.ancho, wheelMaterials);
    if (w.lado < 0) mesh.rotation.y = Math.PI;
    group.add(mesh);
    return { rest: w.pos, mesh };
  });

  const extras = extraRest.map((e) => {
    const mesh = buildExtra(e.tipo);
    if (e.lado < 0) mesh.scale.x = -1;
    group.add(mesh);
    return { rest: e.pos, mesh };
  });

  scene.add(group);
  car = { group, body, wire, deformer, handleMeshes, wheels, extras };
  applyAll();
}

function buildExtra(tipo) {
  const g = new THREE.Group();
  if (tipo === 'retrovisor') {
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), bodyMaterial);
    shell.scale.set(1.0, 0.62, 0.55);
    shell.position.x = 0.1;
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.085, 24), glassMaterial);
    glass.scale.set(1.0, 0.62, 1);
    glass.rotation.y = Math.PI;
    glass.position.set(0.1, 0, -0.045);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.06), trimMaterial);
    arm.position.x = -0.01;
    for (const m of [shell, arm]) m.castShadow = true;
    g.add(shell, glass, arm);
  } else if (tipo === 'escape') {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.12, 20, 1, true), chromeMaterial);
    pipe.rotation.x = Math.PI / 2;
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.034, 20), trimMaterial);
    inner.rotation.y = Math.PI;
    inner.position.z = -0.03;
    g.add(pipe, inner);
  }
  return g;
}

function syncHandlesAndWheels() {
  const { deformer, handleMeshes, wheels, extras } = car;
  for (const e of extras) deformer.deformPoint(e.rest, e.mesh.position);
  for (const m of handleMeshes) {
    if (m.userData.handle === selected?.userData.handle && transform.dragging) continue;
    deformer.handlePosition(m.userData.handle, m.position);
  }
  for (const w of wheels) {
    // Las ruedas siguen a la carrocería, pero apoyadas en el suelo.
    deformer.deformPoint(w.rest, w.mesh.position);
    w.mesh.position.y = w.rest.y;
  }
}

function applyAll() {
  car.deformer.radius = params.radio;
  car.deformer.scale.set(params.ancho, params.alto, params.largo);
  car.deformer.update();
  syncHandlesAndWheels();
}

function onHandleMoved() {
  if (!selected) return;
  const h = selected.userData.handle;
  const offset = selected.position.clone().divide(car.deformer.scale).sub(h.rest);
  car.deformer.setOffset(h, offset, params.simetria);
  // Si la simetría ha corregido el punto (p. ej. uno central), lo recolocamos.
  if (params.simetria && h.central) car.deformer.handlePosition(h, selected.position);
  car.deformer.update();
  syncHandlesAndWheels();
}

function select(mesh) {
  for (const m of car.handleMeshes) m.material = handleMaterial;
  selected = mesh;
  if (!mesh) {
    transform.detach();
    setInfo(null);
    return;
  }
  mesh.material = handleSelMaterial;
  const mirror = mesh.userData.handle.mirror;
  if (mirror && params.simetria) {
    car.handleMeshes.find((m) => m.userData.handle === mirror).material = handleMirrorMaterial;
  }
  transform.attach(mesh);
  setInfo(mesh.userData.handle);
}

function resetDesign() {
  car.deformer.reset();
  Object.assign(params, { largo: 1, ancho: 1, alto: 1 });
  gui.controllersRecursive().forEach((c) => c.updateDisplay());
  applyAll();
}

// ---------- Selección con el ratón ----------
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let downAt = null;
renderer.domElement.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!downAt || transform.dragging) return;
  const moved = Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]);
  downAt = null;
  if (moved > 4) return; // era un giro de cámara
  if (transform.axis) return; // clic sobre el gizmo
  pointer.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(pointer, camera);
  const visible = car.handleMeshes.filter((m) => m.visible);
  const hit = raycaster.intersectObjects(visible, false)[0];
  select(hit ? hit.object : null);
});
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') select(null);
});

// ---------- Interfaz ----------
const info = document.getElementById('info');
function setInfo(h) {
  info.innerHTML = h
    ? `<b>${h.nombre}</b><br>Arrastra las flechas para mover esta zona.${h.mirror && params.simetria ? '<br>El lado opuesto se mueve en espejo.' : ''}`
    : 'Haz clic en un punto azul para seleccionarlo y arrastra sus flechas para deformar la carrocería.<br>Arrastra el fondo para girar la cámara y usa la rueda para acercarte.';
}
setInfo(null);

const gui = new GUI({ title: 'CookyeCat Cars' });
gui.add(params, 'base', Object.fromEntries(Object.entries(BASES).map(([k, b]) => [b.nombre, k])))
  .name('Base')
  .onChange((k) => {
    params.color = BASES[k].color;
    setBodyColor(params.color);
    Object.assign(params, { largo: 1, ancho: 1, alto: 1 });
    gui.controllersRecursive().forEach((c) => c.updateDisplay());
    loadBase(k);
  });
gui.addColor(params, 'color').name('Color').onChange(setBodyColor);

const fEdit = gui.addFolder('Edición');
fEdit.add(params, 'simetria').name('Simetría').onChange(() => select(selected));
fEdit.add(params, 'radio', 0.3, 1.6, 0.05).name('Radio de influencia').onChange(applyAll);
fEdit.add(params, 'verPuntos').name('Ver puntos').onChange((v) => {
  car.handleMeshes.forEach((m) => { m.visible = v; });
  if (!v) select(null);
});
fEdit.add(params, 'verMalla').name('Ver malla').onChange((v) => { car.wire.visible = v; });

const fScale = gui.addFolder('Proporciones');
fScale.add(params, 'largo', 0.8, 1.25, 0.01).name('Largo').onChange(applyAll);
fScale.add(params, 'ancho', 0.8, 1.25, 0.01).name('Ancho').onChange(applyAll);
fScale.add(params, 'alto', 0.8, 1.25, 0.01).name('Alto').onChange(applyAll);

gui.add(params, 'restablecer').name('Restablecer diseño');

// ---------- Bucle ----------
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

loadBase(params.base);
renderer.setAnimationLoop(() => {
  orbit.update();
  renderer.render(scene, camera);
});

// Acceso desde la consola del navegador, útil para depurar.
window.cookyecat = { get car() { return car; }, params, select, applyAll, camera, orbit, loadBase };
