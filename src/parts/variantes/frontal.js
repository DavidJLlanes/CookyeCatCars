import { THREE, box, cyl, tube, pair, segBox, capPoint, topSurface, color, luz, metal, mesh, group, rect, ambos, v } from './kit.js';

// Variantes extra del frontal: paragolpes, parrilla, faros, capó, luces y ganchos.

// ---- Paragolpes delantero (sustituye al de serie) ----

/** Cuerpo del paragolpes: caja del tamaño del de serie, del material dado. */
function cuerpo(s, mat, { alto = 1, fondo = 0.22 } = {}) {
  const p = s.parDelantero;
  const h = (p.y1 - p.y0) * alto;
  return { p, h, g: group(box(p.w * 2, h, fondo, mat, [0, p.y0 + h / 2, p.z - fondo / 2 + 0.01])) };
}

const paragolpesDelantero = {
  liso: v('Liso con filo negro', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 2 + 0.01, 0.025, 0.05, m.plastico, [0, p.y0 + h * 0.3, p.z]));
    return g;
  }),
  calandra: v('Boca ancha', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 1.6, h * 0.55, 0.03, m.rejilla, [0, p.y0 + h * 0.4, p.z + 0.01]));
    return g;
  }),
  tresTomas: v('Tres tomas de aire', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    for (const x of [-0.62, 0, 0.62]) g.add(box(p.w * (x ? 0.42 : 0.5), h * 0.45, 0.03, m.rejilla, [x * p.w, p.y0 + h * 0.4, p.z + 0.01]));
    return g;
  }),
  canards: v('Con aletas (canards)', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(pair((sx) => box(0.2, 0.02, 0.14, m.plastico, [sx * p.w * 0.95, p.y0 + h * 0.75, p.z - 0.02], [0, sx * 0.3, sx * -0.25])));
    g.add(pair((sx) => box(0.16, 0.02, 0.12, m.plastico, [sx * p.w * 0.95, p.y0 + h * 0.45, p.z - 0.02], [0, sx * 0.3, sx * -0.25])));
    g.add(box(p.w * 1.2, h * 0.3, 0.03, m.rejilla, [0, p.y0 + h * 0.35, p.z + 0.01]));
    return g;
  }),
  carreras: v('Negro con cinta de remolque', (s, m) => {
    const { p, h, g } = cuerpo(s, m.plastico);
    g.add(box(0.06, 0.16, 0.02, m.rojo, [p.w * 0.6, p.y0 + h * 0.4, p.z + 0.02]));
    g.add(box(p.w * 0.9, h * 0.35, 0.03, m.rejilla, [-p.w * 0.1, p.y0 + h * 0.45, p.z + 0.01]));
    return g;
  }),
  americano: v('Cromado americano', (s, m) => {
    const { p, h, g } = cuerpo(s, m.cromo, { alto: 0.75 });
    g.add(box(p.w * 2 + 0.02, h * 0.2, 0.04, m.plastico, [0, p.y0 + h * 0.5, p.z + 0.01]));
    g.add(pair((sx) => mesh(new THREE.ConeGeometry(0.06, 0.18, 8), m.cromo, [sx * p.w * 0.4, p.y0 + h * 0.6, p.z + 0.08], [Math.PI / 2, 0, 0])));
    return g;
  }),
  barraLed: v('Con barra de LED', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 1.5, 0.06, 0.05, m.plastico, [0, p.y0 + h * 0.35, p.z + 0.02]));
    g.add(box(p.w * 1.45, 0.035, 0.02, m.faro, [0, p.y0 + h * 0.35, p.z + 0.045]));
    return g;
  }),
  bicolor: v('Bicolor', (s, m) => {
    const p = s.parDelantero, h = p.y1 - p.y0, zc = p.z - 0.1;
    return group(
      box(p.w * 2, h * 0.55, 0.22, m.pintura, [0, p.y1 - h * 0.275, zc]),
      box(p.w * 2, h * 0.45, 0.22, m.plastico, [0, p.y0 + h * 0.225, zc]),
      box(p.w * 0.8, h * 0.25, 0.03, m.rejilla, [0, p.y0 + h * 0.25, p.z + 0.01]),
    );
  }),
  panal: v('Con panal', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) {
      g.add(box(p.w * 0.14, h * 0.16, 0.03, m.rejilla, [(-4 + c + (r % 2) * 0.5) * p.w * 0.17, p.y0 + h * (0.28 + r * 0.22), p.z + 0.01]));
    }
    return g;
  }),
  antinieblaRedondos: v('Con antiniebla redondos', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(pair((sx) => cyl(0.07, 0.07, 0.04, 10, m.plastico, [sx * p.w * 0.7, p.y0 + h * 0.45, p.z + 0.01], 'z')));
    g.add(pair((sx) => cyl(0.055, 0.055, 0.02, 10, m.faro, [sx * p.w * 0.7, p.y0 + h * 0.45, p.z + 0.035], 'z')));
    g.add(box(p.w * 0.8, h * 0.3, 0.03, m.rejilla, [0, p.y0 + h * 0.4, p.z + 0.01]));
    return g;
  }),
  recortado: v('Recortado de baja', (s, m) => {
    const p = s.parDelantero, h = p.y1 - p.y0;
    return group(
      box(p.w * 1.6, h * 0.6, 0.2, m.plastico, [0, p.y1 - h * 0.3, p.z - 0.1]),
      box(p.w * 1.3, 0.03, 0.5, m.metal, [0, p.y0, p.z - 0.2], [-0.15, 0, 0]),
    );
  }),
  splitter: v('Splitter de competición', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 2 + 0.2, 0.03, 0.45, m.plastico, [0, p.y0 - 0.02, p.z + 0.05]));
    g.add(pair((sx) => tube([sx * p.w * 0.5, p.y0 - 0.02, p.z + 0.22], [sx * p.w * 0.5, p.y0 + h * 0.6, p.z], 0.012, m.metal, 4)));
    return g;
  }),
  gt: v('GT con aletas verticales', (s, m) => {
    const { p, h, g } = cuerpo(s, m.pintura);
    g.add(box(p.w * 2 + 0.06, 0.03, 0.3, m.plastico, [0, p.y0 - 0.01, p.z + 0.02]));
    for (const x of [-0.6, -0.2, 0.2, 0.6]) g.add(box(0.02, h * 0.5, 0.12, m.plastico, [x * p.w, p.y0 + h * 0.3, p.z + 0.02]));
    g.add(box(p.w * 1.4, 0.025, 0.02, m.rojo, [0, p.y0 + h * 0.62, p.z + 0.012]));
    return g;
  }),
};

