import { THREE, box, cyl, tube, pair, capPoint, color, luz, metal, mesh, group, rect, v } from './kit.js';

// Variantes extra de fantasía: adornos de techo, morro y cola, alas y bujes.
// Las formas planas (alas, aletas) se extruyen para que tengan canto.

const V3 = THREE.Vector3;
const blanco = color(0xf6f3ea), negro = color(0x121316), rosa = color(0xff9db8);
const oro = metal(0xf2c230), plata = metal(0xd8dde3);
const verde = color(0x5ee05a), naranja = color(0xff7a1a), marron = color(0x7a4a26);
const fuego = luz(0xff6a00, 1.4), fuegoInt = luz(0xffe14a, 1.6);

/** Centro del techo y su tamaño. */
function roof(s) {
  const a = s.cab[1][2], b = s.cab[2][2];
  return { y: Math.max(a.y, b.y), z0: a.z, z1: b.z, z: (a.z + b.z) / 2, w: Math.min(a.x, b.x) };
}

/** Forma 2D [x, y] extruida `grosor` metros (en z), centrada en su grosor. */
function lamina(pts, mat, grosor = 0.03) {
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: grosor, bevelEnabled: false });
  geo.translate(0, 0, -grosor / 2);
  return new THREE.Mesh(geo, mat);
}

// ---- Techo ----

const adornoTecho = {
  aletaTiburon: v('Aleta de tiburón gigante', (s) => {
    const r = roof(s);
    const a = lamina([[0, 0], [0.55, 0], [0.05, 0.6], [-0.1, 0.55]], color(0x6f8796), 0.06);
    a.rotation.y = Math.PI / 2;
    a.position.set(0, r.y, r.z + 0.25);
    return group(a);
  }),
  unicornio: v('Cuerno de unicornio', (s) => {
    const r = roof(s);
    const g = group(mesh(new THREE.ConeGeometry(0.08, 0.5, 8), oro, [0, r.y + 0.22, r.z0 - 0.2], [0.5, 0, 0]));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.TorusGeometry(0.07 - i * 0.014, 0.012, 4, 10), color(0xffffff), [0, r.y + 0.08 + i * 0.09, r.z0 - 0.13 + i * 0.045], [Math.PI / 2 + 0.5, 0, 0]));
    return g;
  }),
  antenitas: v('Antenitas de insecto', (s) => {
    const r = roof(s);
    return pair((sx) => {
      const b = [sx * r.w * 0.3, r.y, r.z0 - 0.3], t = [sx * r.w * 0.55, r.y + 0.55, r.z0 - 0.05];
      return group(tube(b, t, 0.012, negro, 4), mesh(new THREE.IcosahedronGeometry(0.06, 1), rosa, t));
    });
  }),
  sombrero: v('Sombrero de copa', (s) => {
    const r = roof(s);
    return group(cyl(0.38, 0.38, 0.03, 16, negro, [0, r.y + 0.02, r.z]), cyl(0.23, 0.24, 0.45, 16, negro, [0, r.y + 0.25, r.z]), cyl(0.245, 0.245, 0.07, 16, color(0xb3261e), [0, r.y + 0.08, r.z]));
  }),
  gorroNavidad: v('Gorro de Navidad', (s) => {
    const r = roof(s);
    return group(
      mesh(new THREE.TorusGeometry(0.3, 0.07, 6, 14), blanco, [0, r.y + 0.05, r.z], [Math.PI / 2, 0, 0]),
      mesh(new THREE.ConeGeometry(0.3, 0.7, 12), color(0xc8102e), [0, r.y + 0.36, r.z - 0.1], [-0.45, 0, 0]),
      mesh(new THREE.IcosahedronGeometry(0.08, 1), blanco, [0, r.y + 0.66, r.z - 0.26]),
    );
  }),
  lazo: v('Lazo de regalo', (s) => {
    const r = roof(s);
    const rojo = color(0xd0142c);
    return group(
      pair((sx) => mesh(new THREE.TorusGeometry(0.16, 0.05, 6, 12), rojo, [sx * 0.15, r.y + 0.17, r.z], [0, 0, sx * 0.5], [1, 0.7, 1])),
      mesh(new THREE.IcosahedronGeometry(0.07, 1), rojo, [0, r.y + 0.1, r.z]),
      box(0.12, 0.02, Math.abs(r.z0 - r.z1) * 0.9, rojo, [0, r.y + 0.01, r.z]),
    );
  }),
  pato: v('Pato de goma', (s) => {
    const r = roof(s);
    const am = color(0xffd21a);
    return group(
      mesh(new THREE.IcosahedronGeometry(0.22, 1), am, [0, r.y + 0.18, r.z], null, [0.9, 0.75, 1.15]),
      mesh(new THREE.IcosahedronGeometry(0.14, 1), am, [0, r.y + 0.42, r.z + 0.14]),
      mesh(new THREE.ConeGeometry(0.06, 0.12, 6), naranja, [0, r.y + 0.4, r.z + 0.3], [Math.PI / 2, 0, 0], [1, 1, 0.5]),
      pair((sx) => mesh(new THREE.IcosahedronGeometry(0.025, 0), negro, [sx * 0.07, r.y + 0.47, r.z + 0.24])),
    );
  }),
  calabaza: v('Calabaza', (s) => {
    const r = roof(s);
    const g = group();
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.add(mesh(new THREE.IcosahedronGeometry(0.18, 1), naranja, [Math.cos(a) * 0.12, r.y + 0.18, r.z + Math.sin(a) * 0.12], null, [0.7, 1, 0.7]));
    }
    g.add(cyl(0.03, 0.04, 0.12, 6, color(0x3c7a2a), [0, r.y + 0.38, r.z]));
    return g;
  }),
  conejo: v('Orejas de conejo', (s) => {
    const r = roof(s);
    return pair((sx) => group(
      mesh(new THREE.IcosahedronGeometry(0.1, 1), blanco, [sx * 0.14, r.y + 0.3, r.z0 - 0.3], [0, 0, sx * -0.15], [0.6, 3, 0.35]),
      mesh(new THREE.IcosahedronGeometry(0.06, 1), rosa, [sx * 0.14, r.y + 0.3, r.z0 - 0.27], [0, 0, sx * -0.15], [0.6, 3.6, 0.3]),
    ));
  }),
  tarta: v('Tarta de cumpleaños', (s) => {
    const r = roof(s);
    const g = group(cyl(0.3, 0.3, 0.18, 14, color(0xf7d8e0), [0, r.y + 0.09, r.z]), cyl(0.31, 0.31, 0.04, 14, blanco, [0, r.y + 0.19, r.z]));
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const x = Math.cos(a) * 0.16, z = r.z + Math.sin(a) * 0.16;
      g.add(cyl(0.015, 0.015, 0.12, 6, color(0x4aa3ff), [x, r.y + 0.27, z]));
      g.add(mesh(new THREE.ConeGeometry(0.02, 0.05, 5), fuegoInt, [x, r.y + 0.36, z]));
    }
    return g;
  }),
};

