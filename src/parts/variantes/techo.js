import { THREE, box, cyl, tube, pair, segBox, color, luz, metal, mesh, group, v } from './kit.js';

// Variantes extra del techo: cargas, antenas, viseras y deflectores.

/** Medidas del techo: alto, centro, largo y ancho útiles. */
function techo(s) {
  const p1 = s.cab[1][2], p2 = s.cab[2][2];
  return { y: Math.max(p1.y, p2.y), z: (p1.z + p2.z) / 2, L: Math.abs(p1.z - p2.z), W: Math.min(p1.x, p2.x) * 2 };
}

/** Dos barras transversales con sus pies; devuelve también la altura de carga. */
function barras(s, m, mat = m.plastico, n = 2) {
  const t = techo(s);
  const g = group();
  for (let i = 0; i < n; i++) {
    const z = t.z + t.L * 0.32 * (n === 1 ? 0 : 1 - (2 * i) / (n - 1));
    g.add(box(t.W * 0.95, 0.035, 0.05, mat, [0, t.y + 0.07, z]));
    g.add(pair((sx) => box(0.06, 0.07, 0.08, m.plastico, [sx * t.W * 0.45, t.y + 0.025, z])));
  }
  return { ...t, g, top: t.y + 0.09 };
}

/** Cesta de tubos sobre el techo. */
function cesta(s, m, mat, l = 0.8, w = 0.85) {
  const t = barras(s, m);
  const L = t.L * l, W = t.W * w, y = t.top + 0.02;
  t.g.add(box(W, 0.02, L, mat, [0, y, t.z]));
  t.g.add(pair((sx) => box(0.03, 0.08, L, mat, [sx * W / 2, y + 0.05, t.z])));
  t.g.add(pair((sz) => box(W, 0.08, 0.03, mat, [0, y + 0.05, t.z + (sz * L) / 2])));
  return { ...t, y, L, W };
}

const madera = color(0x9c6b3c);
const naranja = color(0xff7a1a);
const verdeOscuro = color(0x2f6b3a);

const techoExtra = {
  barras: v('Barras transversales', (s, m) => barras(s, m, m.metal).g),
  barrasTres: v('Tres barras negras', (s, m) => barras(s, m, m.plastico, 3).g),
  plataforma: v('Plataforma con focos', (s, m) => {
    const t = cesta(s, m, m.plastico, 0.95, 0.95);
    for (let i = 0; i < 4; i++) {
      const x = (i - 1.5) * t.W * 0.22;
      t.g.add(box(0.12, 0.08, 0.06, m.plastico, [x, t.y + 0.09, t.z + t.L / 2]));
      t.g.add(box(0.1, 0.06, 0.02, m.faro, [x, t.y + 0.09, t.z + t.L / 2 + 0.035]));
    }
    return t.g;
  }),
  bidones: v('Cesta con bidones', (s, m) => {
    const t = cesta(s, m, m.metal);
    const rojo = color(0xb3261e);
    for (let i = 0; i < 3; i++) t.g.add(box(0.12, 0.22, 0.3, i === 1 ? verdeOscuro : rojo, [(i - 1) * 0.16, t.y + 0.12, t.z - t.L * 0.2]));
    t.g.add(box(t.W * 0.6, 0.12, t.L * 0.3, m.tela, [0, t.y + 0.07, t.z + t.L * 0.18]));
    return t.g;
  }),
  canoa: v('Canoa', (s, m) => {
    const t = barras(s, m);
    const L = Math.max(t.L * 1.6, 2.4);
    const casco = mesh(new THREE.SphereGeometry(0.5, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), naranja, [0, t.top + 0.13, t.z], [Math.PI, 0, 0], [0.32, 0.26, L / 1]);
    return group(t.g, casco, box(0.5, 0.015, L * 0.75, m.plastico, [0, t.top + 0.135, t.z]));
  }),
  ruedaTecho: v('Rueda de repuesto', (s, m) => {
    const t = barras(s, m);
    const R = s.ruedas.radio;
    const g = group(t.g, cyl(R, R, s.ruedas.ancho, 14, m.neumatico, [0, t.top + s.ruedas.ancho / 2, t.z], 'y'));
    g.add(cyl(R * 0.6, R * 0.6, s.ruedas.ancho + 0.02, 10, m.llanta, [0, t.top + s.ruedas.ancho / 2, t.z], 'y'));
    g.add(pair((sx) => box(0.03, 0.01, R * 2.1, m.plastico, [sx * R * 0.3, t.top + s.ruedas.ancho + 0.01, t.z])));
    return g;
  }),
  maletas: v('Maletas antiguas', (s, m) => {
    const t = cesta(s, m, m.cromo, 0.75, 0.8);
    const cuero = color(0x7a4a26), crema = color(0xe8dcc0);
    t.g.add(box(t.W * 0.55, 0.2, t.L * 0.3, cuero, [-t.W * 0.15, t.y + 0.11, t.z + t.L * 0.18]));
    t.g.add(box(t.W * 0.4, 0.16, t.L * 0.28, crema, [t.W * 0.2, t.y + 0.09, t.z - t.L * 0.2]));
    t.g.add(box(t.W * 0.42, 0.02, 0.04, m.cromo, [t.W * 0.2, t.y + 0.18, t.z - t.L * 0.2]));
    t.g.add(pair((sz) => box(t.W * 0.57, 0.21, 0.02, m.plastico, [-t.W * 0.15, t.y + 0.11, t.z + t.L * 0.18 + sz * t.L * 0.08])));
    return t.g;
  }),
  arbol: v('Árbol de Navidad', (s, m) => {
    const t = barras(s, m);
    const L = Math.max(t.L * 1.3, 1.6);
    const g = group(t.g, cyl(0.04, 0.04, 0.3, 6, madera, [0, t.top + 0.2, t.z - L / 2 - 0.05], 'z'));
    const copa = mesh(new THREE.ConeGeometry(0.32, L, 8), verdeOscuro, [0, t.top + 0.25, t.z + 0.05], [Math.PI / 2, 0, 0]);
    g.add(copa);
    g.add(pair((sz) => box(t.W * 0.9, 0.02, 0.04, m.rojo, [0, t.top + 0.33, t.z + sz * t.L * 0.32])));
    return g;
  }),
  snowboards: v('Tablas de nieve', (s, m) => {
    const t = barras(s, m);
    const L = Math.max(t.L * 1.1, 1.4);
    const g = group(t.g);
    [[0x2d6cdf, -1], [0xf2c94c, 1]].forEach(([c, sx]) => g.add(box(0.28, 0.025, L, color(c), [sx * t.W * 0.22, t.top + 0.02, t.z])));
    g.add(pair((sx) => box(0.08, 0.05, 0.06, m.plastico, [sx * t.W * 0.22, t.top + 0.05, t.z + 0.1])));
    return g;
  }),
};

