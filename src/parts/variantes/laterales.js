import { THREE, box, cyl, tube, pair, segBox, sidePoint, color, luz, metal, mesh, group, v } from './kit.js';
import { flares } from '../detalles.js';
import { mudflaps } from '../extras.js';
import { stripes, hoodDecal, hood } from '../vinilos.js';
import { neon } from '../fantasia.js';

// Variantes extra de los costados: laterales, aletines, tomas, faldillas,
// snorkel, retrovisores, vinilos y neón.

const V3 = THREE.Vector3;
const oro = metal(0xd4a640);
const verdeMilitar = color(0x4b5a2e);
const arena = color(0xc8b48a);
const madera = color(0x8a5a32);

/** Tramo entre ruedas: z delante y detrás, alto del bajo y x del costado. */
function tramo(s, k = 1.25) {
  const { radio: R, z: [zf, zt] } = s.ruedas;
  return { z0: zf - R * k, z1: zt + R * k, y: s.body[2][1].y, x: s.ancho };
}

// ---- Laterales ----

const tubos = (mat, dobles = false) => (s, m) => {
  const t = tramo(s);
  const x = t.x * 0.92, ys = dobles ? [t.y - 0.06, t.y + 0.06] : [t.y - 0.06];
  return pair((sx) => {
    const g = group();
    for (const y of ys) {
      g.add(tube([sx * x, y, t.z0], [sx * x, y, t.z1], 0.035, m[mat] ?? mat));
      g.add(tube([sx * x, y, t.z0], [sx * (x - 0.22), y + 0.02, t.z0 + 0.05], 0.03, m[mat] ?? mat));
      g.add(tube([sx * x, y, t.z1], [sx * (x - 0.22), y + 0.02, t.z1 - 0.05], 0.03, m[mat] ?? mat));
    }
    if (dobles) for (const z of [t.z0 - 0.02, (t.z0 + t.z1) / 2, t.z1 + 0.02]) g.add(tube([sx * x, ys[0], z], [sx * x, ys[1], z], 0.025, m[mat] ?? mat));
    return g;
  });
};

const faldon = (mat, extra) => (s, m) => {
  const t = tramo(s);
  const x = t.x * 0.86;
  return pair((sx) => {
    const g = group(box(0.12, 0.14, t.z0 - t.z1, m[mat] ?? mat, [sx * x, t.y - 0.03, (t.z0 + t.z1) / 2]));
    if (extra) extra(g, sx, x, t, m);
    return g;
  });
};

const estribo = (mat, piso, { ancho = 0.2, grueso = 0.04 } = {}) => (s, m) => {
  const t = tramo(s, 1.2);
  const x = t.x * 0.9, y = t.y - 0.12, L = t.z0 - t.z1, zc = (t.z0 + t.z1) / 2;
  return pair((sx) => {
    const g = group(box(ancho, grueso, L, m[mat] ?? mat, [sx * x, y, zc]));
    if (piso) g.add(box(ancho * 0.8, 0.015, L * 0.94, m[piso] ?? piso, [sx * x, y + grueso / 2 + 0.006, zc]));
    for (const k of [0.25, 0.75]) g.add(box(0.05, 0.12, 0.05, m.metal, [sx * (x - ancho * 0.6), y + 0.06, t.z1 + L * k]));
    return g;
  });
};

/** Moldura que recorre el costado a la altura t entre el tramo bajo y el alto. */
const moldura = (mat, t = 0.45, alto = 0.04, grueso = 0.025) => (s, m) => {
  const pts = s.body.map((r) => new V3().lerpVectors(r[1], r[2], t));
  return pair((sx) => {
    const g = group();
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      g.add(segBox([sx * (a.x + grueso / 2), a.y, a.z], [sx * (b.x + grueso / 2), b.y, b.z], grueso, alto, m[mat] ?? mat));
    }
    return g;
  });
};

