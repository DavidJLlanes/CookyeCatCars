import * as THREE from 'three';

// Piezas low-poly para los escenarios: mismas caras planas que los coches.
// Todas reciben un generador de números al azar con semilla (rng), así un
// escenario sale siempre igual. Medidas en metros; el coche está en el
// centro y mide unos 4 m.

/** Números al azar repetibles (mulberry32). */
export function rng(seed = 1) {
  let a = seed >>> 0;
  const r = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a0, a1) => a0 + r() * (a1 - a0);
  r.pick = (list) => list[Math.floor(r() * list.length)];
  return r;
}

const mats = new Map();
/** Material plano (se reutiliza por color). */
export function mat(color, extra = {}) {
  const key = `${color}|${JSON.stringify(extra)}`;
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra }));
  return mats.get(key);
}
export const glow = (color, intensidad = 1.2) => mat(color, { emissive: color, emissiveIntensity: intensidad, roughness: 0.5 });

export function mesh(geo, material, [x, y, z] = [0, 0, 0], rot) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  return m;
}
export const box = (w, h, d, m, pos, rot) => mesh(new THREE.BoxGeometry(w, h, d), m, pos, rot);
export const cyl = (r0, r1, h, seg, m, pos, rot) => mesh(new THREE.CylinderGeometry(r0, r1, h, seg), m, pos, rot);
export const cone = (r, h, seg, m, pos, rot) => mesh(new THREE.ConeGeometry(r, h, seg), m, pos, rot);
export const ball = (r, m, pos, detail = 0) => mesh(new THREE.IcosahedronGeometry(r, detail), m, pos);

/** Grupo en (x, z) girado en y. */
export function at(obj, x, z, giro = 0, escala = 1) {
  obj.position.x += x;
  obj.position.z += z;
  obj.rotation.y += giro;
  obj.scale.multiplyScalar(escala);
  return obj;
}

/** Coloca el objeto en (x, y, z). */
export function pos(obj, x, y, z) {
  obj.position.set(x, y, z);
  return obj;
}

export function group(...children) {
  const g = new THREE.Group();
  g.add(...children);
  return g;
}

/**
 * Suelo facetado: llano cerca del coche y con lomas hacia fuera.
 * colores: uno o varios (se reparten por caras para el aspecto low-poly).
 */
export function ground(r, { radio = 48, colores = ['#7fae5a'], lomas = 1.2, llano = 10 } = {}) {
  // Plano polar hecho a mano: anillos cada vez más separados, con lomas fuera.
  const anillos = 14, seg = 40;
  const pos = [];
  const radios = Array.from({ length: anillos + 1 }, (_, i) => (radio * (i / anillos) ** 1.4));
  const alt = radios.map((rr) => radios.map(() => 0));
  const h = (i, j) => {
    const rr = radios[i];
    if (rr <= llano) return 0;
    const k = (rr - llano) / (radio - llano);
    return (alt[i][j] ||= (r() * 0.8 + 0.2) * lomas * k * (1 + k * 2));
  };
  const P = (i, j) => {
    const a = (j / seg) * Math.PI * 2, rr = radios[i];
    return [Math.cos(a) * rr, i === 0 ? 0 : h(i, j % seg), Math.sin(a) * rr];
  };
  for (let i = 0; i < anillos; i++) {
    for (let j = 0; j < seg; j++) {
      const a = P(i, j), b = P(i, j + 1), c = P(i + 1, j + 1), d = P(i + 1, j);
      pos.push(...a, ...b, ...c, ...a, ...c, ...d); // caras hacia arriba
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // Un color por triángulo, mezclando los de la lista.
  const col = [];
  const tmp = new THREE.Color();
  for (let t = 0; t < pos.length / 9; t++) {
    tmp.set(colores[Math.floor(r() * colores.length)]);
    for (let k = 0; k < 3; k++) col.push(tmp.r, tmp.g, tmp.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, flatShading: true }));
  m.receiveShadow = true;
  m.userData.suelo = true;
  return m;
}

/** Coloca n objetos al azar en un anillo alrededor del coche. */
export function scatter(r, n, rmin, rmax, make) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = r.range(rmin, rmax);
    g.add(at(make(r, i), Math.cos(a) * d, Math.sin(a) * d, r() * Math.PI * 2, r.range(0.8, 1.25)));
  }
  return g;
}

/** Objetos repartidos regularmente en círculo (mirando al centro). */
export function ring(n, d, make, desfase = 0) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = desfase + (i / n) * Math.PI * 2;
    g.add(at(make(i), Math.cos(a) * d, Math.sin(a) * d, -a - Math.PI / 2));
  }
  return g;
}

// ---- Elementos ----

export const tree = (r, hojas = ['#3f8f3a', '#4fa046', '#357a32']) => group(
  cyl(0.12, 0.18, 1.2, 5, mat('#7a5230'), [0, 0.6, 0]),
  ball(r.range(0.8, 1.2), mat(r.pick(hojas)), [0, 1.8, 0]),
  ball(r.range(0.5, 0.8), mat(r.pick(hojas)), [r.range(-0.4, 0.4), 2.5, r.range(-0.4, 0.4)]),
);