// ---- Parrilla (sobre la zona de la rejilla) ----

const rejilla = (car) => rect(car, 'rejilla', 'delante', false, 0.025);

const parrilla = {
  cruzada: v('En cruz', (s, m, car) => {
    const { P } = rejilla(car);
    return group(segBox(P(0, 0), P(1, 1), 0.03, 0.03, m.cromo), segBox(P(1, 0), P(0, 1), 0.03, 0.03, m.cromo));
  }),
  rinones: v('Doble riñón', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (const [a, b] of [[0.04, 0.46], [0.54, 0.96]]) {
      const c = [P(a, 0.05), P(b, 0.05), P(b, 0.95), P(a, 0.95)];
      for (let i = 0; i < 4; i++) g.add(segBox(c[i], c[(i + 1) % 4], 0.035, 0.035, m.cromo));
      for (let k = 1; k < 4; k++) g.add(segBox(P(a + ((b - a) * k) / 4, 0.1), P(a + ((b - a) * k) / 4, 0.9), 0.015, 0.015, m.cromo));
    }
    return g;
  }),
  cuadros: v('Cuadros de carreras', (s, m, car) => {
    const { P, w, h } = rejilla(car);
    const g = group();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
      g.add(box(w / 6, h / 3, 0.02, (r + c) % 2 ? m.franja : m.rejilla, P((c + 0.5) / 6, (r + 0.5) / 3)));
    }
    return g;
  }),
  diamantes: v('Diamantes', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
      g.add(mesh(new THREE.OctahedronGeometry(0.03), m.cromo, P((c + 0.5 + (r % 2) * 0.5) / 7.5, (r + 0.5) / 3), null, [1, 1, 0.4]));
    }
    return g;
  }),
  puntos: v('Puntos', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) g.add(cyl(0.014, 0.014, 0.02, 6, m.cromo, P((c + 0.5) / 9, (r + 0.5) / 4), 'z'));
    return g;
  }),
  barra: v('Barra central', (s, m, car) => {
    const { P } = rejilla(car);
    return group(segBox(P(-0.05, 0.5), P(1.05, 0.5), 0.04, 0.06, m.cromo), cyl(0.05, 0.05, 0.03, 10, m.cromo, P(0.5, 0.5), 'z'));
  }),
  emblema: v('Emblema gatuno', (s, m, car) => {
    const { P } = rejilla(car);
    const [x, y, z] = P(0.5, 0.5);
    return group(
      cyl(0.07, 0.07, 0.03, 12, m.cromo, [x, y, z + 0.01], 'z'),
      mesh(new THREE.ConeGeometry(0.03, 0.06, 4), m.cromo, [x - 0.04, y + 0.075, z + 0.01]),
      mesh(new THREE.ConeGeometry(0.03, 0.06, 4), m.cromo, [x + 0.04, y + 0.075, z + 0.01]),
    );
  }),
  marcoPintado: v('Marco del color', (s, m, car) => {
    const { P } = rejilla(car);
    const c = [P(0, 0), P(1, 0), P(1, 1), P(0, 1)];
    const g = group();
    for (let i = 0; i < 4; i++) g.add(segBox(c[i], c[(i + 1) % 4], 0.05, 0.05, m.pintura));
    return g;
  }),
  cerrada: v('Cerrada (eléctrico)', (s, m, car) => {
    const { c, w, h, P } = rejilla(car);
    return group(box(w, h, 0.02, m.pintura, c), box(w * 0.7, 0.012, 0.025, luz('#3fb7ff', 1.2), P(0.5, 0.2)));
  }),
  barrotes: v('Barrotes gruesos', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (let i = 0; i < 4; i++) g.add(segBox(P((i + 0.5) / 4, 0.02), P((i + 0.5) / 4, 0.98), 0.07, 0.04, m.pintura));
    return g;
  }),
  lineaRoja: v('Lamas con línea roja', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (let i = 0; i < 3; i++) g.add(segBox(P(0, (i + 0.5) / 3), P(1, (i + 0.5) / 3), 0.025, 0.03, m.plastico));
    g.add(segBox(P(0, 0.03), P(1, 0.03), 0.02, 0.015, m.rojo));
    return g;
  }),
  escalonada: v('Escalonada', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (let i = 0; i < 4; i++) { const k = 0.08 * i; g.add(segBox(P(k, (i + 0.5) / 4), P(1 - k, (i + 0.5) / 4), 0.03, 0.035, m.cromo)); }
    return g;
  }),
  persiana: v('Persiana fina', (s, m, car) => {
    const { P } = rejilla(car);
    const g = group();
    for (let i = 0; i < 10; i++) g.add(segBox(P(0, (i + 0.5) / 10), P(1, (i + 0.5) / 10), 0.015, 0.012, m.plastico));
    return g;
  }),
  dorada: v('Malla dorada', (s, m, car) => {
    const { P } = rejilla(car);
    const oro = metal('#e8b830');
    const g = group();
    for (let i = 0; i <= 4; i++) g.add(segBox(P(0, i / 4), P(1, i / 4), 0.014, 0.014, oro));
    for (let i = 0; i <= 8; i++) g.add(segBox(P(i / 8, 0), P(i / 8, 1), 0.014, 0.014, oro));
    return g;
  }),
  tresAros: v('Tres aros', (s, m, car) => {
    const { P, h } = rejilla(car);
    const g = group();
    for (const u of [0.2, 0.5, 0.8]) g.add(mesh(new THREE.TorusGeometry(Math.min(0.08, h * 0.35), 0.012, 4, 14), m.cromo, P(u, 0.5)));
    return g;
  }),
};