const laterales = {
  tubosDobles: v('Tubos dobles', tubos('metal', true)),
  tubosNegros: v('Tubos negros', tubos('plastico')),
  tubosCromo: v('Tubos cromados', tubos('cromo')),
  faldonesNegros: v('Faldones negros', faldon('plastico')),
  faldonesFilo: v('Faldones con filo rojo', faldon('pintura', (g, sx, x, t, m) => g.add(box(0.13, 0.025, t.z0 - t.z1, m.rojo, [sx * (x + 0.005), t.y - 0.1, (t.z0 + t.z1) / 2])))),
  faldonesLuz: v('Faldones con luz', faldon('plastico', (g, sx, x, t) => g.add(box(0.02, 0.02, (t.z0 - t.z1) * 0.9, luz(0x33ddff, 1.5), [sx * (x + 0.065), t.y - 0.08, (t.z0 + t.z1) / 2])))),
  estribosCromo: v('Estribos cromados', estribo('cromo', 'plastico')),
  estribosNegros: v('Estribos negros', estribo('plastico', 'rejilla')),
  estribosFinos: v('Estribos finos', estribo('metal', null, { ancho: 0.12, grueso: 0.03 })),
  estribosMadera: v('Estribos de madera', estribo(madera, null, { ancho: 0.24, grueso: 0.05 })),
  rocas: v('Protectores de rocas', (s, m) => {
    const t = tramo(s);
    const x = t.x * 0.88, L = t.z0 - t.z1, zc = (t.z0 + t.z1) / 2;
    return pair((sx) => group(
      box(0.16, 0.1, L, m.plastico, [sx * x, t.y - 0.08, zc]),
      box(0.04, 0.16, L, m.plastico, [sx * (x + 0.08), t.y - 0.03, zc], [0, 0, sx * 0.25]),
      ...[0.2, 0.5, 0.8].map((k) => cyl(0.02, 0.02, 0.03, 6, m.metal, [sx * (x + 0.1), t.y - 0.03, t.z1 + L * k], 'x')),
    ));
  }),
  moldurasNegras: v('Molduras negras', moldura('plastico', 0.4, 0.06, 0.035)),
  moldurasDoradas: v('Molduras doradas', moldura(oro, 0.5, 0.03)),
  moldurasDobles: v('Molduras dobles', (s, m, car) => group(moldura('cromo', 0.3)(s, m, car), moldura('cromo', 0.6)(s, m, car))),
  escapesLaterales: v('Escapes laterales', (s, m) => {
    const t = tramo(s, 1.15);
    const x = t.x * 0.92, y = t.y - 0.05;
    return pair((sx) => group(
      tube([sx * x, y, t.z0], [sx * x, y, t.z1], 0.05, m.cromo, 10),
      tube([sx * (x - 0.2), y + 0.05, t.z0 + 0.05], [sx * x, y, t.z0], 0.045, m.cromo, 10),
      cyl(0.055, 0.04, 0.08, 10, m.plastico, [sx * x, y, t.z1 - 0.04], 'z'),
    ));
  }),
};

// ---- Aletines ----

const aletines = {
  finos: v('Finos', flares(false, 'plastico', { ancho: 0.05, alto: 0.06 })),
  extraAnchos: v('Extra anchos', flares(false, 'plastico', { ancho: 0.13, alto: 0.13, fuera: 0.06 })),
  extraRemachados: v('Extra anchos remachados', flares(true, 'plastico', { ancho: 0.13, alto: 0.13, fuera: 0.06 })),
  cromados: v('Cromados', flares(false, 'cromo', { ancho: 0.05, alto: 0.05 })),
  dorados: v('Dorados', flares(false, oro, { ancho: 0.06, alto: 0.06 })),
  rojos: v('Rojos', flares(false, 'rojo')),
  amarillos: v('Amarillos', flares(false, 'amarillo')),
  blancos: v('Blancos', flares(false, color(0xf2f2ee))),
  azules: v('Azules', flares(false, color(0x2a5fc8))),
  militares: v('Verde militar remachados', flares(true, verdeMilitar, { ancho: 0.1 })),
  arena: v('Color arena', flares(false, arena, { ancho: 0.1 })),
  soloDelanteros: v('Solo delanteros', flares(false, 'plastico', { aletas: ['aletaDelantera'] })),
  soloTraseros: v('Solo traseros anchos', flares(false, 'plastico', { aletas: ['aletaTrasera'], ancho: 0.12 })),
  remachesDorados: v('Con remaches dorados', flares(true, 'plastico', { remache: oro })),
  finosPintados: v('Finos pintados', flares(false, 'pintura', { ancho: 0.05, alto: 0.07 })),
  dobles: v('Dobles', (s, m, car) => group(flares(false, 'plastico')(s, m, car), flares(false, 'cromo', { ancho: 0.03, alto: 0.03, fuera: 0.075 })(s, m, car))),
};