// ---- Antena ----

/** Base sobre el pilar delantero (lado izquierdo). */
function pilar(s) {
  const c = s.cab[0][1];
  return { x: -(c.x + 0.02), y: c.y, z: c.z - 0.05 };
}
/** Punto trasero del techo, en el centro. */
const traseraTecho = (s) => { const r = s.cab[2][2]; return { x: 0, y: r.y, z: r.z + 0.14 }; };

/** Varilla desde (x, y, z) con alto, inclinación hacia atrás y punta opcional. */
function varilla(p, m, alto, atras = 0.1, punta) {
  const top = [p.x, p.y + alto, p.z - atras];
  const g = group(cyl(0.025, 0.03, 0.04, 6, m.plastico, [p.x, p.y + 0.02, p.z]), tube([p.x, p.y, p.z], top, 0.006, m.plastico, 4));
  if (punta) g.add(punta(top));
  return g;
}

/** Banderín triangular en la punta. */
const banderin = (mat, tam = 0.22) => ([x, y, z]) => {
  const forma = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, -tam * 0.7), new THREE.Vector2(-tam * 1.2, -tam * 0.35)]);
  const geo = new THREE.ExtrudeGeometry(forma, { depth: 0.01, bevelEnabled: false }).rotateY(-Math.PI / 2);
  return mesh(geo, mat, [x, y, z]);
};

/** Aleta de tiburón del material y tamaño dados. */
const aleta = (mat, k = 1) => (s, m) => {
  const r = traseraTecho(s);
  const fin = mesh(new THREE.ConeGeometry(0.05 * k, 0.22 * k, 4, 1), m[mat] ?? mat, [0, r.y + 0.035 * k, r.z], [-Math.PI / 2 + 0.35, 0, 0], [0.5, 1, 1]);
  return group(fin);
};