// ---- Faros (sobre la zona de los faros) ----

/** Faro: algo dibujado sobre cada uno de los dos faros. */
const faro = (nombre, hacer) => v(nombre, (s, m, car) => ambos(car, 'faro', 'delante', (r, sx) => hacer(r, m, sx), 0.04));

const faros = {
  redondosDobles: faro('Dos redondos', ({ P, h }, m) => {
    const R = Math.min(0.07, h * 0.4);
    return group(...[0.28, 0.72].flatMap((u) => [cyl(R * 1.15, R * 1.15, 0.03, 10, m.cromo, P(u, 0.5), 'z'), cyl(R, R, 0.04, 10, m.faro, P(u, 0.5), 'z')]));
  }),
  redondo: faro('Uno redondo grande', ({ c, w, h }, m) => {
    const R = Math.min(w, h) * 0.55;
    return group(cyl(R * 1.12, R * 1.12, 0.03, 12, m.cromo, c, 'z'), cyl(R, R, 0.045, 12, m.faro, c, 'z'));
  }),
  cuadrados: faro('Cuadrados dobles', ({ P, w, h }, m) => group(
    box(w * 0.42, h * 0.8, 0.04, m.faro, P(0.25, 0.5)), box(w * 0.42, h * 0.8, 0.04, m.faro, P(0.75, 0.5)),
    box(w * 1.05, h * 1.05, 0.02, m.plastico, P(0.5, 0.5)),
  )),
  ojosAngel: faro('Ojos de ángel', ({ P, h }, m) => {
    const R = Math.min(0.065, h * 0.38);
    return group(...[0.28, 0.72].flatMap((u) => [mesh(new THREE.TorusGeometry(R, 0.012, 4, 16), luz('#e8f4ff', 1.6), P(u, 0.5)), cyl(R * 0.6, R * 0.6, 0.03, 10, m.cromo, P(u, 0.5), 'z')]));
  }),
  proyector: faro('Proyector', ({ c, w, h }, m) => {
    const R = Math.min(w, h) * 0.35;
    return group(box(w, h, 0.02, m.plastico, c), cyl(R, R, 0.05, 12, m.cromo, c, 'z'), cyl(R * 0.7, R * 0.7, 0.06, 12, luz('#f4f8ff', 1.3), c, 'z'));
  }),
  viseras: faro('Viseras', ({ P, w }, m) => box(w * 1.1, 0.03, 0.1, m.pintura, P(0.5, 1.05), [0.35, 0, 0])),
  escamoteables: faro('Escamoteables abiertos', ({ P, w, h }, m) => {
    const [x, y, z] = P(0.5, 1);
    return group(box(w, h * 0.9, 0.12, m.pintura, [x, y + h * 0.4, z - 0.08]), box(w * 0.85, h * 0.7, 0.02, m.faro, [x, y + h * 0.4, z - 0.015]));
  }),
  ledVertical: faro('LED vertical', ({ c, w, h, P }, m) => group(box(w, h, 0.02, m.plastico, c), segBox(P(0.08, 0.05), P(0.08, 0.95), 0.03, 0.035, luz('#ffffff', 1.5)), box(w * 0.5, h * 0.35, 0.03, m.faro, P(0.6, 0.5)))),
  ledDoble: faro('Doble tira LED', ({ c, w, h, P }, m) => group(box(w, h, 0.02, m.plastico, c), segBox(P(0.05, 0.82), P(0.95, 0.72), 0.02, 0.03, luz('#ffffff', 1.5)), segBox(P(0.05, 0.2), P(0.95, 0.2), 0.02, 0.03, luz('#ffffff', 1.5)))),
  intermitente: faro('Con intermitente ámbar', ({ P, w, h }, m) => box(w * 0.25, h * 0.8, 0.04, m.intermitente, P(-0.15, 0.5))),
  ahumados: faro('Ahumados', ({ c, w, h }) => box(w * 1.04, h * 1.04, 0.02, color('#1a1d24', { roughness: 0.15, metalness: 0.3, transparent: true, opacity: 0.75 }), c)),
  amarillos: faro('Amarillos', ({ c, w, h }) => box(w * 0.98, h * 0.98, 0.02, luz('#ffcf2e', 1.1), c)),
  xenon: faro('Xenón azulado', ({ c, w, h }) => box(w * 0.98, h * 0.98, 0.02, luz('#bfe0ff', 1.6), c)),
  marcoCromo: faro('Marco cromado', ({ P }, m) => {
    const c = [P(-0.05, -0.08), P(1.05, -0.08), P(1.05, 1.08), P(-0.05, 1.08)];
    const g = group();
    for (let i = 0; i < 4; i++) g.add(segBox(c[i], c[(i + 1) % 4], 0.025, 0.025, m.cromo));
    return g;
  }),
  pestanas: faro('Pestañas', ({ P }, m, sx) => {
    const g = group();
    for (let i = 0; i < 5; i++) {
      const [x, y, z] = P(0.1 + i * 0.2, 1.02);
      g.add(box(0.012, 0.07, 0.012, color('#121316'), [x, y + 0.03, z + 0.01], [0.3, 0, sx * (i - 2) * 0.15]));
    }
    return g;
  }),
  cuatroPuntos: faro('Cuatro puntos LED', ({ c, w, P, h }, m) => {
    const g = group(box(w, h, 0.02, m.plastico, c));
    for (const u of [0.25, 0.75]) for (const t of [0.28, 0.72]) g.add(box(h * 0.28, h * 0.28, 0.03, luz('#ffffff', 1.4), P(u, t)));
    return g;
  }),
};

