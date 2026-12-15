import { THREE, box, cyl, tube, pair, color, luz, metal, mesh, group, v } from './kit.js';
import { buildWheel } from '../../car/wheels.js';

// Variantes extra de la trasera: paragolpes, escape, alerón, rueda de
// repuesto, accesorio trasero y caja del pickup.

// ---- Paragolpes trasero (sustituye al de serie; la cara de atrás es p.z) ----

function cuerpo(s, mat, { alto = 1 } = {}) {
  const p = s.parTrasero;
  const h = (p.y1 - p.y0) * alto;
  return { p, h, g: group(box(p.w * 2, h, 0.22, mat, [0, p.y1 - h / 2, p.z + 0.1])) };
}

const paragolpesTrasero = {
  liso: v('Liso', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 2 + 0.01, 0.025, 0.05, m.plastico, [0, p.y0 + h * 0.3, p.z]));
    return g;
  }),
  difusorGrande: v('Difusor grande', (s, m) => {
    const { p, g } = cuerpo(s, m.pintura, { alto: 0.55 });
    const hb = (p.y1 - p.y0) * 0.45;
    g.add(box(p.w * 1.9, hb, 0.3, m.plastico, [0, p.y0 + hb / 2, p.z + 0.08]));
    for (let i = 0; i < 7; i++) g.add(box(0.02, hb * 1.1, 0.36, m.plastico, [(i - 3) * p.w * 0.27, p.y0 + hb * 0.5, p.z + 0.04]));
    g.add(box(0.1, 0.05, 0.02, m.piloto, [0, p.y0 + hb * 0.6, p.z - 0.075]));
    return g;
  }),
  dosSalidas: v('Con hueco para dos escapes', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(pair((sx) => box(p.w * 0.35, h * 0.3, 0.03, m.rejilla, [sx * p.w * 0.6, p.y0 + h * 0.2, p.z - 0.005])));
    return g;
  }),
  bicolor: v('Bicolor', (s, m) => {
    const p = s.parTrasero, h = p.y1 - p.y0;
    return group(box(p.w * 2, h * 0.55, 0.22, m.pintura, [0, p.y1 - h * 0.275, p.z + 0.1]), box(p.w * 2, h * 0.45, 0.22, m.plastico, [0, p.y0 + h * 0.225, p.z + 0.1]));
  }),
  americano: v('Cromado americano', (s, m) => {
    const { p, h, g } = cuerpo(s, m.cromo, { alto: 0.75 });
    g.add(box(p.w * 2 + 0.02, h * 0.2, 0.04, m.plastico, [0, p.y1 - h * 0.5, p.z - 0.01]));
    g.add(pair((sx) => mesh(new THREE.ConeGeometry(0.06, 0.18, 8), m.cromo, [sx * p.w * 0.4, p.y1 - h * 0.4, p.z - 0.08], [-Math.PI / 2, 0, 0])));
    return g;
  }),
  carreras: v('Negro con cinta de remolque', (s, m) => {
    const { p, h, g } = cuerpo(s, m.plastico);
    g.add(box(0.06, 0.16, 0.02, m.rojo, [-p.w * 0.6, p.y0 + h * 0.4, p.z - 0.02]));
    return g;
  }),
  escalon: v('Con escalón de goma', (s, m) => {
    const { p, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 1.2, 0.02, 0.18, m.rejilla, [0, p.y1 + 0.005, p.z + 0.1]));
    return g;
  }),
  ledCorrido: v('Con LED corrido', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 1.8, 0.03, 0.02, m.piloto, [0, p.y0 + h * 0.6, p.z - 0.01]));
    return g;
  }),
  catadioptricos: v('Catadióptricos y marcha atrás', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(pair((sx) => box(0.14, 0.05, 0.02, m.piloto, [sx * p.w * 0.75, p.y0 + h * 0.45, p.z - 0.01])));
    g.add(pair((sx) => box(0.06, 0.05, 0.02, luz('#ffffff', 1), [sx * p.w * 0.5, p.y0 + h * 0.45, p.z - 0.01])));
    return g;
  }),
  rally: v('Rally con protector', (s, m) => {
    const { p, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 1.4, 0.03, 0.5, m.metal, [0, p.y0 - 0.03, p.z + 0.2], [0.12, 0, 0]));
    g.add(pair((sx) => box(0.2, 0.25, 0.015, m.plastico, [sx * p.w * 0.85, p.y0 - 0.05, p.z + 0.02])));
    return g;
  }),
  recortado: v('Recortado de baja', (s, m) => {
    const p = s.parTrasero, h = p.y1 - p.y0;
    return group(box(p.w * 1.5, h * 0.6, 0.2, m.plastico, [0, p.y1 - h * 0.3, p.z + 0.1]), tube([-p.w * 0.75, p.y1 - h * 0.6, p.z - 0.04], [p.w * 0.75, p.y1 - h * 0.6, p.z - 0.04], 0.03, m.metal));
  }),
  f1: v('Difusor con luz de lluvia', (s, m) => {
    const { p, h, g } = cuerpo(s, m.plastico);
    for (let i = 0; i < 5; i++) g.add(box(0.02, h * 0.6, 0.3, m.plastico, [(i - 2) * p.w * 0.35, p.y0 + h * 0.3, p.z + 0.03]));
    g.add(box(0.16, 0.06, 0.03, luz('#ff2030', 1.6), [0, p.y0 + h * 0.55, p.z - 0.03]));
    return g;
  }),
  acero2: v('Acero con esquinas', (s, m) => {
    const { p, h, g } = cuerpo(s, m.metal);
    g.add(pair((sx) => box(0.16, h * 1.05, 0.26, m.plastico, [sx * (p.w - 0.04), p.y0 + h * 0.5, p.z + 0.09])));
    return g;
  }),
  faldonOscuro: v('Con faldón oscuro', (s, m) => {
    const p = s.parTrasero, h = p.y1 - p.y0;
    return group(box(p.w * 2, h * 0.7, 0.22, m.pintura, [0, p.y1 - h * 0.35, p.z + 0.1]), box(p.w * 2.04, h * 0.35, 0.24, color('#1b1d22', { roughness: 0.35, metalness: 0.3 }), [0, p.y0 + h * 0.17, p.z + 0.1]));
  }),
  rejillas: v('Tres rejillas', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    for (const x of [-0.6, 0, 0.6]) g.add(box(p.w * 0.35, h * 0.35, 0.03, m.rejilla, [x * p.w, p.y0 + h * 0.3, p.z - 0.005]));
    return g;
  }),
};