// ---- Morro ----

const faroArriba = (car, flip) => rect(car, 'faro', 'delante', flip, 0.03);

const adornoFrontal = {
  bigote: v('Bigote', (s, m, car) => {
    const [x, y, z] = capPoint(car, 'delante', 0.5, 0.55);
    return pair((sx) => group(
      mesh(new THREE.IcosahedronGeometry(0.1, 1), negro, [x + sx * 0.12, y, z + 0.06], [0, 0, sx * 0.25], [1.6, 0.55, 0.5]),
      mesh(new THREE.IcosahedronGeometry(0.06, 1), negro, [x + sx * 0.28, y + 0.04, z + 0.05], [0, 0, sx * -0.4], [1.3, 0.5, 0.5]),
    ));
  }),
  pestanas: v('Pestañas', (s, m, car) => {
    const g = group();
    for (const flip of [false, true]) {
      const r = faroArriba(car, flip);
      for (let i = 0; i < 5; i++) {
        const [x, y, z] = r.P(0.1 + i * 0.2, 1);
        g.add(mesh(new THREE.ConeGeometry(0.015, 0.12, 4), negro, [x, y + 0.05, z + 0.02], [0.5, 0, (i - 2) * 0.25 * (flip ? -1 : 1)]));
      }
    }
    return g;
  }),
  cejas: v('Cejas enfadadas', (s, m, car) => {
    const g = group();
    for (const flip of [false, true]) {
      const r = faroArriba(car, flip);
      const [x, y, z] = r.P(0.5, 1);
      g.add(box(r.w * 1.1, 0.05, 0.06, negro, [x, y + 0.05, z + 0.02], [0, 0, (flip ? 1 : -1) * 0.3]));
    }
    return g;
  }),
  lengua: v('Lengua fuera', (s) => {
    const p = s.parDelantero;
    return group(mesh(new THREE.IcosahedronGeometry(0.15, 1), rosa, [p.w * 0.2, p.y0 - 0.02, p.z + 0.12], [0.4, 0, 0], [1, 0.25, 1.4]));
  }),
  cerdo: v('Nariz de cerdo', (s, m, car) => {
    const [x, y, z] = capPoint(car, 'delante', 0.5, 0.5);
    return group(cyl(0.16, 0.18, 0.14, 12, rosa, [x, y, z + 0.07], 'z'), pair((sx) => cyl(0.035, 0.035, 0.02, 8, color(0x8a3050), [x + sx * 0.06, y, z + 0.145], 'z')));
  }),
  pico: v('Pico de pato', (s, m, car) => {
    const [x, y, z] = capPoint(car, 'delante', 0.5, 0.45);
    return group(mesh(new THREE.IcosahedronGeometry(0.2, 1), naranja, [x, y, z + 0.15], null, [1.4, 0.3, 1]), mesh(new THREE.IcosahedronGeometry(0.18, 1), naranja, [x, y - 0.06, z + 0.12], null, [1.3, 0.25, 0.9]));
  }),
  ariete: v('Ariete', (s, m) => {
    const p = s.parDelantero;
    return group(
      cyl(0.12, 0.12, 0.6, 10, marron, [0, p.y0 + 0.08, p.z + 0.3], 'z'),
      cyl(0.16, 0.13, 0.12, 10, m.metal, [0, p.y0 + 0.08, p.z + 0.62], 'z'),
      pair((sx) => tube([sx * p.w * 0.5, p.y0 + 0.08, p.z], [sx * 0.1, p.y0 + 0.08, p.z + 0.2], 0.03, m.metal)),
    );
  }, { zonas: ['frenteBajo'] }),
  espolon: v('Espolón', (s, m) => {
    const p = s.parDelantero;
    return group(mesh(new THREE.ConeGeometry(0.12, 0.55, 6), m.cromo, [0, p.y0 + 0.08, p.z + 0.27], [Math.PI / 2, 0, 0]), cyl(0.15, 0.15, 0.05, 6, m.metal, [0, p.y0 + 0.08, p.z + 0.02], 'z'));
  }, { zonas: ['frenteBajo'] }),
  sonrisa: v('Sonrisa', (s, m, car) => {
    const [x, y, z] = capPoint(car, 'delante', 0.5, 0.3);
    const arco = mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 16, Math.PI), negro, [x, y + 0.25, z + 0.04], [0, 0, Math.PI]);
    return group(arco, pair((sx) => mesh(new THREE.IcosahedronGeometry(0.05, 1), negro, [x + sx * 0.32, y + 0.25, z + 0.04])));
  }),
  unicornio: v('Cuerno en el capó', (s) => {
    const a = s.lerp(s.body, 0, 1, 4, 0.25);
    return group(mesh(new THREE.ConeGeometry(0.07, 0.5, 8), oro, [0, a.y + 0.2, a.z + 0.1], [0.6, 0, 0]));
  }),
  ojosCapo: v('Ojos en el capó', (s) => {
    const a = s.lerp(s.body, 0, 1, 4, 0.45);
    return pair((sx) => group(
      mesh(new THREE.IcosahedronGeometry(0.14, 1), blanco, [sx * 0.2, a.y + 0.08, a.z], null, [1, 1, 0.7]),
      mesh(new THREE.IcosahedronGeometry(0.06, 1), negro, [sx * 0.18, a.y + 0.12, a.z + 0.07]),
    ));
  }),
  reno: v('Reno', (s, m, car) => {
    const [x, y, z] = capPoint(car, 'delante', 0.5, 0.55);
    const f = s.frente[3];
    const g = group(mesh(new THREE.IcosahedronGeometry(0.1, 1), luz(0xff1a1a, 0.9), [x, y, z + 0.08]));
    g.add(pair((sx) => {
      const b = [sx * f.x * 0.7, f.y, f.z - 0.1], t = [sx * f.x * 0.85, f.y + 0.45, f.z - 0.2];
      return group(tube(b, t, 0.025, marron, 5), tube([b[0] + (t[0] - b[0]) * 0.5, f.y + 0.22, f.z - 0.15], [sx * f.x * 1.05, f.y + 0.36, f.z - 0.12], 0.02, marron, 5));
    }));
    return g;
  }),
  mandibula: v('Mandíbula de monstruo', (s) => {
    const p = s.parDelantero;
    const g = group(box(p.w * 1.8, 0.06, 0.2, color(0x5a1a2a), [0, p.y0 - 0.02, p.z + 0.08]));
    for (let i = 0; i < 7; i++) g.add(mesh(new THREE.ConeGeometry(0.045, 0.14, 4), blanco, [-p.w * 0.75 + (p.w * 1.5 * i) / 6, p.y0 + 0.06, p.z + 0.14]));
    return g;
  }, { zonas: ['frenteBajo'] }),
  pajarita: v('Pajarita', (s, m, car) => {
    const [x, y, z] = capPoint(car, 'delante', 0.5, 0.15);
    const tela = color(0xd0142c);
    return group(pair((sx) => mesh(new THREE.ConeGeometry(0.1, 0.2, 4), tela, [x + sx * 0.1, y, z + 0.06], [0, 0, sx * Math.PI / 2], [1, 1, 0.4])), mesh(new THREE.IcosahedronGeometry(0.045, 0), tela, [x, y, z + 0.07]));
  }),
};