// ---- Capó ----

/** Centro del capó y su inclinación (de la punta al parabrisas). */
function capoDe(s, t = 0.5) {
  const a = s.lerp(s.body, 0, 1, 4, 0.4), b = s.cab[0][0];
  const z = a.z + (b.z - a.z) * t, y = a.y + (b.y - a.y) * t;
  return { z, y, L: a.z - b.z, ang: Math.atan2(b.y - a.y, a.z - b.z), w: s.frente[3].x };
}
/** Altura del capó en (x, z). */
const yCapo = (car, s, x, z) => topSurface(car, x, z) ?? capoDe(s).y;

const capo = {
  tomaDoble: v('Dos tomas', (s, m, car) => {
    const c = capoDe(s, 0.55);
    return pair((sx) => {
      const x = sx * c.w * 0.4, y = yCapo(car, s, x, c.z);
      return group(box(0.24, 0.07, 0.36, m.pintura, [x, y + 0.03, c.z]), box(0.18, 0.045, 0.02, m.rejilla, [x, y + 0.04, c.z + 0.18]));
    });
  }),
  naca: v('Tomas NACA', (s, m, car) => {
    const c = capoDe(s, 0.45);
    return pair((sx) => {
      const x = sx * c.w * 0.35, y = yCapo(car, s, x, c.z);
      return mesh(new THREE.CylinderGeometry(0.06, 0.12, 0.3, 4, 1), m.rejilla, [x, y + 0.008, c.z], [Math.PI / 2 - c.ang, Math.PI / 4, 0], [1, 1, 0.1]);
    });
  }),
  nervios: v('Nervios laterales', (s, m, car) => {
    const c = capoDe(s, 0.5);
    return pair((sx) => {
      const x = sx * c.w * 0.55, y = yCapo(car, s, x, c.z);
      return box(0.08, 0.05, c.L * 0.75, m.pintura, [x, y + 0.02, c.z], [c.ang, 0, 0]);
    });
  }),
  negro: v('Capó negro mate', (s, m, car) => {
    const c = capoDe(s, 0.5);
    const y = yCapo(car, s, 0, c.z);
    return box(c.w * 1.6, 0.012, c.L * 0.85, color('#16181c', { roughness: 0.9 }), [0, y + 0.008, c.z], [c.ang, 0, 0]);
  }),
  tomaInvertida: v('Toma ante el parabrisas', (s, m, car) => {
    const c = capoDe(s, 0.8);
    const y = yCapo(car, s, 0, c.z);
    return group(box(0.5, 0.1, 0.4, m.pintura, [0, y + 0.04, c.z]), box(0.4, 0.07, 0.02, m.rejilla, [0, y + 0.05, c.z - 0.2]));
  }),
  dobleTurbo: v('Dos turbos', (s, m, car) => {
    const c = capoDe(s, 0.55);
    return pair((sx) => {
      const x = sx * c.w * 0.35, y = yCapo(car, s, x, c.z);
      return group(cyl(0.08, 0.1, 0.12, 10, m.cromo, [x, y + 0.06, c.z]), cyl(0.1, 0.1, 0.02, 10, m.rejilla, [x, y + 0.13, c.z]));
    });
  }),
  carburadores: v('Carburadores', (s, m, car) => {
    const c = capoDe(s, 0.55);
    const y = yCapo(car, s, 0, c.z);
    const g = group(box(0.4, 0.06, 0.4, m.metal, [0, y + 0.02, c.z]));
    for (const x of [-0.1, 0.1]) for (const dz of [-0.1, 0.1]) g.add(cyl(0.05, 0.04, 0.16, 8, m.cromo, [x, y + 0.12, c.z + dz]));
    return g;
  }),
  shaker: v('Toma vibrante', (s, m, car) => {
    const c = capoDe(s, 0.55);
    const y = yCapo(car, s, 0, c.z);
    return group(cyl(0.2, 0.22, 0.08, 10, m.plastico, [0, y + 0.04, c.z]), box(0.36, 0.14, 0.3, m.plastico, [0, y + 0.14, c.z]), box(0.3, 0.09, 0.02, m.rejilla, [0, y + 0.15, c.z + 0.15]));
  }),
  respiraderos: v('Respiraderos', (s, m, car) => {
    const c = capoDe(s, 0.6);
    const g = group();
    for (const sx of [-1, 1]) for (let i = 0; i < 4; i++) {
      const x = sx * c.w * 0.45, z = c.z - 0.12 + i * 0.08, y = yCapo(car, s, x, z);
      g.add(box(0.22, 0.02, 0.03, m.rejilla, [x, y + 0.01, z], [-0.4, 0, 0]));
    }
    return g;
  }),
  lomo: v('Lomo central', (s, m, car) => {
    const c = capoDe(s, 0.5);
    const y = yCapo(car, s, 0, c.z);
    return mesh(new THREE.CylinderGeometry(0.1, 0.16, c.L * 0.8, 4, 1), m.pintura, [0, y, c.z], [Math.PI / 2 + c.ang, Math.PI / 4, 0], [1, 1, 0.35]);
  }),
  ventilador: v('Ventilador a la vista', (s, m, car) => {
    const c = capoDe(s, 0.45);
    const y = yCapo(car, s, 0, c.z);
    const g = group(cyl(0.18, 0.18, 0.02, 12, m.rejilla, [0, y + 0.01, c.z]));
    for (let i = 0; i < 5; i++) g.add(box(0.3, 0.012, 0.05, m.metal, [0, y + 0.025, c.z], [0, (i * Math.PI) / 5, 0.2]));
    return g;
  }),
  mascota: v('Mascota en el morro', (s, m, car) => {
    const a = s.lerp(s.body, 0, 1, 4, 0.15);
    const y = yCapo(car, s, 0, a.z);
    return group(
      box(0.04, 0.05, 0.1, m.cromo, [0, y + 0.06, a.z]),
      mesh(new THREE.IcosahedronGeometry(0.035, 0), m.cromo, [0, y + 0.1, a.z + 0.04]),
      mesh(new THREE.ConeGeometry(0.012, 0.03, 3), m.cromo, [-0.015, y + 0.135, a.z + 0.04]),
      mesh(new THREE.ConeGeometry(0.012, 0.03, 3), m.cromo, [0.015, y + 0.135, a.z + 0.04]),
    );
  }),
  rejillaTrasera: v('Rejilla junto al parabrisas', (s, m, car) => {
    const c = capoDe(s, 0.9);
    const y = yCapo(car, s, 0, c.z);
    const g = group();
    for (let i = 0; i < 6; i++) g.add(box(c.w * 1.4, 0.015, 0.025, m.rejilla, [0, y + 0.01, c.z - 0.1 + i * 0.035]));
    return g;
  }),
};