// ---- Escape ----

/** Tubos de escape bajo el paragolpes (x relativas al semiancho). */
function tubos(nombre, xs, { r = 0.045, mat = 'cromo', ovalo = 1, punta = null, baja = 0 } = {}) {
  return v(nombre, (s, m) => {
    const p = s.parTrasero;
    const M = typeof mat === 'string' ? m[mat] : mat;
    const g = group();
    for (const fx of xs) {
      const x = fx * p.w, y = p.y0 + 0.05, z = p.z + 0.06;
      const t = cyl(r, r * 1.1, 0.26, 10, M, [x, y, z], 'z');
      t.scale.x = ovalo;
      t.rotation.x += baja;
      g.add(t);
      const boca = cyl(r * 0.72, r * 0.72, 0.02, 10, m.rejilla, [x, y - Math.sin(baja) * 0.12, z - 0.125], 'z');
      boca.scale.x = ovalo;
      g.add(boca);
      if (punta) g.add(cyl(r * 1.02, r * 1.02, 0.05, 10, punta, [x, y - Math.sin(baja) * 0.1, z - 0.1], 'z'));
    }
    return g;
  });
}

const escape = {
  titanio: tubos('Titanio', [-0.6, 0.6], { mat: metal('#7f8fd8'), punta: metal('#4a5bd8') }),
  negros: tubos('Negros', [-0.6, 0.6], { mat: color('#141518', { roughness: 0.6 }) }),
  dorados: tubos('Dorados centrados', [-0.1, 0.1], { mat: metal('#e8b830') }),
  ovalados: tubos('Ovalados', [-0.58, 0.58], { ovalo: 1.7 }),
  seis: tubos('Seis tubos', [-0.75, -0.6, -0.45, 0.45, 0.6, 0.75], { r: 0.035 }),
  haciaAbajo: tubos('Hacia el suelo', [-0.55], { baja: 0.35 }),
  quemados: tubos('Punta quemada', [-0.62, 0.62], { punta: metal('#5a4fd0') }),
  gordoLateral: tubos('Uno gordo a un lado', [-0.6], { r: 0.075 }),
  dobleDerecha: tubos('Dos juntos a la derecha', [0.42, 0.62]),
  lateralUnico: v('Salida lateral única', (s, m) => {
    const { radio: R, z: [, zt] } = s.ruedas;
    const z = zt + R * 1.45, y = s.body[2][1].y - 0.08, x = s.ancho * 0.88;
    return group(cyl(0.05, 0.055, 0.26, 10, m.cromo, [x, y, z], 'x'), cyl(0.036, 0.036, 0.02, 10, m.rejilla, [x + 0.13, y, z], 'x'));
  }),
};

// ---- Alerón (s.deck(t): borde de la cola) ----