export const pine = (r, nieve = false) => {
  const verde = r.pick(['#2f6b3a', '#2a5e34', '#357a42']);
  const g = group(cyl(0.12, 0.16, 0.8, 5, mat('#6b4628'), [0, 0.4, 0]));
  [[1.3, 1.4, 1.2], [1.0, 1.2, 2.0], [0.7, 1.0, 2.7]].forEach(([rad, h, y], k) => {
    g.add(cone(rad, h, 6, mat(verde), [0, y, 0]));
    if (nieve) g.add(cone(rad * (0.55 - k * 0.05), h * 0.45, 6, mat('#f4f7fb'), [0, y + h * 0.3, 0]));
  });
  return g;
};

export const rock = (r, color = '#8d8f94') => {
  const m = ball(r.range(0.3, 0.9), mat(color), [0, 0.2, 0]);
  m.scale.set(r.range(0.8, 1.4), r.range(0.5, 0.9), r.range(0.8, 1.3));
  return group(m);
};

export const mountain = (r, colores = ['#7d8a99', '#6c7787'], nieve = '#f4f7fb') => {
  const h = r.range(9, 16), rad = r.range(7, 11);
  const g = group(cone(rad, h, 7, mat(r.pick(colores)), [0, h / 2 - 0.5, 0]));
  if (nieve) g.add(cone(rad * 0.34, h * 0.34, 7, mat(nieve), [0, h * 0.84 - 0.5, 0]));
  return g;
};

/** Edificio con ventanas (luz: ventanas encendidas). */
export function building(r, { ancho = r.range(3, 5), alto = r.range(5, 14), color = '#c9cdd4', luz = false } = {}) {
  const fondo = r.range(3, 5);
  const g = group(box(ancho, alto, fondo, mat(color), [0, alto / 2, 0]));
  const ventana = luz ? glow(r.pick(['#ffd27a', '#9fe3ff', '#ffb0e0']), 1.1) : mat('#2c3a4a', { roughness: 0.3, metalness: 0.3 });
  const pisos = Math.floor((alto - 1) / 1.4), cols = Math.max(1, Math.floor((ancho - 0.6) / 1.1));
  for (let p = 0; p < pisos; p++) {
    for (let c = 0; c < cols; c++) {
      if (luz && r() < 0.35) continue;
      const x = cols === 1 ? 0 : -ancho / 2 + 0.6 + (c * (ancho - 1.2)) / (cols - 1);
      g.add(box(0.6, 0.7, 0.05, ventana, [x, 1.2 + p * 1.4, fondo / 2 + 0.02]));
    }
  }
  g.add(box(ancho + 0.2, 0.25, fondo + 0.2, mat('#5b6069'), [0, alto + 0.12, 0]));
  return g;
}

export const lamp = (luz = '#ffe7a8') => group(
  cyl(0.06, 0.08, 4, 6, mat('#3a3d44'), [0, 2, 0]),
  box(0.9, 0.08, 0.12, mat('#3a3d44'), [0.4, 3.95, 0]),
  box(0.35, 0.12, 0.25, glow(luz, 1.5), [0.75, 3.88, 0]),
);

export const cactus = (r) => {
  const v = mat(r.pick(['#4f8f3f', '#5d9e48']));
  const h = r.range(1.6, 2.6);
  const g = group(cyl(0.22, 0.25, h, 6, v, [0, h / 2, 0]));
  for (const s of [1, -1]) if (r() < 0.8) {
    const y = r.range(0.7, h - 0.5);
    g.add(cyl(0.12, 0.12, 0.5, 6, v, [s * 0.4, y, 0], [0, 0, Math.PI / 2]));
    g.add(cyl(0.12, 0.14, 0.7, 6, v, [s * 0.62, y + 0.3, 0]));
  }
  return g;
};

export const palm = (r) => {
  const g = new THREE.Group();
  const h = r.range(3.5, 5), lean = r.range(0.1, 0.3);
  for (let k = 0; k < 5; k++) g.add(cyl(0.14 - k * 0.012, 0.16 - k * 0.012, h / 5 + 0.05, 6, mat('#9a7448'), [lean * k * 0.6, h / 10 + (k * h) / 5, 0], [0, 0, -lean * 0.4]));
  const top = [lean * 3, h, 0];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2;
    const leaf = box(0.35, 0.05, 1.8, mat(r.pick(['#3f9a42', '#4caf50'])), [top[0] + Math.cos(a) * 0.8, top[1] - 0.25, Math.sin(a) * 0.8], [0.35, -a + Math.PI / 2, 0]);
    g.add(leaf);
  }
  g.add(ball(0.18, mat('#6b4a2b'), [top[0], top[1] - 0.15, 0.15]));
  return g;
};

export const fence = (largo = 3, color = '#e8dcc2') => {
  const m = mat(color);
  const g = group(box(largo, 0.1, 0.08, m, [0, 0.55, 0]), box(largo, 0.1, 0.08, m, [0, 0.25, 0]));
  for (let x = -largo / 2; x <= largo / 2 + 0.01; x += largo / 3) g.add(box(0.12, 0.8, 0.12, m, [x, 0.4, 0]));
  return g;
};