// ---- Luces extra ----

const techoDe = (s) => {
  const a = s.cab[1][2], b = s.cab[2][2];
  return { y: Math.max(a.y, b.y), z0: a.z, z1: b.z, w: Math.min(a.x, b.x) };
};
const focoRedondo = (R, mat, [x, y, z], m) => group(cyl(R * 1.15, R * 1.15, 0.08, 10, m.plastico, [x, y, z], 'z'), cyl(R, R, 0.02, 10, mat, [x, y, z + 0.045], 'z'));

const luces = {
  cuatroFocosTecho: v('Cuatro focos en el techo', (s, m) => {
    const r = techoDe(s);
    const g = group(box(r.w * 1.7, 0.04, 0.05, m.plastico, [0, r.y + 0.06, r.z0 - 0.1]));
    for (let i = 0; i < 4; i++) g.add(focoRedondo(0.065, m.faro, [(i - 1.5) * r.w * 0.42, r.y + 0.14, r.z0 - 0.08], m));
    return g;
  }, { zonas: ['techo'] }),
  trabajoTrasera: v('Luz de trabajo trasera', (s, m) => {
    const r = techoDe(s);
    return group(box(0.5, 0.08, 0.08, m.plastico, [0, r.y + 0.06, r.z1 + 0.06]), box(0.44, 0.05, 0.02, m.faro, [0, r.y + 0.06, r.z1 + 0.015]));
  }),
  ambarTecho: v('Rotativos ámbar dobles', (s, m) => {
    const r = techoDe(s);
    return group(box(r.w * 1.4, 0.04, 0.2, m.plastico, [0, r.y + 0.02, r.z0 - 0.15]), ...[-1, 1].map((sx) => cyl(0.07, 0.08, 0.12, 10, m.intermitente, [sx * r.w * 0.5, r.y + 0.1, r.z0 - 0.15])));
  }, { zonas: ['techo'] }),
  policiaParrilla: v('Destellos en la parrilla', (s, m, car) => {
    const { P } = rect(car, 'rejilla', 'delante', false, 0.03);
    return group(box(0.08, 0.04, 0.02, m.sirenaRoja, P(0.25, 0.8)), box(0.08, 0.04, 0.02, m.sirenaAzul, P(0.75, 0.8)));
  }),
  intermitentesLaterales: v('Intermitentes en las aletas', (s, m) => {
    const { radio: R, z: [zf] } = s.ruedas;
    const p = s.body[1][2];
    return pair((sx) => box(0.02, 0.04, 0.1, m.intermitente, [sx * (s.ancho + 0.005), p.y - 0.06, zf - R * 1.3]));
  }),
  ledTrasero: v('Tira LED trasera', (s, m, car) => {
    const a = capPoint(car, 'detras', 0.05, 0.78), b = capPoint(car, 'detras', 0.95, 0.78);
    a[2] -= 0.03; b[2] -= 0.03;
    return segBox(a, b, 0.02, 0.035, m.piloto);
  }),
  terceraFreno: v('Tercera luz de freno', (s, m) => {
    const c = s.cab[s.cab.length - 1][2], r = techoDe(s);
    return box(0.4, 0.04, 0.04, m.piloto, [0, Math.min(r.y, c.y) - 0.04, c.z - 0.02]);
  }),
  buscador: v('Foco buscador', (s, m) => {
    const a = s.cab[0][1];
    const x = -(a.x + 0.06), y = a.y + 0.12, z = a.z - 0.05;
    return group(tube([x + 0.04, a.y, z], [x, y, z], 0.012, m.metal, 4), focoRedondo(0.06, m.faro, [x, y + 0.04, z], m));
  }),
  capoRally: v('Faros de rally en el capó', (s, m, car) => {
    const a = s.lerp(s.body, 0, 1, 4, 0.5);
    const y = topSurface(car, 0, a.z) ?? a.y;
    return group(...[-1, 1].map((sx) => focoRedondo(0.08, m.faro, [sx * 0.22, y + 0.1, a.z], m)), box(0.6, 0.03, 0.04, m.metal, [0, y + 0.03, a.z - 0.02]));
  }),
  guirnalda: v('Guirnalda de bombillas', (s) => {
    const r = techoDe(s);
    const cols = ['#ff3b3b', '#ffd21a', '#39d353', '#2f8bff', '#ff5ec4'];
    const g = group();
    for (const sx of [-1, 1]) for (let i = 0; i <= 8; i++) {
      const z = r.z0 + ((r.z1 - r.z0) * i) / 8;
      g.add(mesh(new THREE.IcosahedronGeometry(0.03, 0), luz(cols[i % cols.length], 1.4), [sx * (r.w + 0.03), r.y - 0.03 - Math.sin((i / 8) * Math.PI * 4) ** 2 * 0.03, z]));
    }
    return g;
  }),
  antinieblaTraseros: v('Antiniebla traseros', (s, m) => {
    const p = s.parTrasero, h = p.y1 - p.y0;
    return pair((sx) => box(0.12, 0.05, 0.03, m.piloto, [sx * p.w * 0.6, p.y0 + h * 0.4, p.z - 0.01]));
  }),
  focosParagolpes: v('Tres focos en el paragolpes', (s, m) => {
    const p = s.parDelantero;
    return group(...[-0.5, 0, 0.5].map((x) => focoRedondo(0.06, m.faro, [x * p.w, p.y1 + 0.05, p.z - 0.04], m)));
  }),
  ambarFrente: v('Luces ámbar de gálibo', (s, m) => {
    const c = s.cab[1][2];
    const g = group();
    for (let i = 0; i < 5; i++) g.add(box(0.07, 0.035, 0.03, m.intermitente, [(i - 2) * c.x * 0.3, c.y + 0.02, c.z + 0.02]));
    return g;
  }),
};