const aleron = {
  patito: v('Pato pequeño', (s, m) => {
    const d = s.deck(0.85);
    return box(d.w * 2, 0.05, 0.16, m.pintura, [0, d.y + 0.05, d.fin + 0.02], [0.45, 0, 0]);
  }),
  carbono: v('GT de carbono', (s, m) => {
    const a = s.deck(0.55), w = a.w * 2;
    const carbono = color('#1d1f24', { roughness: 0.3, metalness: 0.4 });
    return group(
      box(w, 0.035, 0.32, carbono, [0, a.y + 0.3, a.z - 0.04], [0.12, 0, 0]),
      ...[-1, 1].map((sx) => box(0.05, 0.3, 0.07, carbono, [sx * w * 0.3, a.y + 0.15, a.z])),
      ...[-1, 1].map((sx) => box(0.025, 0.18, 0.38, m.rojo, [sx * w / 2, a.y + 0.3, a.z - 0.04])),
    );
  }),
  tresPisos: v('Tres pisos', (s, m) => {
    const a = s.deck(0.55), w = a.w * 2 * 0.95;
    const g = group(...[-1, 1].map((sx) => box(0.03, 0.5, 0.4, m.pintura, [sx * w / 2, a.y + 0.3, a.z - 0.08])));
    for (let i = 0; i < 3; i++) g.add(box(w, 0.03, 0.22, m.plastico, [0, a.y + 0.18 + i * 0.14, a.z - 0.05 - i * 0.04], [0.12, 0, 0]));
    return g;
  }, { zonas: ['colaAlta'] }),
  dragster: v('Ala de dragster', (s, m) => {
    const a = s.deck(0.6), w = a.w * 2 * 1.05;
    return group(
      box(w, 0.04, 0.42, m.pintura, [0, a.y + 0.85, a.z - 0.2], [0.18, 0, 0]),
      ...[-1, 1].map((sx) => tube([sx * w * 0.3, a.y, a.z], [sx * w * 0.3, a.y + 0.84, a.z - 0.2], 0.025, m.metal)),
      ...[-1, 1].map((sx) => box(0.025, 0.22, 0.5, m.pintura, [sx * w / 2, a.y + 0.86, a.z - 0.2])),
    );
  }, { zonas: ['colaAlta'] }),
  asa: v('Asa en arco', (s, m) => {
    const a = s.deck(0.5), w = a.w * 2 * 0.9;
    const arco = mesh(new THREE.TorusGeometry(w / 2, 0.03, 5, 16, Math.PI), m.pintura, [0, a.y, a.z - 0.05]);
    arco.scale.y = 0.5;
    return group(arco, box(w * 0.6, 0.03, 0.2, m.pintura, [0, a.y + w * 0.25, a.z - 0.05]));
  }),
  luzFreno: v('Con luz de freno', (s, m) => {
    const a = s.deck(0.55), w = a.w * 2 * 0.95;
    return group(
      box(w, 0.04, 0.26, m.pintura, [0, a.y + 0.22, a.z - 0.04], [0.1, 0, 0]),
      ...[-1, 1].map((sx) => box(0.05, 0.22, 0.07, m.plastico, [sx * w * 0.3, a.y + 0.11, a.z])),
      box(w * 0.7, 0.025, 0.02, m.piloto, [0, a.y + 0.2, a.z - 0.17]),
    );
  }),
  curvado: v('Puntas curvadas', (s, m) => {
    const a = s.deck(0.55), w = a.w * 2 * 0.8;
    return group(
      box(w, 0.035, 0.26, m.plastico, [0, a.y + 0.24, a.z - 0.04], [0.1, 0, 0]),
      ...[-1, 1].map((sx) => box(0.25, 0.035, 0.26, m.plastico, [sx * (w / 2 + 0.1), a.y + 0.19, a.z - 0.04], [0.1, 0, sx * 0.45])),
      ...[-1, 1].map((sx) => box(0.05, 0.24, 0.07, m.plastico, [sx * w * 0.3, a.y + 0.12, a.z])),
    );
  }),
  retro: v('Retro con borde cromado', (s, m) => {
    const d = s.deck(0.75);
    return group(box(d.w * 2, 0.06, 0.28, m.pintura, [0, d.y + 0.07, d.fin + 0.05], [0.35, 0, 0]), box(d.w * 2, 0.02, 0.03, m.cromo, [0, d.y + 0.13, d.fin - 0.07]));
  }),
  ballena: v('Cola de ballena', (s, m) => {
    const d = s.deck(0.7);
    return group(
      box(d.w * 2.2, 0.06, 0.5, m.pintura, [0, d.y + 0.12, d.fin + 0.1], [0.25, 0, 0]),
      box(d.w * 2.2, 0.08, 0.06, m.plastico, [0, d.y + 0.2, d.fin - 0.13]),
      box(d.w * 1.2, 0.03, 0.3, m.rejilla, [0, d.y + 0.16, d.fin + 0.1], [0.25, 0, 0]),
    );
  }),
  techoAletas: v('De techo con aletas', (s, m) => {
    const r = s.cab[2][2];
    return group(
      box(r.x * 2, 0.035, 0.28, m.techo, [0, r.y + 0.01, r.z - 0.1], [-0.12, 0, 0]),
      ...[-1, 1].map((sx) => box(0.03, 0.12, 0.3, m.techo, [sx * r.x, r.y - 0.03, r.z - 0.1])),
    );
  }),
  aletaCentral: v('Aleta central', (s, m) => {
    const a = s.deck(0.5);
    return mesh(new THREE.ConeGeometry(0.4, 0.5, 3), m.pintura, [0, a.y + 0.2, a.z - 0.05], [0, Math.PI / 2, 0.3], [0.1, 1, 1]);
  }),
  regulable: v('Regulable de colores', (s, m) => {
    const a = s.deck(0.55), w = a.w * 2;
    const g = group(box(w, 0.035, 0.3, m.plastico, [0, a.y + 0.3, a.z - 0.04], [0.15, 0, 0]));
    for (const sx of [-1, 1]) {
      g.add(box(0.025, 0.2, 0.4, m.accesorio, [sx * w / 2, a.y + 0.3, a.z - 0.04]));
      g.add(box(0.05, 0.3, 0.07, m.plastico, [sx * w * 0.3, a.y + 0.15, a.z]));
      for (let k = 0; k < 3; k++) g.add(cyl(0.012, 0.012, 0.03, 6, m.rejilla, [sx * (w / 2 + 0.015), a.y + 0.25 + k * 0.04, a.z - 0.1], 'x'));
    }
    return g;
  }),
};