// ---- Tomas laterales ----

/** Pieza en el costado (z, tramo j, altura u) a cada lado. */
const enCostado = (zf, j, u, hacer) => (s, m, car) => {
  const p = sidePoint(car, zf(s), j, u);
  if (!p) return group();
  return pair((sx) => hacer(p, sx, m, s));
};
const anteTrasera = (k = 1.7) => (s) => s.ruedas.z[1] + s.ruedas.radio * k;
const trasDelantera = (k = 1.6) => (s) => s.ruedas.z[0] - s.ruedas.radio * k;

const branquias = (n, mat, marco) => (s, m, car) => {
  const z0 = trasDelantera()(s);
  return pair((sx) => {
    const g = group();
    for (let i = 0; i < n; i++) {
      const p = sidePoint(car, z0 - i * 0.07, 2, 0.35);
      if (!p) continue;
      g.add(box(0.04, 0.12, 0.03, m[mat] ?? mat, [sx * (p.x + 0.015), p.y, p.z], [0, 0, sx * -0.2]));
    }
    const p = sidePoint(car, z0 - (n - 1) * 0.035, 2, 0.35);
    if (marco && p) g.add(box(0.02, 0.17, n * 0.07 + 0.04, m[marco] ?? marco, [sx * (p.x + 0.005), p.y, p.z]));
    return g;
  });
};

