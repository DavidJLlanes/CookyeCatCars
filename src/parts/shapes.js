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

/**
 * Barre un perfil a lo largo de un camino horizontal (en planta). Sirve para
 * piezas que siguen el contorno del coche, como faldones o paragolpes.
 * path: puntos [x, z]; profile: puntos [fuera, arriba] (cerrado), donde
 * «fuera» es la distancia hacia el exterior del coche respecto al camino.
 * center: [x, z] de un punto interior, para saber qué lado es «fuera».
 */
export function sweepPlan(path, profile, material, center = [0, 0]) {
  const pos = [];
  const n = path.length, m = profile.length;
  for (let i = 0; i < n; i++) {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(n - 1, i + 1)];
    let nx = b[1] - a[1], nz = -(b[0] - a[0]);
    const len = Math.hypot(nx, nz) || 1;
    nx /= len; nz /= len;
    if (nx * (path[i][0] - center[0]) + nz * (path[i][1] - center[1]) < 0) { nx = -nx; nz = -nz; }
    for (const [o, h] of profile) pos.push(path[i][0] + nx * o, h, path[i][1] + nz * o);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    for (let j = 0; j < m; j++) {
      const a = i * m + j, b = i * m + ((j + 1) % m), c = a + m, d = b + m;
      idx.push(a, b, c, b, d, c);
    }
  }
  // Tapas en los dos extremos (abanico desde el primer punto del perfil).
  for (let j = 1; j < m - 1; j++) {
    idx.push(0, j + 1, j);
    const e = (n - 1) * m;
    idx.push(e, e + j, e + j + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  return mesh;
}

/**
 * Contorno en planta del morro (lado = 1) o de la zaga (lado = -1), pegado a
 * la chapa a la altura «altura» (por defecto, justo sobre los bajos). Llega
 * hacia el centro una distancia «hasta» (0..1 del largo), sin pasar nunca del
 * paso de rueda. Coordenadas relativas al centro del extremo
 * (x = 0, z = zAt(0) o zAt(1)).
 */
export function noseOutline(frame, { lado = 1, hasta = 0.14, pasos = 24, altura } = {}) {
  const t0 = lado > 0 ? 0 : 1;
  const z0 = frame.zAt(t0);
  const eje = frame.ejes[lado > 0 ? 0 : 1];
  const libre = Math.abs(eje - t0) - (frame.radioRueda * 1.25) / frame.largo;
  const tope = Math.max(0.02, Math.min(hasta, libre));
  const ancho = (t) => frame.contorno(t, altura ?? frame.bajos(t) + 0.05);
  const side = [];
  for (let i = pasos; i >= 1; i--) {
    const t = lado > 0 ? (tope * i) / pasos : 1 - (tope * i) / pasos;
    side.push([ancho(t), frame.zAt(t) - z0]);
  }
  const w0 = ancho(lado > 0 ? 0.002 : 0.998);
  const front = [];
  for (let i = 0; i <= 8; i++) front.push([w0 - (2 * w0 * i) / 8, 0]);
  const left = side.map(([x, z]) => [-x, z]).reverse();
  // De derecha a izquierda pasando por el frente.
  return [...side, ...front.slice(1, -1), ...left];
}

/** Perfil en anillo (rectángulo redondeado con hueco) para salidas rectangulares. */
export function ringShape(w, h, r, t) {
  const rr = (s, W, H, R) => {
    s.moveTo(-W / 2 + R, -H / 2);
    s.lineTo(W / 2 - R, -H / 2);
    s.quadraticCurveTo(W / 2, -H / 2, W / 2, -H / 2 + R);
    s.lineTo(W / 2, H / 2 - R);
    s.quadraticCurveTo(W / 2, H / 2, W / 2 - R, H / 2);
    s.lineTo(-W / 2 + R, H / 2);
    s.quadraticCurveTo(-W / 2, H / 2, -W / 2, H / 2 - R);
    s.lineTo(-W / 2, -H / 2 + R);
    s.quadraticCurveTo(-W / 2, -H / 2, -W / 2 + R, -H / 2);
    return s;
  };
  const shape = rr(new THREE.Shape(), w, h, r);
  shape.holes.push(rr(new THREE.Path(), w - 2 * t, h - 2 * t, Math.max(0.002, r - t)));
  return shape;
}

/**
 * Dónde va un alerón trasero: en la tapa del maletero (t = 0.94) o, en las
 * bases con portón (el techo llega casi a la zaga), al final del techo y con
 * patas cortas. h es la altura del ala sobre el anclaje para un alerón de
 * patas altas (alto) y se acorta sola en portones.
 */
export function wingMount(frame, alto) {
  const porton = frame.techoHasta > 0.85;
  const t = porton ? frame.techoHasta - 0.02 : 0.94;
  return { t, h: porton ? Math.min(alto, 0.11) : alto, porton };
}

/**
 * Carcasa que envuelve el morro (lado = 1) o la zaga (lado = −1) pegada a la
 * chapa, entre las alturas y0 e y1 (absolutas), hasta «hasta» (0..1 del largo)
 * sin pasar del paso de rueda. perfil(v) da cuánto sale hacia fuera (m) a la
 * altura relativa v (0 abajo, 1 arriba); arriba y abajo la carcasa se mete
 * 3 cm en la chapa para que no se vea el canto. ancho(v) opcional: factor que
 * recorta los laterales en cada altura (1 = hasta «hasta»).
 * Coordenadas relativas al punto (0, yRef, zAt(extremo)).
 */
export function wrapShell(frame, { lado = 1, hasta = 0.14, y0, y1, yRef, perfil, filas = 12, pasos = 22, material }) {
  const t0 = lado > 0 ? 0 : 1;
  const z0 = frame.zAt(t0);
  const eje = frame.ejes[lado > 0 ? 0 : 1];
  const libre = Math.abs(eje - t0) - (frame.radioRueda * 1.2) / frame.largo;
  const tope = Math.max(0.02, Math.min(hasta, libre));
  const tEnd = lado > 0 ? 0.002 : 0.998;
  // Camino en planta a la altura y: [x, z] de derecha a izquierda por el frente.
  const pathAt = (y) => {
    const side = [];
    for (let i = pasos; i >= 1; i--) {
      const t = lado > 0 ? (tope * i) / pasos : 1 - (tope * i) / pasos;
      side.push(frame.superficie(t, y));
    }
    const [w0, zf] = frame.superficie(tEnd, y);
    const front = [];
    for (let i = 1; i < 10; i++) front.push([w0 - (2 * w0 * i) / 10, zf]);
    return [...side, ...front, ...side.map(([x, z]) => [-x, z]).reverse()];
  };
  const normals = (path) => path.map((p, i) => {
    const a = path[Math.max(0, i - 1)], b = path[Math.min(path.length - 1, i + 1)];
    let nx = b[1] - a[1], nz = -(b[0] - a[0]);
    const len = Math.hypot(nx, nz) || 1;
    nx /= len; nz /= len;
    // «Fuera» se aleja del centro del morro.
    if (nx * p[0] + nz * (p[1] - (z0 - lado * 0.5)) < 0) { nx = -nx; nz = -nz; }
    return [nx, nz];
  });
  // Perfil: dentro abajo, filas de abajo a arriba, dentro arriba.
  const rows = [];
  rows.push({ y: y0, o: -0.03 });
  for (let j = 0; j <= filas; j++) {
    const v = j / filas;
    rows.push({ y: y0 + (y1 - y0) * v, o: perfil(v) });
  }
  rows.push({ y: y1, o: -0.03 });
  const paths = rows.map((r) => pathAt(r.y));
  const nrms = paths.map(normals);
  const n = paths[0].length, m = rows.length;
  const pos = [];
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < m; k++) {
      const [x, z] = paths[k][i];
      const [nx, nz] = nrms[k][i];
      pos.push(x + nx * rows[k].o, rows[k].y - yRef, z - z0 + nz * rows[k].o);
    }
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < m; k++) {
      const a = i * m + k, b = i * m + ((k + 1) % m), c = a + m, d = b + m;
      idx.push(a, c, b, b, c, d);
    }
  }
  for (let k = 1; k < m - 1; k++) {
    idx.push(0, k, k + 1);
    const e = (n - 1) * m;
    idx.push(e, e + k + 1, e + k);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  // Comprueba que las caras miran hacia fuera en el centro del frente.
  const mid = Math.floor(n / 2) * m + Math.floor(m / 2);
  if (geo.attributes.normal.getZ(mid) * lado < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    geo.setIndex(idx);
    geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}