export const tires = (n = 3) => {
  const g = new THREE.Group();
  for (let k = 0; k < n; k++) g.add(mesh(new THREE.TorusGeometry(0.32, 0.14, 6, 10), mat('#1b1c20'), [0, 0.14 + k * 0.28, 0], [Math.PI / 2, 0, 0]));
  return g;
};

export const flag = (colores = ['#d21f26', '#f4f4f0']) => {
  const tela = group(box(1.2, 0.7, 0.03, mat(colores[0]), [0.62, 0, 0]), box(1.2, 0.2, 0.035, mat(colores[1]), [0.62, 0, 0]));
  tela.position.y = 3.55;
  const fase = Math.random() * 6;
  return group(
    cyl(0.04, 0.04, 4, 5, mat('#cfd3da', { metalness: 0.6, roughness: 0.3 }), [0, 2, 0]),
    anima(tela, (o, t) => { o.rotation.y = Math.sin(t * 2.2 + fase) * 0.35; }), // ondea
  );
};

// ---- Vida: piezas que se mueven ----
// anima(obj, fn) marca un objeto como animado: fn(obj, t, dt) se llama en
// cada fotograma (t y dt en segundos). Los objetos animados no se unen con
// el resto, así que conviene que sean pocos.

export function anima(obj, fn) {
  obj.userData.anima = fn;
  return obj;
}

/** Nube low-poly. */
export const cloud = (r, color = '#ffffff') => {
  const m = mat(color, { roughness: 1 });
  const g = new THREE.Group();
  const n = 3 + Math.floor(r() * 3);
  for (let k = 0; k < n; k++) g.add(ball(r.range(1, 1.9), m, [k * 1.5 - n * 0.75, r.range(-0.2, 0.5), r.range(-0.5, 0.5)]));
  g.scale.y = 0.6;
  return g;
};

/** Nubes que dan la vuelta despacio alrededor del coche. */
export function clouds(r, { n = 8, altura = [14, 22], radio = [22, 42], color = '#ffffff', velocidad = 0.012 } = {}) {
  const g = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = r.range(...radio);
    g.add(at(cloud(r, color), Math.cos(a) * d, Math.sin(a) * d, r() * Math.PI, r.range(0.8, 1.4)));
    g.children[i].position.y = r.range(...altura);
  }
  return anima(g, (o, t, dt) => { o.rotation.y += dt * velocidad; });
}

/** Copos de nieve cayendo (una sola malla de puntos). */
export function snow(r, { n = 700, radio = 26, alto = 16 } = {}) {
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * radio;
    pos.set([Math.cos(a) * d, r() * alto, Math.sin(a) * d], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: '#ffffff', size: 0.09, transparent: true, opacity: 0.9 }));
  return anima(pts, (o, t, dt) => {
    const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let y = p.getY(i) - dt * 1.1;
      if (y < 0) y += alto;
      p.setY(i, y);
      p.setX(i, p.getX(i) + Math.sin(t + i) * dt * 0.15);
    }
    p.needsUpdate = true;
  });
}

/** Molino de viento con aspas que giran. */
export const windmill = (color = '#f4f4f0') => {
  const aspas = new THREE.Group();
  for (let k = 0; k < 4; k++) aspas.add(box(0.35, 3.2, 0.05, mat('#d9cbb8'), [0, 1.6, 0], [0, 0, 0]));
  aspas.children.forEach((b, k) => { b.position.set(Math.sin((k * Math.PI) / 2) * 1.6, Math.cos((k * Math.PI) / 2) * 1.6, 0); b.rotation.z = (-k * Math.PI) / 2; });
  aspas.position.set(0, 6.2, 0.95);
  return group(
    cyl(0.7, 1.3, 6.4, 6, mat(color), [0, 3.2, 0]),
    cone(1.1, 1.4, 6, mat('#b8342c'), [0, 7.1, 0]),
    anima(aspas, (o, t, dt) => { o.rotation.z += dt * 0.8; }),
  );
};

/** Cielo: degradado vertical (arriba → horizonte) como fondo. */
export function sky([arriba, horizonte], estrellas = false) {
  const c = document.createElement('canvas');
  c.width = 16; c.height = 512;
  const g = c.getContext('2d');
  const grd = g.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, arriba);
  grd.addColorStop(0.62, horizonte);
  grd.addColorStop(1, horizonte);
  g.fillStyle = grd;
  g.fillRect(0, 0, 16, 512);
  if (estrellas) {
    c.width = 512; c.height = 512;
    const g2 = c.getContext('2d');
    const grd2 = g2.createLinearGradient(0, 0, 0, 512);
    grd2.addColorStop(0, arriba); grd2.addColorStop(0.62, horizonte); grd2.addColorStop(1, horizonte);
    g2.fillStyle = grd2; g2.fillRect(0, 0, 512, 512);
    const r = rng(7);
    g2.fillStyle = '#ffffff';
    for (let i = 0; i < 220; i++) { const s = r() < 0.1 ? 2 : 1; g2.fillRect(r() * 512, r() * 300, s, s); }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