const tomasLaterales = {
  branquiasCinco: v('Cinco branquias', branquias(5, 'rejilla')),
  branquiasCromadas: v('Branquias cromadas', branquias(3, 'cromo')),
  branquiasPintadas: v('Branquias con marco', branquias(4, 'pintura', 'plastico')),
  tomaGrande: v('Toma grande', enCostado(anteTrasera(1.9), 1, 0.6, (p, sx, m) => group(
    box(0.12, 0.24, 0.48, m.pintura, [sx * (p.x + 0.03), p.y, p.z], [0, sx * 0.15, 0]),
    box(0.03, 0.18, 0.34, m.rejilla, [sx * (p.x + 0.09), p.y, p.z + 0.05], [0, sx * 0.15, 0]),
  ))),
  tomaDoble: v('Toma doble', enCostado(anteTrasera(), 1, 0.6, (p, sx, m) => group(
    ...[-0.07, 0.07].map((dy) => box(0.08, 0.09, 0.32, m.plastico, [sx * (p.x + 0.025), p.y + dy, p.z], [0, sx * 0.12, 0])),
    ...[-0.07, 0.07].map((dy) => box(0.02, 0.06, 0.22, m.rejilla, [sx * (p.x + 0.07), p.y + dy, p.z + 0.04], [0, sx * 0.12, 0])),
  ))),
  naca: v('Toma NACA', enCostado(anteTrasera(), 1, 0.7, (p, sx, m) => {
    const forma = new THREE.Shape([new THREE.Vector2(0.2, 0), new THREE.Vector2(-0.18, -0.07), new THREE.Vector2(-0.18, 0.07)]);
    const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.025, bevelEnabled: false }).rotateY(-Math.PI / 2);
    return group(mesh(geo, m.rejilla, [sx * (p.x + 0.012), p.y, p.z]), box(0.03, 0.15, 0.02, m.pintura, [sx * (p.x + 0.015), p.y, p.z - 0.19]));
  })),
  ojosBuey: v('Ojos de buey', (s, m, car) => {
    const z0 = trasDelantera(1.5)(s);
    return pair((sx) => {
      const g = group();
      for (let i = 0; i < 3; i++) {
        const p = sidePoint(car, z0 - i * 0.14, 2, 0.4);
        if (!p) continue;
        g.add(cyl(0.05, 0.05, 0.03, 10, m.cromo, [sx * (p.x + 0.012), p.y, p.z], 'x'));
        g.add(cyl(0.035, 0.035, 0.035, 10, m.rejilla, [sx * (p.x + 0.015), p.y, p.z], 'x'));
      }
      return g;
    });
  }),
  tapaGasolina: v('Tapa de gasolina', (s, m, car) => {
    const p = sidePoint(car, s.ruedas.z[1] + s.ruedas.radio * 0.2, 2, 0.6);
    if (!p) return group();
    return group(cyl(0.08, 0.08, 0.025, 12, m.pintura, [-(p.x + 0.01), p.y, p.z], 'x'), cyl(0.06, 0.06, 0.03, 12, m.plastico, [-(p.x + 0.012), p.y, p.z], 'x'));
  }),
  tapaCromada: v('Tapa de gasolina de carreras', (s, m, car) => {
    const p = sidePoint(car, s.ruedas.z[1] + s.ruedas.radio * 0.2, 2, 0.6);
    if (!p) return group();
    const g = group(cyl(0.1, 0.1, 0.03, 12, m.cromo, [-(p.x + 0.012), p.y, p.z], 'x'));
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      g.add(cyl(0.01, 0.01, 0.04, 6, m.plastico, [-(p.x + 0.015), p.y + Math.sin(a) * 0.08, p.z + Math.cos(a) * 0.08], 'x'));
    }
    return g;
  }),
  rejillaRedonda: v('Rejillas redondas', enCostado(trasDelantera(1.5), 2, 0.4, (p, sx, m) => group(
    cyl(0.09, 0.09, 0.03, 12, m.cromo, [sx * (p.x + 0.012), p.y, p.z], 'x'),
    cyl(0.075, 0.075, 0.035, 12, m.rejilla, [sx * (p.x + 0.015), p.y, p.z], 'x'),
  ))),
  lamasVerticales: v('Lamas verticales', (s, m, car) => {
    const z0 = anteTrasera(1.5)(s);
    return pair((sx) => {
      const g = group();
      for (let i = 0; i < 5; i++) {
        const p = sidePoint(car, z0 + i * 0.06, 1, 0.6);
        if (p) g.add(box(0.05, 0.2, 0.025, m.plastico, [sx * (p.x + 0.02), p.y, p.z], [0, sx * 0.5, 0]));
      }
      return g;
    });
  }),
  tomaAlta: v('Toma alta', enCostado(anteTrasera(1.4), 2, 0.75, (p, sx, m) => group(
    box(0.1, 0.12, 0.36, m.plastico, [sx * (p.x + 0.03), p.y, p.z]),
    box(0.02, 0.08, 0.02, m.rejilla, [sx * (p.x + 0.04), p.y, p.z + 0.18]),
  ))),
  respiradero: v('Respiradero de carbono', enCostado(trasDelantera(1.45), 1, 0.65, (p, sx, m) => group(
    box(0.04, 0.2, 0.3, m.plastico, [sx * (p.x + 0.012), p.y, p.z]),
    ...[0, 1, 2, 3].map((i) => box(0.05, 0.02, 0.26, m.rejilla, [sx * (p.x + 0.02), p.y - 0.07 + i * 0.047, p.z])),
  ))),
  emblema: v('Emblema lateral', enCostado(trasDelantera(1.3), 2, 0.5, (p, sx, m) => group(
    box(0.02, 0.06, 0.18, m.cromo, [sx * (p.x + 0.01), p.y, p.z]),
    box(0.025, 0.035, 0.05, m.rojo, [sx * (p.x + 0.014), p.y, p.z]),
  ))),
  repetidores: v('Intermitentes laterales', enCostado(trasDelantera(1.25), 2, 0.45, (p, sx, m) => group(
    box(0.03, 0.04, 0.1, m.plastico, [sx * (p.x + 0.008), p.y, p.z]),
    box(0.03, 0.03, 0.08, m.intermitente, [sx * (p.x + 0.015), p.y, p.z]),
  ))),
  marcadores: v('Marcadores de gálibo', (s, m, car) => {
    const g = group();
    for (const [z, mat] of [[s.frente[1].z - 0.12, m.intermitente], [s.cola[1].z + 0.12, m.piloto]]) {
      const p = sidePoint(car, z, 1, 0.8);
      if (p) g.add(pair((sx) => box(0.03, 0.05, 0.12, mat, [sx * (p.x + 0.012), p.y, p.z])));
    }
    return g;
  }),
};

// ---- Faldillas ----