// ---- Rueda de repuesto (en el portón) ----

function repuesto(s, m, car, llanta) {
  const c = s.cola;
  const R = car.base.ruedas.radio * 0.92, W = car.base.ruedas.ancho * 0.85;
  const wheel = buildWheel(R, W, m, llanta ?? car.design?.llantas, 'tacos');
  wheel.rotation.y = Math.PI / 2;
  const y = Math.max(c[1].y + R * 0.95, (c[1].y + c[3].y) / 2 + 0.06);
  return { R, W, y, z: c[0].z, wheel };
}
const conLlanta = (nombre, llanta) => v(nombre, (s, m, car) => {
  const { W, y, z, wheel } = repuesto(s, m, car, llanta);
  wheel.position.set(0, y, z - W / 2 - 0.02);
  return group(wheel, box(0.1, 0.1, 0.06, m.metal, [0, y, z - 0.02]));
});
/** Funda de tela con un dibujo encima. */
const funda = (nombre, tela, dibujo) => v(nombre, (s, m, car) => {
  const { R, W, y, z } = repuesto(s, m, car);
  const zc = z - W / 2 - 0.02, cara = zc - W * 0.53;
  const g = group(cyl(R * 1.03, R * 1.03, W * 1.05, 14, tela, [0, y, zc], 'z'), box(0.1, 0.1, 0.06, m.metal, [0, y, z - 0.02]));
  dibujo?.(g, { R, y, z: cara }, m);
  return g;
});

const portaRueda = {
  estrella: conLlanta('Llanta estrella', 'estrella'),
  todoterreno: conLlanta('Llanta todoterreno', 'todoterreno'),
  acero: conLlanta('Llanta de acero', 'acero'),
  artilleria: conLlanta('Llanta de artillería', 'artilleria'),
  dorada: conLlanta('Llanta dorada', 'dorada'),
  gato: conLlanta('Llanta gatuna', 'gato'),
  flor: conLlanta('Llanta flor', 'flor'),
  turbina: conLlanta('Llanta turbina', 'turbina'),
  alambre: conLlanta('Llanta de alambre', 'alambre'),
  malla: conLlanta('Llanta de malla', 'malla'),
  fundaRoja: funda('Funda roja', color('#c8202a', { roughness: 0.9 })),
  fundaNegra: funda('Funda negra con aro', color('#16181c', { roughness: 0.9 }), (g, { R, y, z }, m) => g.add(mesh(new THREE.TorusGeometry(R * 0.6, 0.02, 4, 18), m.cromo, [0, y, z]))),
  fundaHuella: funda('Funda con huella', color('#2b2e35', { roughness: 0.9 }), (g, { R, y, z }) => {
    const b = color('#f4f4f0');
    g.add(cyl(R * 0.28, R * 0.28, 0.01, 10, b, [0, y - R * 0.1, z], 'z'));
    for (const [dx, dy] of [[-0.3, 0.22], [-0.1, 0.36], [0.1, 0.36], [0.3, 0.22]]) g.add(cyl(R * 0.1, R * 0.1, 0.01, 8, b, [dx * R, y + dy * R, z], 'z'));
  }),
  fundaCuadros: funda('Funda a cuadros', color('#f4f4f0', { roughness: 0.9 }), (g, { R, y, z }) => {
    const n = color('#15171c');
    for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) if ((i + j) % 2 === 0 && i * i + j * j <= 5) g.add(box(R * 0.3, R * 0.3, 0.01, n, [i * R * 0.3, y + j * R * 0.3, z]));
  }),
  fundaAmarilla: funda('Funda amarilla', color('#ffc21a', { roughness: 0.9 })),
  doble: v('Dos ruedas', (s, m, car) => {
    const a = repuesto(s, m, car), b = repuesto(s, m, car);
    a.wheel.position.set(0, a.y, a.z - a.W / 2 - 0.02);
    b.wheel.position.set(0, a.y, a.z - a.W * 1.5 - 0.04);
    return group(a.wheel, b.wheel, box(0.1, 0.1, a.W * 2, m.metal, [0, a.y, a.z - a.W]));
  }),
  conLuz: v('Con candado y luz', (s, m, car) => {
    const { R, W, y, z, wheel } = repuesto(s, m, car);
    wheel.position.set(0, y, z - W / 2 - 0.02);
    return group(wheel, box(0.1, 0.1, 0.06, m.metal, [0, y, z - 0.02]), box(0.06, 0.08, 0.04, m.cromo, [0, y, z - W - 0.04]), box(0.3, 0.05, 0.05, m.piloto, [0, y + R + 0.05, z - W / 2]));
  }),
};