// ---- Ganchos de remolque ----

const ganchosColor = (nombre, hex) => v(nombre, (s) => {
  const p = s.parDelantero, r = s.parTrasero, mat = color(hex);
  return group(pair((sx) => box(0.05, 0.08, 0.1, mat, [sx * p.w * 0.55, p.y0 + 0.02, p.z + 0.02])), box(0.05, 0.08, 0.1, mat, [r.w * 0.55, r.y0 + 0.02, r.z - 0.02]));
});
const anilla = (mat, [x, y, z], sz = 1) => group(cyl(0.015, 0.015, 0.08, 6, mat, [x, y, z + sz * 0.02], 'z'), mesh(new THREE.TorusGeometry(0.055, 0.015, 6, 10), mat, [x, y, z + sz * 0.1], [Math.PI / 2, 0, 0]));
const cinta = (mat, [x, y, z]) => group(box(0.06, 0.2, 0.015, mat, [x, y - 0.05, z + 0.02]), mesh(new THREE.TorusGeometry(0.045, 0.012, 4, 10), mat, [x, y - 0.16, z + 0.02]));
/** Grillete en forma de D. */
const grillete = (mat, [x, y, z]) => group(
  mesh(new THREE.TorusGeometry(0.05, 0.014, 6, 10, Math.PI), mat, [x, y, z + 0.05], [0, Math.PI / 2, Math.PI / 2]),
  cyl(0.012, 0.012, 0.13, 6, mat, [x, y, z + 0.0], 'x'),
);