const raya = (mat) => (g, [x, y, z], { W, H, m }) => g.add(box(W * 1.01, H * 0.12, 0.035, m[mat] ?? mat, [x, y + H * 0.25, z + 0.005]));
const faldillas = {
  azules: v('Azules', mudflaps(color(0x2a5fc8))),
  amarillas: v('Amarillas', mudflaps('amarillo')),
  blancas: v('Blancas', mudflaps(color(0xf2f2ee))),
  rosas: v('Rosas', mudflaps(color(0xff8fb8))),
  verdes: v('Verde militar', mudflaps(verdeMilitar)),
  cortas: v('Cortas', mudflaps('plastico', 0.45)),
  muyLargas: v('Muy largas', mudflaps('plastico', 0.92)),
  soloTraseras: v('Solo traseras', mudflaps('plastico', 0.75, false, { ruedas: [1] })),
  traserasPlaca: v('Traseras largas con placa', mudflaps('plastico', 0.9, true, { ruedas: [1] })),
  reflectante: v('Con catadióptrico', mudflaps('plastico', 0.75, false, { extra: (g, [x, y, z], { R, m }) => g.add(cyl(R * 0.1, R * 0.1, 0.04, 10, m.piloto, [x, y + R * 0.1, z], 'z')) })),
  placaDorada: v('Con placa dorada', mudflaps('plastico', 0.85, oro)),
  rally: v('De rally con franja', mudflaps('rojo', 0.8, false, { extra: raya(color(0xffffff)) })),
  ranuradas: v('Ranuradas', mudflaps('plastico', 0.8, false, { extra: (g, [x, y, z], { W, H, m }) => {
    for (let i = 0; i < 4; i++) g.add(box(W * 0.9, 0.012, 0.035, m.rejilla, [x, y - H * 0.3 + i * H * 0.15, z + 0.005]));
  } })),
  anchas: v('Anchas', mudflaps('plastico', 0.75, false, { ancho: 1.25 })),
  acero: v('De acero', mudflaps('metal', 0.6)),
  goma: v('De goma gruesa', mudflaps('neumatico', 0.8, false, { ancho: 1.05 })),
  conCirculo: v('Con círculo pintado', mudflaps('plastico', 0.8, false, { extra: (g, [x, y, z], { R, m }) => g.add(cyl(R * 0.17, R * 0.17, 0.04, 12, m.pintura, [x, y, z], 'z')) })),
};

// ---- Snorkel ----

/** Recorrido que sube por el costado y el pilar del parabrisas hasta `alto`. */
function rutaSnorkel(s, car, alto = 0.82, lado = 1) {
  const c0 = s.cab[0][2], c1 = s.cab[1][2];
  const z = c0.z + 0.02, out = 0.065;
  const sh = sidePoint(car, z, 2, 0) ?? s.body[1][2];
  const te = sidePoint(car, z, 2, 1) ?? s.body[1][3];
  return [
    new V3(sh.x + 0.05, sh.y - 0.14, z),
    new V3(sh.x + 0.05, te.y + 0.04, z),
    new V3(c0.x + out, c0.y + 0.05, c0.z),
    new V3().lerpVectors(c0, c1, alto).add(new V3(out, 0, 0)),
  ].map((p) => p.setX(p.x * lado));
}

/** Cabeza del snorkel en `top`, mirando a `dir` (+1 delante, −1 detrás). */
const cabezas = {
  ram: (top, mat, m, dir = 1) => group(box(0.13, 0.12, 0.2, mat, [top.x, top.y + 0.02, top.z + 0.03 * dir]), box(0.1, 0.07, 0.02, m.rejilla, [top.x, top.y + 0.02, top.z + 0.135 * dir])),
  atras: (top, mat, m) => cabezas.ram(top, mat, m, -1),
  seta: (top, mat, m) => group(cyl(0.1, 0.06, 0.09, 8, mat, [top.x, top.y + 0.06, top.z]), cyl(0.11, 0.11, 0.025, 8, m.rejilla, [top.x, top.y + 0.11, top.z])),
  ciclon: (top, mat, m) => {
    const g = group(cyl(0.09, 0.09, 0.16, 10, mat, [top.x, top.y + 0.1, top.z]), cyl(0.1, 0.1, 0.03, 10, m.cromo, [top.x, top.y + 0.19, top.z]));
    for (let i = 0; i < 4; i++) g.add(box(0.012, 0.12, 0.04, m.plastico, [top.x + Math.cos(i * 1.57) * 0.09, top.y + 0.1, top.z + Math.sin(i * 1.57) * 0.09], [0, -i * 1.57, 0]));
    return g;
  },
  bola: (top, mat, m) => group(mesh(new THREE.IcosahedronGeometry(0.1, 1), m.rejilla, [top.x, top.y + 0.1, top.z]), cyl(0.06, 0.06, 0.04, 8, mat, [top.x, top.y + 0.02, top.z])),
};