// ---- Accesorio trasero (portón y enganche) ----

/** Cara del portón: z, alturas y semiancho. */
function porton(s) {
  const c = s.cola, r = s.cab[s.cab.length - 1];
  const y0 = c[1].y + 0.12;
  return { z: Math.min(c[2].z, r[2].z) - 0.04, y0, y1: Math.max(y0 + 0.45, s.cab[2][2].y - 0.25), w: c[1].x };
}
/** Enganche: barra desde el paragolpes y punto de apoyo detrás. */
function enganche(s, m, largo = 0.3) {
  const p = s.parTrasero;
  return { p, y: p.y0 + 0.1, z: p.z - largo, base: box(0.06, 0.06, largo, m.metal, [0, p.y0 + 0.05, p.z - largo / 2 + 0.03]) };
}

const accesorioTrasero = {
  pala: v('Pala', (s, m) => {
    const d = porton(s);
    return group(tube([d.w * 0.3, d.y0, d.z], [d.w * 0.3, d.y1, d.z], 0.02, color('#a8844f')), box(0.2, 0.26, 0.02, m.metal, [d.w * 0.3, d.y0 - 0.02, d.z]));
  }, { zonas: ['porton'] }),
  rescate: v('Hacha y pala', (s, m) => {
    const d = porton(s), madera = color('#a8844f');
    return group(
      tube([-d.w * 0.3, d.y0, d.z], [-d.w * 0.3, d.y1, d.z], 0.02, madera), box(0.2, 0.26, 0.02, m.metal, [-d.w * 0.3, d.y0 - 0.02, d.z]),
      tube([d.w * 0.3, d.y0, d.z], [d.w * 0.3, d.y1, d.z], 0.02, madera), box(0.2, 0.12, 0.02, m.rojo, [d.w * 0.3 + 0.08, d.y1 - 0.05, d.z]),
    );
  }, { zonas: ['porton'] }),
  bidon: v('Bidón en el portón', (s, m) => {
    const d = porton(s), y = (d.y0 + d.y1) / 2;
    return group(box(0.32, 0.42, 0.14, m.rojo, [0, y, d.z - 0.06]), box(0.36, 0.04, 0.16, m.metal, [0, y - 0.15, d.z - 0.05]), box(0.06, 0.06, 0.05, m.plastico, [0.1, y + 0.24, d.z - 0.06]));
  }, { zonas: ['porton'] }),
  nevera: v('Nevera en el enganche', (s, m) => {
    const e = enganche(s, m);
    return group(e.base, box(0.7, 0.04, 0.42, m.metal, [0, e.y, e.z]), box(0.6, 0.36, 0.36, color('#2f80ff'), [0, e.y + 0.2, e.z]), box(0.62, 0.06, 0.38, color('#f4f4f0'), [0, e.y + 0.4, e.z]));
  }, { zonas: ['porton'] }),
  esquis: v('Esquís', (s) => {
    const d = porton(s);
    const g = group();
    for (const [x, c] of [[-0.12, '#ff3b8d'], [-0.04, '#ff3b8d'], [0.06, '#22a7ff'], [0.14, '#22a7ff']]) g.add(box(0.07, d.y1 - d.y0 + 0.4, 0.02, color(c), [x, (d.y0 + d.y1) / 2 + 0.1, d.z - 0.02]));
    return g;
  }, { zonas: ['porton'] }),
  bolsa: v('Bolsa de lona', (s, m) => {
    const d = porton(s), y = (d.y0 + d.y1) / 2;
    return group(box(d.w * 1.1, 0.4, 0.16, m.tela, [0, y, d.z - 0.07]), box(d.w * 1.1, 0.03, 0.17, m.plastico, [0, y + 0.1, d.z - 0.07]));
  }, { zonas: ['porton'] }),
  escaleraTumbada: v('Escalera tumbada', (s, m) => {
    const d = porton(s), y = (d.y0 + d.y1) / 2, W = d.w * 1.6;
    const g = group(...[-0.12, 0.12].map((dy) => tube([-W / 2, y + dy, d.z], [W / 2, y + dy, d.z], 0.016, m.metal)));
    for (let x = -W / 2 + 0.1; x < W / 2; x += 0.16) g.add(tube([x, y - 0.12, d.z], [x, y + 0.12, d.z], 0.012, m.metal));
    return g;
  }, { zonas: ['porton'] }),
  cesta: v('Cesta de enganche', (s, m) => {
    const e = enganche(s, m, 0.35);
    const g = group(e.base, box(1.0, 0.03, 0.42, m.metal, [0, e.y, e.z]));
    for (const sx of [-1, 1]) g.add(box(0.02, 0.12, 0.42, m.metal, [sx * 0.5, e.y + 0.06, e.z]));
    g.add(box(1.0, 0.12, 0.02, m.metal, [0, e.y + 0.06, e.z - 0.21]));
    g.add(box(0.4, 0.16, 0.3, m.tela, [-0.2, e.y + 0.09, e.z]), box(0.3, 0.12, 0.25, m.accesorio, [0.25, e.y + 0.07, e.z]));
    return g;
  }, { zonas: ['porton'] }),
  portamotos: v('Moto en el enganche', (s, m) => {
    const e = enganche(s, m, 0.35);
    const g = group(e.base, box(1.3, 0.03, 0.2, m.metal, [0, e.y, e.z]));
    for (const x of [-0.42, 0.42]) g.add(mesh(new THREE.TorusGeometry(0.17, 0.05, 5, 12), m.neumatico, [x, e.y + 0.19, e.z]));
    g.add(box(0.6, 0.14, 0.14, m.rojo, [0, e.y + 0.38, e.z]), box(0.3, 0.06, 0.12, m.plastico, [-0.12, e.y + 0.48, e.z]));
    g.add(tube([0.3, e.y + 0.4, e.z], [0.42, e.y + 0.19, e.z], 0.02, m.metal), tube([0.3, e.y + 0.4, e.z], [0.36, e.y + 0.62, e.z], 0.015, m.metal));
    return g;
  }, { zonas: ['porton'] }),
  luzEnganche: v('Barra de luces en el enganche', (s, m) => {
    const e = enganche(s, m, 0.2);
    return group(e.base, box(1.2, 0.08, 0.06, m.plastico, [0, e.y + 0.02, e.z]), ...[-1, 1].map((sx) => box(0.2, 0.05, 0.02, m.piloto, [sx * 0.45, e.y + 0.02, e.z - 0.035])), box(0.2, 0.05, 0.02, m.intermitente, [0, e.y + 0.02, e.z - 0.035]));
  }, { zonas: ['porton'] }),
  surf: v('Tabla de surf de pie', (s, m) => {
    const d = porton(s);
    const bt = box(0.5, d.y1 - d.y0 + 0.6, 0.05, m.franja, [0, (d.y0 + d.y1) / 2 + 0.15, d.z - 0.04]);
    return group(bt, box(0.03, d.y1 - d.y0 + 0.4, 0.06, m.accesorio, [0, (d.y0 + d.y1) / 2 + 0.15, d.z - 0.045]));
  }, { zonas: ['porton'] }),
  remolque: v('Remolque pequeño', (s, m) => {
    const e = enganche(s, m, 0.5);
    const R = 0.22, z = e.z - 0.75;
    const g = group(e.base, tube([0, e.y, e.z + 0.1], [0, e.y + 0.05, z + 0.4], 0.03, m.metal));
    g.add(box(1.1, 0.4, 0.9, m.pintura, [0, R + 0.28, z]), box(1.12, 0.03, 0.92, m.plastico, [0, R + 0.08, z]));
    for (const sx of [-1, 1]) {
      g.add(cyl(R, R, 0.14, 12, m.neumatico, [sx * 0.6, R - 0.0, z], 'x'));
      g.add(cyl(R * 0.5, R * 0.5, 0.15, 10, m.llanta, [sx * 0.6, R, z], 'x'));
      g.add(box(0.2, 0.05, 0.4, m.plastico, [sx * 0.6, R * 2 + 0.03, z]));
    }
    g.add(pair((sx) => box(0.14, 0.05, 0.02, m.piloto, [sx * 0.4, R + 0.2, z - 0.46])));
    return g;
  }, { zonas: ['porton'] }),
  extintor: v('Extintor', (s, m) => {
    const d = porton(s), y = (d.y0 + d.y1) / 2;
    return group(cyl(0.07, 0.07, 0.36, 10, m.rojo, [d.w * 0.5, y, d.z - 0.07]), cyl(0.03, 0.04, 0.06, 6, m.plastico, [d.w * 0.5, y + 0.21, d.z - 0.07]), box(0.18, 0.03, 0.03, m.metal, [d.w * 0.5, y, d.z - 0.01]));
  }, { zonas: ['porton'] }),
  botiquin: v('Botiquín', (s) => {
    const d = porton(s), y = (d.y0 + d.y1) / 2, rojo = color('#d21f26');
    return group(box(0.4, 0.3, 0.12, color('#f4f4f0'), [0, y, d.z - 0.06]), box(0.18, 0.05, 0.01, rojo, [0, y, d.z - 0.125]), box(0.05, 0.18, 0.01, rojo, [0, y, d.z - 0.125]));
  }, { zonas: ['porton'] }),
  kayak: v('Kayak de pie', (s, m) => {
    const d = porton(s);
    const k = mesh(new THREE.SphereGeometry(0.5, 8, 4), m.accesorio, [-d.w * 0.4, (d.y0 + d.y1) / 2 + 0.3, d.z - 0.12]);
    k.scale.set(0.45, (d.y1 - d.y0) + 1.0, 0.2);
    return group(k, ...[d.y0 + 0.05, d.y1 - 0.05].map((y) => box(0.6, 0.03, 0.05, m.plastico, [-d.w * 0.4, y, d.z - 0.03])));
  }, { zonas: ['porton'] }),
};

