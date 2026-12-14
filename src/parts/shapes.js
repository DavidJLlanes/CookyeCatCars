import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Ayudas geométricas para construir piezas.
//
// Convenio de ejes (igual que el coche): X = ancho (derecha +), Y = alto,
// Z = largo (morro +). Las piezas laterales se construyen para el lado
// derecho; el gestor de piezas crea la del lado izquierdo en espejo.

/** Marca una malla para que reciba el acabado elegido (carrocería, carbono…). */
export function pintable(mesh) {
  mesh.userData.pintable = true;
  mesh.castShadow = true;
  return mesh;
}

export function roundedBox(w, h, d, r, material) {
  const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2, h / 2, d / 2) * 0.999), material);
  m.castShadow = true;
  return m;
}

/**
 * Extruye un perfil 2D a lo ancho del coche (eje X), centrado.
 * Los puntos del perfil son [z, y]: z hacia el morro, y hacia arriba.
 */
export function extrudeAcross(profile, width, material, { bevel = 0.004 } = {}) {
  const shape = new THREE.Shape(profile.map(([z, y]) => new THREE.Vector2(z, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8,
  });
  // Perfil en XY y extrusión en Z  →  perfil en ZY y extrusión en X.
  geo.rotateY(-Math.PI / 2);
  geo.translate(width / 2, 0, 0);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}

/**
 * Extruye un perfil 2D a lo largo del coche (eje Z), centrado.
 * Los puntos del perfil son [x, y].
 */
export function extrudeAlong(profile, length, material, { bevel = 0.004 } = {}) {
  const shape = new THREE.Shape(profile.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: length, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 8,
  });
  geo.translate(0, 0, -length / 2);
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true;
  return m;
}

/** Perfil aerodinámico (NACA simétrico de 4 dígitos), cuerda hacia atrás (−Z). */
export function airfoil(chord, thickness = 0.12, n = 16) {
  const top = [], bottom = [];
  for (let i = 0; i <= n; i++) {
    const x = (1 - Math.cos((i / n) * Math.PI)) / 2;
    const yt = 5 * thickness * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4);
    top.push([-x * chord, yt * chord]);
    bottom.push([-x * chord, -yt * chord]);
  }
  return [...top, ...bottom.reverse().slice(1, -1)];
}

/** Lama oscura con varias ranuras (para tomas de aire y branquias). */
export function slats(w, h, count, material) {
  const g = new THREE.Group();
  const step = h / count;
  for (let i = 0; i < count; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, step * 0.35, 0.03), material);
    s.position.y = -h / 2 + step * (i + 0.5);
    s.rotation.x = -0.4;
    g.add(s);
  }
  return g;
}