/** Snorkel por el pilar: material, cabeza, grosor, alto y lados. */
function snorkelPilar(mat, cabeza = 'ram', { r = 0.045, alto = 0.82, lados = [1] } = {}) {
  return (s, m, car) => {
    const M = m[mat] ?? mat;
    const g = group();
    for (const lado of lados) {
      const pts = rutaSnorkel(s, car, alto, lado);
      for (let i = 1; i < pts.length; i++) {
        g.add(tube(pts[i - 1].toArray(), pts[i].toArray(), r, M));
        g.add(mesh(new THREE.IcosahedronGeometry(r * 1.05, 0), M, pts[i].toArray()));
      }
      g.add(box(0.04, 0.16, 0.12, M, [pts[0].x - 0.03 * lado, pts[0].y + 0.05, pts[0].z]));
      g.add(cabezas[cabeza](pts[3], M, m));
    }
    return g;
  };
}

/** Tubo recto que sube por el costado hasta sobrepasar el techo. */
function snorkelRecto(mat, cabeza = 'seta', { r = 0.045, sobre = 0.3 } = {}) {
  return (s, m, car) => {
    const M = m[mat] ?? mat;
    const z = s.cab[0][2].z + 0.02;
    const sh = sidePoint(car, z, 2, 0) ?? s.body[1][2];
    const x = sh.x + 0.05, y0 = sh.y - 0.14, y1 = Math.max(s.cab[1][2].y, sh.y + 0.4) + sobre - 0.3;
    const g = group(tube([x, y0, z], [x, y1, z], r, M, 8), box(0.04, 0.16, 0.12, M, [x - 0.03, y0 + 0.05, z]));
    g.add(cabezas[cabeza](new V3(x, y1, z), M, m));
    return g;
  };
}

const snorkel = {
  grueso: v('Grueso', snorkelPilar('plastico', 'ram', { r: 0.06 })),
  fino: v('Fino', snorkelPilar('plastico', 'ram', { r: 0.032 })),
  cromado: v('Cromado', snorkelPilar('cromo')),
  pintado: v('Del color del coche', snorkelPilar('pintura')),
  arena: v('Color arena', snorkelPilar(arena)),
  militar: v('Verde militar', snorkelPilar(verdeMilitar)),
  rojo: v('Rojo', snorkelPilar('rojo')),
  haciaAtras: v('Boca hacia atrás', snorkelPilar('plastico', 'atras')),
  conSeta: v('Largo con seta', snorkelPilar('plastico', 'seta')),
  ciclon: v('Con prefiltro ciclón', snorkelPilar('plastico', 'ciclon')),
  ciclonCromo: v('Cromado con ciclón', snorkelPilar('cromo', 'ciclon')),
  bajo: v('Bajo', snorkelPilar('plastico', 'ram', { alto: 0.35 })),
  doble: v('Doble', snorkelPilar('plastico', 'ram', { lados: [1, -1] })),
  bola: v('Con filtro de bola', snorkelPilar('metal', 'bola')),
  rectoAlto: v('Recto alto', snorkelRecto('plastico', 'seta', { sobre: 0.6 })),
  rectoCromado: v('Recto cromado', snorkelRecto('cromo', 'seta', { r: 0.05 })),
  rectoCiclon: v('Recto con ciclón', snorkelRecto('plastico', 'ciclon')),
  rectoBoca: v('Recto con boca', snorkelRecto('metal', 'ram', { sobre: 0.45 })),
};

// ---- Retrovisores ----

/** Retrovisor en el pie del parabrisas: carcasa, tamaño, brazo y extras. */
function espejo(mat, { w = 0.15, h = 0.11, ang = 0.12, t = 0.35, brazo = 0.04, alto = 0.09, extra } = {}) {
  return (s, m) => {
    const p = new V3().lerpVectors(s.cab[0][1], s.cab[1][1], t);
    const M = m[mat] ?? mat;
    return pair((sx) => {
      const x = sx * (p.x + brazo + w * 0.4), y = p.y + alto, z = p.z;
      const g = group(box(brazo + 0.08, 0.025, 0.05, m.plastico, [sx * (p.x + (brazo + 0.08) / 2 - 0.04), p.y + 0.04, z]));
      if (alto > 0.1) g.add(tube([sx * (p.x + brazo), p.y + 0.04, z], [sx * (p.x + brazo), y, z], 0.012, m.plastico, 4));
      g.add(box(w, h, 0.08, M, [x, y, z], [0, sx * ang, 0]));
      g.add(box(w * 0.82, h * 0.74, 0.01, m.cristal, [x, y, z - 0.042], [0, sx * ang, 0]));
      if (extra) extra(g, x, y, z, sx, w, h, m);
      return g;
    });
  };
}