// ---- Caja del pickup ----

/** Medidas de la caja: alto del borde, suelo, ancho y de dónde a dónde va. */
function caja(car) {
  const l = car.byId.cajaLateral.verts, f = car.byId.cajaFrontal.verts;
  const z0 = f[0][0].z, z1 = car.byId.porton.verts[1][0].z;
  return { top: l[0][2].y, suelo: l[0][0].y, W: l[0][0].x * 2, z0, z1, L: z0 - z1, zc: (z0 + z1) / 2 };
}
/** Cosas repartidas en filas dentro de la caja. */
function filas(c, nx, nz, hacer) {
  const g = group();
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    g.add(hacer(-c.W / 2 + (c.W * (i + 0.5)) / nx, c.z1 + 0.1 + ((c.L - 0.2) * (j + 0.5)) / nz, i, j));
  }
  return g;
}

const cajaExtra = {
  lonaRoja: v('Lona roja', (s, m, car) => { const c = caja(car); return box(c.W, 0.03, c.L, color('#b8282e', { roughness: 0.95 }), [0, c.top + 0.005, c.zc]); }),
  arcos: v('Lona con arcos', (s, m, car) => {
    const c = caja(car);
    return group(box(c.W, 0.45, c.L * 0.9, m.tela, [0, c.top + 0.2, c.zc]), ...[-0.4, 0, 0.4].map((t) => box(c.W + 0.02, 0.47, 0.03, m.plastico, [0, c.top + 0.2, c.zc + t * c.L])));
  }),
  persiana: v('Persiana', (s, m, car) => {
    const c = caja(car);
    const g = group();
    for (let i = 0; i < 12; i++) g.add(box(c.W, 0.025, c.L / 12 - 0.005, m.plastico, [0, c.top + 0.01, c.z1 + (c.L * (i + 0.5)) / 12]));
    return g;
  }),
  hardtop: v('Techo rígido', (s, m, car) => {
    const c = caja(car), h = Math.max(0.3, s.cab[2][2].y - c.top);
    return group(box(c.W, h, c.L, m.techo, [0, c.top + h / 2, c.zc]), ...[-1, 1].map((sx) => box(0.02, h * 0.55, c.L * 0.7, m.cristal, [sx * (c.W / 2 + 0.005), c.top + h * 0.55, c.zc])), box(c.W * 0.8, h * 0.55, 0.02, m.cristal, [0, c.top + h * 0.55, c.z1 - 0.005]));
  }),
  jaula: v('Jaula', (s, m, car) => {
    const c = caja(car), h = 0.5;
    const g = group();
    for (const sx of [-1, 1]) {
      g.add(tube([sx * c.W / 2, c.top + h, c.z1], [sx * c.W / 2, c.top + h, c.z0], 0.02, m.metal));
      for (let t = 0; t <= 4; t++) g.add(tube([sx * c.W / 2, c.top, c.z1 + (c.L * t) / 4], [sx * c.W / 2, c.top + h, c.z1 + (c.L * t) / 4], 0.015, m.metal));
    }
    g.add(tube([-c.W / 2, c.top + h, c.z1], [c.W / 2, c.top + h, c.z1], 0.02, m.metal), tube([-c.W / 2, c.top + h, c.z0], [c.W / 2, c.top + h, c.z0], 0.02, m.metal));
    return g;
  }),
  lena: v('Leña', (s, m, car) => {
    const c = caja(car), madera = color('#8a5a32'), corte = color('#d8b27a');
    return filas(c, 5, 1, (x) => group(...[0, 1, 2].map((k) => group(cyl(0.08, 0.08, c.L * 0.85, 7, madera, [x + (k - 1) * 0.04, c.suelo + 0.1 + k * 0.14, c.zc], 'z'), cyl(0.07, 0.07, c.L * 0.86, 7, corte, [x + (k - 1) * 0.04, c.suelo + 0.1 + k * 0.14, c.zc], 'z')))));
  }),
  heno: v('Balas de paja', (s, m, car) => {
    const c = caja(car), paja = color('#e3c26a', { roughness: 0.95 });
    return filas(c, 2, 2, (x, z, i, j) => box(c.W / 2 - 0.05, 0.4, c.L / 2 - 0.1, paja, [x, c.suelo + 0.2 + ((i + j) % 2) * 0.4, z]));
  }),
  sandias: v('Sandías', (s, m, car) => {
    const c = caja(car), verde = color('#2f7a3a');
    return filas(c, 3, 3, (x, z, i, j) => mesh(new THREE.IcosahedronGeometry(0.18, 1), verde, [x, c.suelo + 0.18 + ((i + j) % 2) * 0.1, z], null, [1, 0.85, 1.25]));
  }),
  barriles: v('Barriles', (s, m, car) => {
    const c = caja(car);
    return filas(c, 2, 2, (x, z, i, j) => group(cyl(0.2, 0.2, 0.55, 10, color(['#2f6fe4', '#d21f26'][(i + j) % 2]), [x, c.suelo + 0.28, z]), cyl(0.205, 0.205, 0.03, 10, m.metal, [x, c.suelo + 0.4, z])));
  }),
  cajones: v('Cajones de madera', (s, m, car) => {
    const c = caja(car), madera = color('#b98b55');
    return filas(c, 2, 2, (x, z, i, j) => group(box(0.42, 0.32, 0.42, madera, [x, c.suelo + 0.16 + (i === j ? 0.32 : 0), z]), box(0.44, 0.04, 0.44, color('#8a6238'), [x, c.suelo + 0.2 + (i === j ? 0.32 : 0), z])));
  }),
  piscina: v('Piscina', (s, m, car) => {
    const c = caja(car);
    return group(box(c.W - 0.06, 0.02, c.L - 0.1, color('#3fc6ff', { roughness: 0.15, transparent: true, opacity: 0.85 }), [0, c.top - 0.06, c.zc]), mesh(new THREE.TorusGeometry(0.16, 0.06, 5, 10), color('#ff5ea8'), [c.W * 0.2, c.top - 0.03, c.zc], [Math.PI / 2, 0, 0]));
  }),
  barca: v('Barca', (s, m, car) => {
    const c = caja(car);
    const b = mesh(new THREE.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), color('#f4f4f0'), [0, c.top + 0.35, c.zc], [Math.PI, 0, 0]);
    b.scale.set(c.W * 0.9, 0.5, c.L * 1.4);
    return group(b, box(c.W * 0.85, 0.03, 0.04, color('#2f6fe4'), [0, c.top + 0.3, c.zc]));
  }),
  generador: v('Generador', (s, m, car) => {
    const c = caja(car);
    return group(box(0.6, 0.45, 0.45, m.accesorio, [0, c.suelo + 0.23, c.zc]), box(0.62, 0.04, 0.47, m.plastico, [0, c.suelo + 0.47, c.zc]), cyl(0.06, 0.06, 0.1, 8, m.cromo, [0.2, c.suelo + 0.25, c.zc - 0.25], 'z'), tube([-0.25, c.suelo + 0.45, c.zc], [-0.25, c.suelo + 0.7, c.zc], 0.012, m.plastico, 4));
  }),
  neumaticos: v('Neumáticos', (s, m, car) => {
    const c = caja(car);
    return filas(c, 2, 1, (x) => group(...[0, 1, 2].map((k) => cyl(0.26, 0.26, 0.16, 12, m.neumatico, [x, c.suelo + 0.08 + k * 0.17, c.zc]))));
  }),
  arbol: v('Árbol de Navidad', (s, m, car) => {
    const c = caja(car), verde = color('#2f7a3a');
    const g = group(cone3(verde, c));
    const bolas = ['#ff3b3b', '#ffd21a', '#2f8bff', '#f4f4f0'];
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, h = 0.1 + (i / 10) * 0.6, rr = 0.38 * (1 - h / 0.85);
      g.add(mesh(new THREE.IcosahedronGeometry(0.035, 0), luz(bolas[i % 4], 0.8), [Math.cos(a) * rr, c.top + h, c.zc + Math.sin(a) * rr]));
    }
    g.add(mesh(new THREE.OctahedronGeometry(0.07), luz('#ffd21a', 1.4), [0, c.top + 0.92, c.zc]));
    return g;
  }),
};
function cone3(mat, c) {
  return group(...[[0.42, 0.45, 0.2], [0.33, 0.4, 0.45], [0.22, 0.35, 0.68]].map(([r, h, y]) => mesh(new THREE.ConeGeometry(r, h, 7), mat, [0, c.top + y, c.zc])));
}

export default { paragolpesTrasero, escape, aleron, portaRueda, accesorioTrasero, caja: cajaExtra };