// ---- Cola ----

/** Curva de tubos desde la cola, grosor decreciente. */
function curva(pts, r0, mat) {
  const g = group();
  for (let i = 1; i < pts.length; i++) g.add(tube(pts[i - 1].toArray(), pts[i].toArray(), Math.max(0.01, r0 * (1 - i / (pts.length + 1))), mat, 6));
  return g;
}
const colaPts = (s, f) => {
  const c = s.cola[4];
  const pts = [];
  for (let i = 0; i <= 8; i++) pts.push(f(i / 8, c));
  return pts;
};

const adornoTrasero = {
  dinosaurio: v('Cola de dinosaurio', (s) => {
    const pts = colaPts(s, (t, c) => new V3(Math.sin(t * 2) * 0.1, c.y - 0.1 + Math.sin(t * Math.PI) * 0.2, c.z - 0.05 - t * 0.9));
    const g = curva(pts, 0.11, verde);
    for (let i = 1; i < 7; i++) g.add(mesh(new THREE.ConeGeometry(0.05, 0.12, 4), naranja, [pts[i].x, pts[i].y + 0.1 - i * 0.008, pts[i].z]));
    return g;
  }),
  pez: v('Cola de pez', (s) => {
    const c = s.cola[4];
    const aleta = lamina([[0, 0], [0.35, 0.35], [0.25, 0], [0.35, -0.35]], color(0x2aa7c8), 0.04);
    aleta.rotation.y = Math.PI / 2;
    aleta.position.set(0, c.y + 0.1, c.z - 0.25);
    return group(aleta, mesh(new THREE.ConeGeometry(0.1, 0.3, 8), color(0x2aa7c8), [0, c.y + 0.1, c.z - 0.12], [-Math.PI / 2, 0, 0]));
  }),
  pavoReal: v('Abanico de pavo real', (s) => {
    const c = s.cola[4];
    const g = group();
    for (let i = 0; i < 9; i++) {
      const a = -1.1 + (i * 2.2) / 8;
      const pl = group(box(0.05, 0.9, 0.02, color(0x1f7a6a), [0, 0.45, 0]), cyl(0.07, 0.07, 0.03, 10, color(0x1f4aa8), [0, 0.85, 0.01], 'z'), cyl(0.03, 0.03, 0.04, 8, oro, [0, 0.85, 0.02], 'z'));
      pl.position.set(0, c.y, c.z - 0.1);
      pl.rotation.set(-0.3, 0, a);
      g.add(pl);
    }
    return g;
  }),
  cohetesDobles: v('Dos cohetes', (s, m) => {
    const c = s.cola;
    const y = (c[1].y + c[3].y) / 2, z = c[0].z - 0.1;
    return pair((sx) => group(
      cyl(0.1, 0.1, 0.5, 10, m.metal, [sx * c[3].x * 0.5, y, z + 0.12], 'z'),
      mesh(new THREE.ConeGeometry(0.1, 0.45, 8), fuego, [sx * c[3].x * 0.5, y, z - 0.35], [-Math.PI / 2, 0, 0]),
      mesh(new THREE.ConeGeometry(0.05, 0.25, 8), fuegoInt, [sx * c[3].x * 0.5, y, z - 0.3], [-Math.PI / 2, 0, 0]),
    ));
  }, { zonas: ['porton'] }),
  paracaidas: v('Paracaídas de frenado', (s, m) => {
    const c = s.cola[4];
    const z = c.z - 1.3, y = c.y + 0.3;
    const g = group(mesh(new THREE.SphereGeometry(0.5, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), color(0xff4a2a), [0, y, z], [-Math.PI / 2, 0, 0], [1, 1, 0.6]));
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      g.add(tube([0, c.y, c.z - 0.05], [Math.cos(a) * 0.48, y + Math.sin(a) * 0.48, z + 0.02], 0.006, m.plastico, 3));
    }
    return g;
  }),
  latas: v('Latas de recién casados', (s, m) => {
    const p = s.parTrasero;
    const g = group();
    [[-0.3, 0.9], [0, 1.15], [0.3, 0.95], [0.12, 0.7]].forEach(([x, d], i) => {
      const fin = [x, p.y0 - 0.15, p.z - d];
      g.add(tube([x * 0.5, p.y0 + 0.05, p.z - 0.02], fin, 0.006, blanco, 3));
      g.add(cyl(0.06, 0.06, 0.15, 8, i % 2 ? m.cromo : plata, [fin[0], fin[1], fin[2] - 0.08], 'z'));
    });
    return g;
  }),
  arcoiris: v('Cintas arcoíris', (s) => {
    const c = s.cola[3];
    const cols = [0xff3a3a, 0xff9a1a, 0xffe14a, 0x4ad04a, 0x3a8aff, 0x9b5bff];
    const g = group();
    cols.forEach((k, i) => {
      const x = -c.x * 0.8 + (c.x * 1.6 * i) / 5;
      g.add(curva([0, 1, 2, 3, 4].map((j) => new V3(x, c.y - j * 0.04 + Math.sin(j + i) * 0.04, c.z - j * 0.18)), 0.03, color(k)));
    });
    return g;
  }),
  cometa: v('Cometa', (s, m) => {
    const c = s.cola[3];
    const t = [0.1, c.y + 1.4, c.z - 0.9];
    const k = lamina([[0, 0.3], [0.2, 0], [0, -0.35], [-0.2, 0]], color(0x3a8aff), 0.02);
    k.position.set(...t);
    k.rotation.x = -0.4;
    return group(tube([-c.x * 0.8, c.y, c.z + 0.05], [t[0], t[1] - 0.35, t[2]], 0.005, m.plastico, 3), k, curva([0, 1, 2, 3].map((j) => new V3(t[0] + Math.sin(j) * 0.05, t[1] - 0.35 - j * 0.12, t[2] + j * 0.03)), 0.012, color(0xff3a3a)));
  }),
  muelle: v('Muelle con bola', (s, m) => {
    const c = s.cola[4];
    const g = group();
    let prev = new V3(0, c.y, c.z - 0.02);
    for (let i = 1; i <= 24; i++) {
      const a = i * 0.8, p = new V3(Math.cos(a) * 0.06, c.y + i * 0.025, c.z - 0.06 - Math.sin(a) * 0.06);
      g.add(tube(prev.toArray(), p.toArray(), 0.012, m.cromo, 4));
      prev = p;
    }
    g.add(mesh(new THREE.IcosahedronGeometry(0.1, 1), color(0xff3fb4), [prev.x, prev.y + 0.08, prev.z]));
    return g;
  }),
  escoba: v('Escoba de bruja', (s) => {
    const c = s.cola[3];
    const y = c.y + 0.05, z = c.z - 0.05;
    return group(cyl(0.025, 0.025, 1.2, 6, marron, [0, y, z - 0.3], 'z'), mesh(new THREE.ConeGeometry(0.14, 0.4, 8), color(0xd9b45a), [0, y, z - 0.95], [Math.PI / 2, 0, 0]));
  }),
  pinchos: v('Pinchos', (s, m) => {
    const c = s.cola[3];
    const g = group();
    for (let i = 0; i < 5; i++) g.add(mesh(new THREE.ConeGeometry(0.05, 0.22, 6), m.cromo, [-c.x * 0.8 + (c.x * 1.6 * i) / 4, c.y - 0.06, c.z - 0.11], [-Math.PI / 2, 0, 0]));
    return g;
  }),
  humo: v('Nubes de humo', (s) => {
    const p = s.parTrasero;
    const gris = color(0xcfd3d8, { transparent: true, opacity: 0.8 });
    return group(...[[0.4, 0.1, 0.14], [0.7, 0.2, 0.2], [1.05, 0.33, 0.26]].map(([d, h, r]) => mesh(new THREE.IcosahedronGeometry(r, 1), gris, [p.w * 0.6, p.y0 + h, p.z - d])));
  }),
  sirena: v('Cola de sirena', (s) => {
    const pts = colaPts(s, (t, c) => new V3(0, c.y - 0.05 + t * 0.35, c.z - 0.05 - Math.sin(t * 1.4) * 0.5));
    const g = curva(pts, 0.09, color(0x1fb3a0));
    const end = pts[pts.length - 1];
    const aleta = lamina([[0, 0], [0.3, 0.25], [0.15, 0], [0.3, -0.25]], color(0x7ad8c8), 0.03);
    aleta.rotation.set(0, 0, Math.PI / 2);
    aleta.position.set(end.x, end.y, end.z);
    g.add(aleta);
    return g;
  }),
  ancla: v('Ancla', (s, m) => {
    const p = s.parTrasero;
    const x = p.w * 0.5, y = p.y0 - 0.05, z = p.z - 0.12;
    return group(
      tube([x, p.y0 + 0.05, p.z], [x, y - 0.1, z], 0.008, m.metal, 3),
      cyl(0.02, 0.02, 0.3, 6, m.metal, [x, y - 0.25, z]),
      mesh(new THREE.TorusGeometry(0.12, 0.02, 4, 10, Math.PI), m.metal, [x, y - 0.38, z], [0, 0, Math.PI]),
      box(0.18, 0.025, 0.025, m.metal, [x, y - 0.15, z]),
    );
  }),
};