const redondo = (mat, k = 1, sy = 1) => (s, m) => {
  const p = new V3().lerpVectors(s.cab[0][1], s.cab[1][1], 0.3);
  return pair((sx) => {
    const x = sx * (p.x + 0.14), y = p.y + 0.12;
    return group(
      tube([sx * p.x, p.y + 0.02, p.z], [x, y, p.z], 0.012, m.cromo, 4),
      mesh(new THREE.CylinderGeometry(0.06 * k, 0.06 * k, 0.04, 12), m[mat] ?? mat, [x, y, p.z], [Math.PI / 2, 0, 0], [1, 1, sy]),
      mesh(new THREE.CylinderGeometry(0.05 * k, 0.05 * k, 0.01, 12), m.cristal, [x, y, p.z - 0.022], [Math.PI / 2, 0, 0], [1, 1, sy]),
    );
  });
};

const retrovisores = {
  cromados: v('Cromados', espejo('cromo')),
  negros: v('Negros', espejo('plastico')),
  pintados: v('Del color del coche', espejo('pintura')),
  dorados: v('Dorados', espejo(oro)),
  intermitente: v('Con intermitente', espejo('pintura', { extra: (g, x, y, z, sx, w, h, m) => g.add(box(w * 0.8, 0.025, 0.02, m.intermitente, [x, y - h * 0.3, z + 0.04], [0, sx * 0.12, 0])) })),
  grandes: v('Grandes', espejo('plastico', { w: 0.2, h: 0.16 })),
  pequenos: v('Pequeños', espejo('pintura', { w: 0.1, h: 0.07 })),
  aerodinamicos: v('Aerodinámicos', espejo('pintura', { w: 0.15, h: 0.06, ang: 0.35, brazo: 0.12, alto: 0.14 })),
  redondosNegros: v('Redondos negros', redondo('plastico')),
  ovalados: v('Ovalados', redondo('cromo', 1.1, 0.6)),
  enorme: v('Redondos grandes', redondo('pintura', 1.5)),
  camionCromo: v('De camión cromados', (s, m) => {
    const p = new V3().lerpVectors(s.cab[0][1], s.cab[1][1], 0.25);
    return pair((sx) => {
      const x = sx * (p.x + 0.24);
      return group(
        tube([sx * p.x, p.y + 0.02, p.z], [x, p.y + 0.02, p.z], 0.015, m.cromo, 4),
        tube([x, p.y - 0.02, p.z], [x, p.y + 0.4, p.z], 0.015, m.cromo, 4),
        box(0.14, 0.34, 0.06, m.cromo, [x + sx * 0.03, p.y + 0.19, p.z]),
        box(0.12, 0.3, 0.01, m.cristal, [x + sx * 0.03, p.y + 0.19, p.z - 0.032]),
        box(0.1, 0.12, 0.05, m.cromo, [x + sx * 0.03, p.y - 0.08, p.z]),
        box(0.08, 0.1, 0.01, m.cristal, [x + sx * 0.03, p.y - 0.08, p.z - 0.027]),
      );
    });
  }),
  camaras: v('Cámaras', espejo('plastico', { w: 0.06, h: 0.05, brazo: 0.1, extra: (g, x, y, z, sx, w, h, m) => g.add(cyl(0.015, 0.015, 0.02, 8, m.faro, [x, y, z - 0.045], 'z')) })),
  dobles: v('Dobles', espejo('plastico', { w: 0.14, h: 0.08, extra: (g, x, y, z, sx, w, h, m) => {
    g.add(box(w, h * 0.7, 0.07, m.plastico, [x, y - h * 1.05, z], [0, sx * 0.12, 0]));
    g.add(box(w * 0.82, h * 0.5, 0.01, m.cristal, [x, y - h * 1.05, z - 0.037], [0, sx * 0.12, 0]));
  } })),
  aleta: v('Largos en la aleta', (s, m) => {
    const p = s.lerp(s.body, 1, 2, 3, 0.25);
    return pair((sx) => group(
      cyl(0.008, 0.012, 0.22, 4, m.cromo, [sx * p.x, p.y + 0.11, p.z]),
      box(0.1, 0.07, 0.03, m.cromo, [sx * p.x, p.y + 0.24, p.z]),
      box(0.085, 0.055, 0.01, m.cristal, [sx * p.x, p.y + 0.24, p.z - 0.018]),
    ));
  }),
};