const ganchos = {
  azules: ganchosColor('Azules', '#2f6fe4'),
  verdes: ganchosColor('Verdes', '#2bb673'),
  naranjas: ganchosColor('Naranjas', '#ff7a00'),
  rosas: ganchosColor('Rosas', '#ff5ea8'),
  negros: ganchosColor('Negros', '#17191d'),
  dorados: v('Dorados', (s) => {
    const p = s.parDelantero, mat = metal('#e8b830');
    return pair((sx) => box(0.05, 0.08, 0.1, mat, [sx * p.w * 0.55, p.y0 + 0.02, p.z + 0.02]));
  }),
  anillaRoja: v('Anilla roja', (s, m) => anilla(m.rojo, [s.parDelantero.w * 0.55, s.parDelantero.y0 + 0.04, s.parDelantero.z])),
  dosAnillas: v('Dos anillas', (s, m) => pair((sx) => anilla(m.cromo, [sx * s.parDelantero.w * 0.55, s.parDelantero.y0 + 0.04, s.parDelantero.z]))),
  cintaRoja: v('Cinta roja', (s, m) => cinta(m.rojo, [s.parDelantero.w * 0.55, s.parDelantero.y0 + 0.08, s.parDelantero.z])),
  cintaAmarilla: v('Cinta amarilla', (s) => cinta(color('#ffd21a'), [s.parDelantero.w * 0.55, s.parDelantero.y0 + 0.08, s.parDelantero.z])),
  bola: v('Bola de remolque', (s, m) => {
    const r = s.parTrasero;
    return group(box(0.07, 0.06, 0.24, m.metal, [0, r.y0 + 0.03, r.z - 0.08]), cyl(0.015, 0.02, 0.06, 6, m.metal, [0, r.y0 + 0.08, r.z - 0.18]), mesh(new THREE.IcosahedronGeometry(0.045, 1), m.cromo, [0, r.y0 + 0.12, r.z - 0.18]));
  }),
  ganchoGrua: v('Gancho de grúa', (s, m) => {
    const r = s.parTrasero;
    return group(tube([0, r.y0 + 0.05, r.z], [0, r.y0 + 0.05, r.z - 0.2], 0.02, m.metal), mesh(new THREE.TorusGeometry(0.06, 0.018, 5, 10, Math.PI * 1.4), m.metal, [0, r.y0 - 0.01, r.z - 0.22], [0, Math.PI / 2, 0]));
  }),
  grilletesRojos: v('Grilletes rojos', (s, m) => pair((sx) => grillete(m.rojo, [sx * s.parDelantero.w * 0.5, s.parDelantero.y0 + 0.05, s.parDelantero.z]))),
  grilletesCromo: v('Grilletes cromados', (s, m) => pair((sx) => grillete(m.cromo, [sx * s.parDelantero.w * 0.5, s.parDelantero.y0 + 0.05, s.parDelantero.z]))),
  cadena: v('Cadena', (s, m) => {
    const p = s.parDelantero;
    const g = group();
    for (let i = 0; i < 6; i++) g.add(mesh(new THREE.TorusGeometry(0.025, 0.007, 4, 8), m.metal, [p.w * 0.55, p.y0 - 0.02 - i * 0.04, p.z + 0.04], [0, (i % 2) * Math.PI / 2, 0]));
    return g;
  }),
  cuerda: v('Cuerda enrollada', (s) => {
    const p = s.parDelantero;
    return group(mesh(new THREE.TorusGeometry(0.09, 0.025, 6, 12), color('#c9a165', { roughness: 0.95 }), [-p.w * 0.55, p.y1 - 0.02, p.z + 0.05]));
  }),
  traseros: v('Solo atrás, dobles', (s, m) => {
    const r = s.parTrasero;
    return pair((sx) => box(0.05, 0.08, 0.1, m.rojo, [sx * r.w * 0.55, r.y0 + 0.02, r.z - 0.02]));
  }),
};

export default { paragolpesDelantero, parrilla, faros, capo, luces, ganchos };