const antena = {
  corta: v('Corta de goma', (s, m) => varilla(pilar(s), m, 0.25, 0.04)),
  muelle: v('De muelle', (s, m) => {
    const p = pilar(s);
    const g = varilla(p, m, 0.7, 0.12);
    for (let i = 0; i < 5; i++) g.add(cyl(0.018, 0.018, 0.012, 6, m.cromo, [p.x, p.y + 0.06 + i * 0.02, p.z - 0.004 * i]));
    return g;
  }),
  telescopica: v('Telescópica cromada', (s, m) => {
    const p = pilar(s);
    const g = group(cyl(0.03, 0.035, 0.04, 6, m.cromo, [p.x, p.y + 0.02, p.z]));
    [0.014, 0.01, 0.007].forEach((r, i) => g.add(tube([p.x, p.y + i * 0.3, p.z - i * 0.04], [p.x, p.y + (i + 1) * 0.3, p.z - (i + 1) * 0.04], r, m.cromo, 5)));
    g.add(mesh(new THREE.IcosahedronGeometry(0.018, 0), m.cromo, [p.x, p.y + 0.9, p.z - 0.12]));
    return g;
  }),
  banderin: v('Banderín de dunas', (s, m) => {
    const p = { ...traseraTecho(s), x: -s.cab[2][2].x * 0.8 };
    return varilla(p, m, 1.6, 0.05, banderin(naranja, 0.3));
  }),
  cuadros: v('Banderín a cuadros', (s, m) => {
    const p = pilar(s);
    return varilla(p, m, 0.85, 0.15, ([x, y, z]) => {
      const g = group();
      for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(box(0.005, 0.06, 0.06, (i + j) % 2 ? m.plastico : color(0xffffff), [x, y - 0.03 - j * 0.06, z - 0.04 - i * 0.06]));
      return g;
    });
  }),
  bolaEspuma: v('Bola de espuma', (s, m) => varilla(pilar(s), m, 0.6, 0.06, (t) => mesh(new THREE.IcosahedronGeometry(0.06, 1), color(0xffd400), t))),
  cereza: v('Cereza', (s, m) => varilla(pilar(s), m, 0.6, 0.06, ([x, y, z]) => group(
    mesh(new THREE.IcosahedronGeometry(0.05, 1), color(0xc0142b), [x, y, z]),
    tube([x, y + 0.04, z], [x + 0.02, y + 0.1, z - 0.02], 0.005, color(0x3c7a2a), 3),
  ))),
  doble: v('Dos antenas de emisora', (s, m) => {
    const c = s.cab[2][2];
    return pair((sx) => varilla({ x: sx * c.x * 0.85, y: c.y, z: c.z + 0.05 }, m, 1.3, 0.25));
  }),
  bobina: v('De radioaficionado', (s, m) => {
    const p = pilar(s);
    const g = varilla(p, m, 1.2, 0.2);
    g.add(cyl(0.03, 0.03, 0.12, 8, m.plastico, [p.x, p.y + 0.4, p.z - 0.067]));
    g.add(cyl(0.032, 0.032, 0.02, 8, m.cromo, [p.x, p.y + 0.47, p.z - 0.078]));
    return g;
  }),
  aletaCromada: v('Aleta cromada', aleta('cromo')),
  aletaGrande: v('Aleta grande', aleta('pintura', 1.6)),
  aletaRoja: v('Aleta roja', aleta(color(0xd02020))),
  gps: v('Disco GPS', (s, m) => {
    const r = traseraTecho(s);
    return group(cyl(0.07, 0.09, 0.035, 12, m.plastico, [0, r.y + 0.015, r.z]), cyl(0.03, 0.03, 0.01, 8, color(0xffffff), [0, r.y + 0.035, r.z]));
  }),
  domo: v('Domo de satélite', (s, m) => {
    const r = traseraTecho(s);
    return group(
      cyl(0.2, 0.22, 0.04, 12, m.plastico, [0, r.y + 0.02, r.z - 0.05]),
      mesh(new THREE.SphereGeometry(0.19, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), color(0xeeeeee), [0, r.y + 0.04, r.z - 0.05]),
    );
  }, { zonas: ['techo'] }),
  parabolica: v('Antena parabólica', (s, m) => {
    const r = traseraTecho(s);
    const y = r.y + 0.22, z = r.z - 0.1;
    return group(
      cyl(0.03, 0.04, 0.2, 6, m.metal, [0, r.y + 0.1, z]),
      mesh(new THREE.SphereGeometry(0.26, 12, 4, 0, Math.PI * 2, 0, 0.9), color(0xf2f2f2), [0, y + 0.08, z + 0.1], [-2.3, 0, 0]),
      tube([0, y, z], [0, y + 0.18, z + 0.28], 0.008, m.metal, 4),
    );
  }, { zonas: ['techo'] }),
  latigo: v('Látigo en el paragolpes', (s, m) => {
    const p = s.parTrasero;
    const x = p.w * 0.85, y = p.y1, z = p.z + 0.06;
    return group(box(0.06, 0.04, 0.06, m.metal, [x, y + 0.02, z]), tube([x, y + 0.04, z], [x, y + 2.2, z + 0.3], 0.006, m.plastico, 4), mesh(new THREE.IcosahedronGeometry(0.04, 0), naranja, [x, y + 2.2, z + 0.3]));
  }),
  cola: v('Cola peluda', (s, m) => varilla(pilar(s), m, 0.55, 0.05, ([x, y, z]) => mesh(new THREE.ConeGeometry(0.05, 0.4, 6), color(0xd9822b), [x, y - 0.18, z - 0.06], [0.35, 0, 0]))),
};