// ---- Alas (extruidas, con canto) ----

/** Pareja de alas a partir de una forma, colocadas en el borde del techo o del costado. */
function alasDe(pts, mat, { grosor = 0.03, donde = 'techo', abre = 0.3, sube = 0, escala = 1 } = {}) {
  return (s) => {
    const r = roof(s);
    const zc = (s.cab[1][1].z + s.cab[2][1].z) / 2;
    return pair((sx) => {
      const g = group();
      const a = lamina(pts.map(([x, y]) => [x * escala, y * escala]), mat, grosor);
      a.rotation.x = -Math.PI / 2;
      const h = group(a);
      h.rotation.z = abre;
      g.add(h);
      if (donde === 'techo') g.position.set(sx * r.w * 0.9, r.y + sube, r.z);
      else g.position.set(sx * (s.ancho - 0.05), s.body[2][2].y + sube, zc);
      g.scale.x = sx;
      return g;
    });
  };
}
const plumas = (largos, mat, punta) => (s) => {
  const r = roof(s);
  return pair((sx) => {
    const g = group();
    g.position.set(sx * r.w * 0.95, r.y - 0.04, r.z);
    g.scale.x = sx;
    largos.forEach((L, i) => {
      const p = group(box(L, 0.04, 0.2, mat, [L / 2, 0, 0], [0.15, 0, 0]));
      if (punta) p.add(box(L * 0.25, 0.045, 0.2, punta, [L * 0.88, 0, 0], [0.15, 0, 0]));
      p.rotation.z = -0.05 + i * 0.22;
      p.position.z = 0.12 - i * 0.07;
      g.add(p);
    });
    return g;
  });
};

