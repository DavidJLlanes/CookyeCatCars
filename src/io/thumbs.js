import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mergeByMaterial } from '../car/merge.js';

// Miniaturas (imágenes pequeñas) de piezas, bases o cualquier objeto 3D.
// Usa un renderizador propio y pequeño, fuera de la pantalla, para no
// tocar la vista principal. Se crea la primera vez que hace falta.

const V3 = THREE.Vector3;
let shared = null;

function setup(size) {
  if (shared && shared.size === size) return shared;
  shared?.renderer.dispose();
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(size, size);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.8;
  const sun = new THREE.DirectionalLight('#ffffff', 2);
  sun.position.set(3, 6, 4);
  scene.add(sun, new THREE.HemisphereLight('#ffffff', '#8a8f99', 0.6));
  const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 100);
  shared = { renderer, scene, camera, size };
  return shared;
}

/**
 * Imagen PNG (data URL) de un objeto, encuadrado desde `dir`. El objeto no
 * cambia ni se libera (eso lo decide quien llama).
 */
export function thumbnail(object, { size = 128, dir = [1, 0.6, 1.2], margen = 1.05 } = {}) {
  const { renderer, scene, camera } = setup(size);
  scene.add(object);
  object.updateMatrixWorld(true);
  const sphere = new THREE.Box3().setFromObject(object).getBoundingSphere(new THREE.Sphere());
  const r = Math.max(sphere.radius, 0.05);
  const dist = (r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2))) * margen;
  camera.position.copy(new V3(...dir).normalize().multiplyScalar(dist).add(sphere.center));
  camera.near = dist / 50;
  camera.far = dist * 4;
  camera.updateProjectionMatrix();
  camera.lookAt(sphere.center);
  renderer.render(scene, camera);
  scene.remove(object);
  return renderer.domElement.toDataURL('image/png');
}

/** Desde dónde se mira una pieza según dónde está en el coche. */
function viewFor(obj) {
  const c = new THREE.Box3().setFromObject(obj).getCenter(new V3());
  if (c.y > 1.15) return [0.9, 1.4, 1];      // en el techo: desde arriba
  if (c.z > 0.6) return [0.75, 0.45, 1.4];  // delante
  if (c.z < -0.6) return [-0.75, 0.5, -1.4]; // detrás
  return [1.5, 0.5, 0.45];                  // en el lateral
}

const cache = new Map();

/**
 * Miniatura de la variante `v` de una ranura, construida para el coche
 * actual (sus medidas y colores). null si la pieza no se puede construir.
 */
export function partThumbnail(car, def, slot, v, s, size = 112) {
  const key = `${car.base.nombre}|${slot}|${v}|${car.materials.pintura.color.getHexString()}|${car.design.colorPiezas?.[slot] ?? ''}`;
  if (cache.has(key)) return cache.get(key);
  let url = null;
  try {
    const obj = car.paintPart(slot, mergeByMaterial(def.variantes[v].construir(s, car.materials, car)));
    if (!new THREE.Box3().setFromObject(obj).isEmpty()) url = thumbnail(obj, { size, dir: viewFor(obj) });
    obj.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  } catch (e) {
    console.warn('Miniatura', slot, v, e);
  }
  cache.set(key, url);
  return url;
}