// ---- Parasol (visera sobre el parabrisas) ----

/** Visera: material, fondo, inclinación y extras(a, ancho, g). */
function visera(mat, fondo = 0.24, ang = 0.25, extras) {
  return (s, m) => {
    const a = s.cab[1][2];
    const w = a.x * 2.05;
    const g = group(box(w, 0.03, fondo, m[mat] ?? mat, [0, a.y - 0.01, a.z + fondo * 0.42], [ang, 0, 0]));
    if (extras) extras(a, w, g, m, fondo);
    return g;
  };
}

const focosVisera = (n, mat, redondos = false) => (a, w, g, m) => {
  for (let i = 0; i < n; i++) {
    const x = (i - (n - 1) / 2) * (w * 0.85) / n;
    if (redondos) {
      g.add(cyl(0.05, 0.055, 0.06, 10, m.cromo, [x, a.y + 0.05, a.z + 0.12], 'z'));
      g.add(cyl(0.044, 0.044, 0.01, 10, m[mat] ?? mat, [x, a.y + 0.05, a.z + 0.155], 'z'));
    } else {
      g.add(box(0.1, 0.06, 0.05, m.plastico, [x, a.y + 0.03, a.z + 0.12]));
      g.add(box(0.08, 0.04, 0.02, m[mat] ?? mat, [x, a.y + 0.03, a.z + 0.15]));
    }
  }
};

const parasol = {
  corta: v('Visera corta', visera('techo', 0.14, 0.15)),
  larga: v('Visera larga', visera('techo', 0.38, 0.3)),
  cromada: v('Visera cromada', visera('cromo', 0.2)),
  negra: v('Visera negra', visera('plastico')),
  roja: v('Visera roja', visera(color(0xc0202a))),
  amarilla: v('Visera amarilla', visera(color(0xf2c230))),
  ahumada: v('Visera ahumada larga', visera(color(0x203040, { transparent: true, opacity: 0.6 }), 0.34)),
  barraLed: v('Con barra LED', visera('plastico', 0.24, 0.25, (a, w, g, m) => {
    g.add(box(w * 0.8, 0.05, 0.05, m.plastico, [0, a.y + 0.04, a.z + 0.14]));
    g.add(box(w * 0.78, 0.03, 0.01, m.faro, [0, a.y + 0.04, a.z + 0.168]));
  })),
  redondos: v('Con focos redondos', visera('techo', 0.24, 0.25, focosVisera(4, 'faro', true))),
  ambar: v('Con focos ámbar', visera('plastico', 0.24, 0.25, focosVisera(4, 'intermitente'))),
  seisFocos: v('Seis focos', visera('techo', 0.26, 0.25, focosVisera(6, 'faro'))),
  partida: v('Dos mitades', (s, m) => {
    const a = s.cab[1][2];
    return pair((sx) => box(a.x * 0.95, 0.03, 0.22, m.techo, [sx * a.x * 0.52, a.y - 0.01, a.z + 0.1], [0.25, 0, 0]));
  }),
  lamas: v('Lamas parasol', visera('techo', 0.06, 0, (a, w, g, m) => {
    for (let i = 0; i < 4; i++) g.add(box(w, 0.015, 0.07, m.plastico, [0, a.y + 0.01, a.z + 0.06 + i * 0.07], [0.5, 0, 0]));
  })),
  rotulo: v('Con rótulo', visera('plastico', 0.24, 0.25, (a, w, g, m) => {
    g.add(box(w * 0.6, 0.05, 0.01, m.franja, [0, a.y - 0.03, a.z + 0.21], [0.25, 0, 0]));
  })),
  safari: v('Visera safari', visera(verdeOscuro, 0.3, 0.1, (a, w, g, m) => {
    g.add(pair((sx) => tube([sx * w * 0.48, a.y - 0.08, a.z + 0.02], [sx * w * 0.48, a.y + 0.01, a.z + 0.26], 0.012, m.metal, 4)));
  })),
  labio: v('Con labio aerodinámico', visera('pintura', 0.24, 0.25, (a, w, g, m, f) => {
    g.add(box(w, 0.02, 0.06, m.pintura, [0, a.y + 0.03, a.z + f * 0.85], [-0.3, 0, 0]));
  })),
  conSirena: v('Con luz ámbar central', visera('techo', 0.24, 0.25, (a, w, g) => {
    g.add(cyl(0.06, 0.06, 0.08, 10, luz(0xffa000, 0.8), [0, a.y + 0.06, a.z + 0.1]));
  })),
};