// ---- Vinilos (con algo de grosor para que no parezcan pegatinas) ----

/** Línea en el costado a la altura t entre el borde bajo (1) y el alto (2) o el hombro. */
const lineaLateral = (ts, alto = 0.06, entre = [2, 3], ondas = 0) => (s, m) => pair((sx) => {
  const g = group();
  for (const t of ts) {
    const pts = s.body.map((r, i) => new V3().lerpVectors(r[entre[0]], r[entre[1]], Math.min(1, Math.max(0, t + (ondas && i % 2 ? ondas : 0)))));
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      g.add(segBox([sx * (a.x + 0.008), a.y, a.z], [sx * (b.x + 0.008), b.y, b.z], 0.014, alto, m.franja));
    }
  }
  return g;
});

/** Forma tendida sobre el capó, con un poco de canto. */
const capoForma = (puntos) => (s, m, car) => {
  const h = hood(s);
  const d = hoodDecal(car, s, puntos(h), 0.012, m.franja);
  return group(d);
};

const estrella = (h) => {
  const R = Math.min(h.w * 0.55, h.largo * 0.32), c = h.largo * 0.5, pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2, r = i % 2 ? R * 0.42 : R;
    pts.push([Math.sin(a) * r, c - Math.cos(a) * r]);
  }
  return pts;
};

const vinilos = {
  cuatroFranjas: v('Cuatro franjas', stripes([-0.27, -0.09, 0.09, 0.27], 0.06)),
  ancha: v('Franja muy ancha', stripes([0], 0.42)),
  asimetrica: v('Franja descentrada', stripes([0.25], 0.16)),
  dosAnchas: v('Dos franjas anchas', stripes([-0.18, 0.18], 0.2)),
  lateralDoble: v('Doble franja lateral', lineaLateral([0.15, 0.4], 0.035)),
  lateralGruesa: v('Franja lateral gruesa', lineaLateral([0.3], 0.12)),
  ribeteBajo: v('Ribete bajo', lineaLateral([0.15], 0.05, [1, 2])),
  zigzag: v('Zigzag lateral', lineaLateral([0.5], 0.05, [1, 2], 0.3)),
  estrellaCapo: v('Estrella en el capó', capoForma(estrella)),
  flechaCapo: v('Flecha en el capó', capoForma((h) => {
    const w = h.w * 0.5, L = h.largo;
    return [[0, L * 0.1], [w, L * 0.45], [w * 0.4, L * 0.45], [w * 0.4, L * 0.9], [-w * 0.4, L * 0.9], [-w * 0.4, L * 0.45], [-w, L * 0.45]];
  })),
};

// ---- Neón ----

const neones = {
  cian: neon('#2ef2ff', 'Cian'),
  naranja: neon('#ff8a1a', 'Naranja'),
  turquesa: neon('#1fd6b0', 'Turquesa'),
  lima: neon('#b6ff2a', 'Lima'),
  magenta: neon('#ff2ae0', 'Magenta'),
  dorado: neon('#ffc23a', 'Dorado'),
  hielo: neon('#9fdcff', 'Azul hielo'),
  coral: neon('#ff6f61', 'Coral'),
  lavanda: neon('#c8a6ff', 'Lavanda'),
  policia: neon('#ff2a2a', 'Rojo y azul', '#2a6bff'),
  azulRosa: neon('#22a7ff', 'Azul y rosa', '#ff3fb4'),
  verdeMorado: neon('#39ff6a', 'Verde y morado', '#b44bff'),
  fuego: neon('#ff3a1a', 'Fuego', '#ffd21a'),
};

export default { laterales, aletines, tomasLaterales, faldillas, snorkel, retrovisores, vinilos, neones };