const DELTA = [[0, 0.35], [1.1, -0.15], [1.1, -0.3], [0, -0.3]];
const MEMBRANA = [[0, 0.3], [0.45, 0.4], [0.95, 0.5], [0.8, 0.1], [0.6, 0.2], [0.4, -0.08], [0.2, 0.02], [0, -0.3]];
const MARIPOSA = [[0, 0.05], [0.25, 0.4], [0.55, 0.42], [0.6, 0.15], [0.35, 0], [0.5, -0.25], [0.3, -0.35], [0.05, -0.1]];
const HADA = [[0, 0.05], [0.4, 0.5], [0.7, 0.45], [0.55, 0.1], [0.65, -0.2], [0.35, -0.3], [0.05, -0.08]];
const LARGA = [[0, 0.12], [1.5, 0.02], [1.5, -0.04], [0, -0.12]];

const translucido = (hex) => color(hex, { transparent: true, opacity: 0.55 });

const alas = {
  delta: v('Delta de caza', alasDe(DELTA, color(0x7d8a96), { donde: 'lado', abre: 0.05 })),
  plateadas: v('Plateadas', alasDe(DELTA, plata, { donde: 'lado', abre: 0.05, escala: 0.8 })),
  planeador: v('De planeador', alasDe(LARGA, blanco, { donde: 'lado', abre: 0.08, grosor: 0.035 })),
  biplano: v('De biplano', (s, m, car) => group(
    alasDe(LARGA, color(0xc8302a), { donde: 'lado', abre: 0, escala: 0.65 })(s, m, car),
    alasDe(LARGA, color(0xc8302a), { donde: 'lado', abre: 0, escala: 0.65, sube: 0.45 })(s, m, car),
  )),
  angelNegro: v('De ángel negras', plumas([1.1, 0.95, 0.8, 0.65, 0.5], negro)),
  angelOro: v('De ángel doradas', plumas([1.1, 0.95, 0.8, 0.65, 0.5], oro)),
  pajaro: v('De pájaro', plumas([0.9, 0.85, 0.75, 0.6, 0.45, 0.35], color(0x3a8aff), color(0x1a2a5a))),
  fenix: v('De fénix', plumas([1.2, 1.05, 0.9, 0.7, 0.5], color(0xff5a1a), fuegoInt)),
  dragon: v('De dragón', alasDe(MEMBRANA, color(0x2f7a3a), { donde: 'lado', escala: 1.3, grosor: 0.025 })),
  pterodactilo: v('De pterodáctilo', alasDe(MEMBRANA, marron, { donde: 'lado', escala: 1.5, abre: 0.15, grosor: 0.025 })),
  murcielagoMorado: v('De murciélago morado', alasDe(MEMBRANA, color(0x5a2a7a), { donde: 'lado' })),
  mariposa: v('De mariposa', alasDe(MARIPOSA, color(0xffb3d0), { abre: 0.6 })),
  monarca: v('Mariposa monarca', alasDe(MARIPOSA, naranja, { abre: 0.6, escala: 1.2 })),
  hada: v('De hada', alasDe(HADA, translucido(0xaee8ff), { abre: 0.7, grosor: 0.015 })),
  libelula: v('De libélula', (s, m, car) => group(
    alasDe(LARGA, translucido(0xd8f4ff), { abre: 0.15, escala: 0.6, grosor: 0.012 })(s, m, car),
    alasDe(LARGA, translucido(0xd8f4ff), { abre: 0.35, escala: 0.5, grosor: 0.012, sube: 0.05 })(s, m, car),
  )),
  abeja: v('De abeja', alasDe(HADA, translucido(0xfff6c0), { abre: 0.9, escala: 0.6, grosor: 0.015 })),
  cohete: v('Aletas de cohete', alasDe([[0, 0.3], [0.35, -0.1], [0.35, -0.35], [0, -0.2]], color(0xc8302a), { donde: 'lado', abre: -0.2, grosor: 0.05 })),
};

