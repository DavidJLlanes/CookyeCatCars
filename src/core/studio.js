import * as THREE from 'three';

// Estudio fotográfico virtual que se refleja en la pintura: paredes en
// degradado y cajas de luz alargadas (las tiras de luz que se ven correr por
// la carrocería en las fotos de coches). Se convierte en un mapa de entorno
// con PMREMGenerator.

function gradientSphere([top, bottom]) {
  const geo = new THREE.SphereGeometry(40, 32, 16);
  const colors = [];
  const a = new THREE.Color(top), b = new THREE.Color(bottom), c = new THREE.Color();
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = THREE.MathUtils.smoothstep(pos.getY(i) / 40, -0.2, 0.6);
    c.copy(b).lerp(a, u);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide }));
}

function softbox(w, h, color, strength, pos, look = [0, 0.5, 0]) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(strength), side: THREE.DoubleSide });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  m.position.set(...pos);
  m.lookAt(...look);
  return m;
}

/** Escena del estudio de un entorno (ver environments.js). */
export function studioScene(spec) {
  const s = new THREE.Scene();
  s.add(gradientSphere(spec.paredes));
  const k = spec.fuerza;
  const [left, right] = spec.acentos ?? [spec.cajas, spec.cajas];
  // Caja grande cenital y dos tiras largas a los lados.
  s.add(softbox(10, 4, spec.cajas, k, [0, 14, 0], [0, 0, 0]));
  s.add(softbox(22, 1.2, right, k * 1.2, [12, 5, 0]));
  s.add(softbox(22, 1.2, left, k * 1.2, [-12, 5, 0]));
  // Tiras altas en diagonal (reflejos en capó y techo) y luz de recorte trasera.
  s.add(softbox(14, 0.6, spec.cajas, k, [6, 11, 8], [0, 0, 0]));
  s.add(softbox(14, 0.6, spec.cajas, k, [-6, 11, -8], [0, 0, 0]));
  s.add(softbox(8, 2.5, spec.cajas, k * 0.5, [0, 4, -14]));
  s.add(softbox(8, 2.5, spec.cajas, k * 0.35, [0, 4, 14]));
  return s;
}

export function studioEnvironment(pmrem, spec) {
  const scene = studioScene(spec);
  const rt = pmrem.fromScene(scene, 0.02);
  scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
  return rt;
}

/** Fondo de pantalla en degradado radial. */
export function gradientBackground([center, edge]) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 110, 10, 128, 128, 190);
  grd.addColorStop(0, center);
  grd.addColorStop(1, edge);
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Textura radial (blanco en el centro, negro en el borde) para fundidos. */
export function radialTexture(inner = 0.0, outer = 1.0) {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 128 * inner, 128, 128, 128 * outer);
  grd.addColorStop(0, '#ffffff');
  grd.addColorStop(1, '#000000');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