// ---- Deflectores ----

/** Deflector de ventana entre t0 y t1 del borde superior. */
function deflector(mat, alto, { t0 = 0, t1 = 1, ancho = 0.012 } = {}) {
  return (s, m) => {
    const a = s.cab[1][2], b = s.cab[2][2];
    const P = (t) => [a.x + 0.03 + (b.x - a.x) * t, a.y - 0.03 + (b.y - a.y) * t, a.z + (b.z - a.z) * t];
    const A = P(t0 - 0.03), B = P(t1 + 0.03);
    return pair((sx) => segBox([sx * A[0], A[1], A[2]], [sx * B[0], B[1], B[2]], ancho, alto, m[mat] ?? mat));
  };
}

/** Protector antiinsectos en el frente del capó. */
function antiinsectos(mat, alto = 0.09) {
  return (s, m) => {
    const a = s.lerp(s.body, 0, 1, 4, 0.12);
    const w = s.frente[3].x * 1.8;
    return group(box(w, alto, 0.015, m[mat] ?? mat, [0, a.y + alto * 0.35, a.z - 0.02], [-0.5, 0, 0]));
  };
}

const deflectores = {
  ahumados: v('Ahumados altos', deflector(color(0x1a2530, { transparent: true, opacity: 0.7 }), 0.1)),
  finos: v('Finos', deflector('cristal', 0.04)),
  azules: v('Azules', deflector(color(0x2266cc, { transparent: true, opacity: 0.7 }), 0.07)),
  rojos: v('Rojos', deflector(color(0xcc2222, { transparent: true, opacity: 0.7 }), 0.07)),
  verdes: v('Verdes', deflector(color(0x22aa55, { transparent: true, opacity: 0.7 }), 0.07)),
  dorados: v('Dorados', deflector(metal(0xd4a640), 0.04)),
  carroceria: v('Del color del coche', deflector('pintura', 0.06)),
  delanteros: v('Solo delanteros', deflector('cristal', 0.08, { t1: 0.5 })),
  traseros: v('Solo traseros', deflector('plastico', 0.08, { t0: 0.5 })),
  partidos: v('Partidos', (s, m, car) => group(deflector('plastico', 0.08, { t1: 0.47 })(s, m, car), deflector('plastico', 0.08, { t0: 0.53 })(s, m, car))),
  neon: v('Con borde de luz', (s, m, car) => group(deflector('cristal', 0.07)(s, m, car), deflector(luz(0x33ddff, 1.2), 0.012, { ancho: 0.02 })(s, m, car))),
  anchos: v('Muy anchos', deflector('plastico', 0.14, { ancho: 0.02 })),
  antiinsectos: v('Antiinsectos', antiinsectos(color(0x101820, { transparent: true, opacity: 0.75 }))),
  antiinsectosCromo: v('Antiinsectos cromado', antiinsectos('cromo', 0.06)),
  antiinsectosAlto: v('Antiinsectos alto', antiinsectos('plastico', 0.15)),
  techoSolar: v('De techo solar', (s, m) => {
    const t = techo(s);
    return box(t.W * 0.6, 0.05, 0.02, m.plastico, [0, t.y + 0.04, t.z + t.L * 0.38], [-0.6, 0, 0]);
  }),
  aletasTecho: v('Aletas de techo', (s, m) => {
    const t = techo(s);
    return pair((sx) => box(0.02, 0.07, t.L * 0.7, m.plastico, [sx * t.W * 0.48, t.y + 0.035, t.z]));
  }, { zonas: ['techo'] }),
};

export default { techo: techoExtra, antena, parasol, deflectores };