// ---- Bujes ----

/** Una pieza en el centro de cada rueda, mirando hacia fuera (+x en el lado derecho). */
const buje = (hacer) => (s, m, car) => {
  const { radio: R, ancho: W, x, z } = s.ruedas;
  const y = R - car.body.position.y;
  const g = group();
  for (const zz of z) g.add(pair((sx) => {
    const h = hacer(m, R, sx);
    h.position.set(sx * (x + W / 2), y, zz);
    h.scale.x = sx;
    return h;
  }));
  return g;
};
const fuera = (geo, mat, x, extra = []) => mesh(geo, mat, [x, 0, 0], [0, 0, -Math.PI / 2], ...extra);
const pincho = (mat, largo = 0.3) => buje(() => group(cyl(0.07, 0.07, 0.04, 8, mat, [0.02, 0, 0], 'x'), fuera(new THREE.ConeGeometry(0.05, largo, 6), mat, 0.04 + largo / 2)));
const tapa = (mat, centro) => buje((m, R) => group(cyl(R * 0.62, R * 0.62, 0.04, 16, mat, [0.02, 0, 0], 'x'), cyl(R * 0.2, R * 0.25, 0.06, 12, centro ?? mat, [0.06, 0, 0], 'x')));

const bujes = {
  pinchosDorados: v('Pinchos dorados', pincho(oro)),
  pinchosLargos: v('Pinchos largos', pincho(plata, 0.5)),
  pinchosNegros: v('Pinchos negros', pincho(negro, 0.25)),
  espiral: v('Espiral', buje(() => {
    const g = group();
    for (let i = 0; i < 18; i++) {
      const a = i * 0.7, r = 0.02 + i * 0.008;
      g.add(mesh(new THREE.BoxGeometry(0.03, 0.03, 0.03), i % 2 ? negro : blanco, [0.03, Math.sin(a) * r, Math.cos(a) * r]));
    }
    return g;
  })),
  estrella: v('Estrella ninja', buje((m) => {
    const g = group(cyl(0.05, 0.05, 0.05, 8, m.metal, [0.03, 0, 0], 'x'));
    for (let i = 0; i < 4; i++) g.add(mesh(new THREE.ConeGeometry(0.06, 0.22, 4), m.cromo, [0.04, Math.cos(i * 1.57) * 0.13, Math.sin(i * 1.57) * 0.13], [i * 1.57, 0, 0], [1, 1, 0.25]));
    return g;
  })),
  flor: v('Flor', buje((m, R) => {
    const g = group(cyl(R * 0.18, R * 0.18, 0.05, 10, color(0xffd21a), [0.05, 0, 0], 'x'));
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      g.add(mesh(new THREE.IcosahedronGeometry(R * 0.14, 1), i % 2 ? blanco : rosa, [0.03, Math.cos(a) * R * 0.35, Math.sin(a) * R * 0.35], null, [0.4, 1, 1]));
    }
    return g;
  })),
  ojo: v('Ojo', buje((m, R) => group(
    mesh(new THREE.SphereGeometry(R * 0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), blanco, [0, 0, 0], [0, 0, -Math.PI / 2], [1, 0.35, 1]),
    cyl(R * 0.22, R * 0.22, 0.03, 12, color(0x3a8aff), [R * 0.19, 0, 0], 'x'),
    cyl(R * 0.1, R * 0.1, 0.035, 10, negro, [R * 0.2, 0, 0], 'x'),
  ))),
  tuerca: v('Tuerca gigante', buje((m, R) => group(cyl(R * 0.4, R * 0.4, 0.12, 6, m.cromo, [0.06, 0, 0], 'x'), cyl(R * 0.18, R * 0.18, 0.13, 10, m.metal, [0.065, 0, 0], 'x')))),
  llamas: v('Llamas', buje(() => {
    const g = group();
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      g.add(mesh(new THREE.ConeGeometry(0.05, 0.22, 6), i % 2 ? fuego : fuegoInt, [0.05, Math.cos(a) * 0.1, Math.sin(a) * 0.1], [a + Math.PI, 0, 0]));
    }
    return g;
  })),
  rotor: v('Rotor de tres palas', buje((m, R) => {
    const g = group(cyl(0.05, 0.06, 0.08, 8, m.metal, [0.04, 0, 0], 'x'));
    for (let i = 0; i < 3; i++) g.add(box(0.02, R * 0.85, 0.08, m.accesorio, [0.07, Math.cos(i * 2.09) * R * 0.42, Math.sin(i * 2.09) * R * 0.42], [i * 2.09, 0.3, 0]));
    return g;
  })),
  tapacubosPlata: v('Tapacubos plateados', tapa(plata)),
  tapacubosRojo: v('Tapacubos rojos', tapa(color(0xc8102e), plata)),
  tapacubosNegro: v('Tapacubos negros', tapa(negro, oro)),
  gato: v('Cara de gato', buje((m, R) => {
    const g = group(cyl(R * 0.55, R * 0.55, 0.04, 14, blanco, [0.02, 0, 0], 'x'));
    g.add(pair((sz) => group(
      mesh(new THREE.ConeGeometry(R * 0.16, R * 0.3, 3), blanco, [0.02, R * 0.55, sz * R * 0.3], [sz * 0.3, 0, 0], [0.3, 1, 1]),
      cyl(R * 0.07, R * 0.07, 0.05, 8, negro, [0.03, R * 0.12, sz * R * 0.2], 'x'),
    )));
    g.add(mesh(new THREE.ConeGeometry(R * 0.06, 0.04, 3), rosa, [0.045, -R * 0.05, 0], [Math.PI, 0, -Math.PI / 2]));
    return g;
  })),
  donut: v('Dónut', buje((m, R) => group(
    mesh(new THREE.TorusGeometry(R * 0.38, R * 0.17, 8, 16), color(0xd9a05a), [0.05, 0, 0], [0, Math.PI / 2, 0]),
    mesh(new THREE.TorusGeometry(R * 0.38, R * 0.14, 6, 16, Math.PI * 2), color(0xff7ab8), [0.09, 0, 0], [0, Math.PI / 2, 0], [1, 1, 0.6]),
  ))),
  cuchillasDobles: v('Cuchillas dobles', buje((m) => group(
    cyl(0.06, 0.08, 0.08, 8, m.metal, [0.04, 0, 0], 'x'),
    box(0.4, 0.02, 0.07, m.cromo, [0.27, 0.05, 0]),
    box(0.4, 0.02, 0.07, m.cromo, [0.27, -0.05, 0]),
  ))),
  bola: v('Bola de discoteca', buje((m, R) => group(cyl(0.04, 0.04, 0.08, 6, m.metal, [0.04, 0, 0], 'x'), mesh(new THREE.IcosahedronGeometry(R * 0.3, 1), metal(0xe8eef5), [0.08 + R * 0.25, 0, 0])))),
};

export default { adornoTecho, adornoFrontal, adornoTrasero, alas, bujes };
