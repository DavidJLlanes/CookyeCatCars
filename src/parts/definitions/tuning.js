import * as THREE from 'three';
import { pintable, roundedBox, extrudeAcross, extrudeAlong, airfoil, wingMount } from '../shapes.js';
import { buildWheel } from '../../model/wheels.js';

// Más piezas de tuneo: alerones, tomas, exterior todoterreno, escapes y neón.
// El formato de una pieza está explicado en ../catalog.js.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);

/** Tubo por una lista de puntos [x, y, z]. */
function tube(points, r, material, closed = false) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => V(...p)), closed, 'catmullrom', 0.2);
  const m = new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(24, points.length * 12), r, 12, closed), material);
  m.castShadow = true;
  return m;
}

/** Material emisivo para el neón (no le afecta la luz de la escena). */
const neonMat = (color) => new THREE.MeshBasicMaterial({ color, toneMapped: false });

function glowTexture(color) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grd.addColorStop(0, color);
  grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function underglow(f, color) {
  const g = new THREE.Group();
  const len = f.largo * 0.7;
  const w = f.semiAncho(0.5) * 0.85;
  const mat = neonMat(color);
  for (const s of [-1, 1]) {
    const bar = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, len, 4, 8), mat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(s * w, -0.01, 0);
    g.add(bar);
  }
  // Resplandor en el suelo.
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 3.2, f.largo * 1.15),
    new THREE.MeshBasicMaterial({ map: glowTexture(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }),
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -f.bajos(0.5) + 0.006;
  g.add(glow);
  return g;
}

export default [
  // --- Aerodinámica -------------------------------------------------------
  {
    id: 'aleronDoble',
    nombre: 'Alerón de doble plano',
    categoria: 'Aerodinámica',
    ranura: 'aleron',
    acabado: 'carbono',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(wingMount(f, 0).t)), direccion: DOWN }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const W = wingMount(f, 0.34);
      const span = (W.porton ? f.semiAnchoTecho(W.t) * 1.15 : f.semiAncho(W.t)) * 1.85;
      const h = W.h;
      for (const [dy, dz, chord, rot] of [[0, 0.1, 0.32, 0.1], [0.075, -0.1, 0.2, 0.32]]) {
        const wing = pintable(extrudeAcross(airfoil(chord, 0.13), span, m.base));
        wing.position.set(0, h + dy, dz + 0.12);
        wing.rotation.x = rot;
        g.add(wing);
      }
      for (const s of [-1, 1]) {
        const plate = pintable(extrudeAcross([[0.2, -0.08], [0.2, 0.08], [-0.05, 0.2], [-0.3, 0.16], [-0.3, -0.06]], 0.022, m.base, { bevel: 0.004 }));
        plate.position.set(s * span / 2, h, 0);
        g.add(plate);
        const post = roundedBox(0.025, h, 0.1, 0.008, m.negroBrillo);
        post.position.set(s * span * 0.28, h / 2, -0.02);
        g.add(post);
      }
      return g;
    },
  },
  {
    id: 'aleronCuelloCisne',
    nombre: 'Alerón cuello de cisne',
    categoria: 'Aerodinámica',
    ranura: 'aleron',
    acabado: 'carbono',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(wingMount(f, 0).t)), direccion: DOWN }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const W = wingMount(f, 0.36);
      const span = (W.porton ? f.semiAnchoTecho(W.t) * 1.15 : f.semiAncho(W.t)) * 1.75;
      const h = W.h;
      const wing = pintable(extrudeAcross(airfoil(0.34, 0.12), span, m.base));
      wing.position.set(0, h, 0.15);
      wing.rotation.x = 0.14;
      g.add(wing);
      // Soportes que suben por detrás y se enganchan al ala por arriba.
      for (const s of [-1, 1]) {
        const x = s * span * 0.26;
        g.add(tube([[x, 0, 0.05], [x, h * 0.6, -0.12], [x, h + 0.1, -0.06], [x, h + 0.03, 0.06]], 0.014, m.negroBrillo));
        const plate = pintable(extrudeAcross([[0.18, -0.04], [0.18, 0.08], [-0.24, 0.1], [-0.26, -0.03]], 0.022, m.base, { bevel: 0.004 }));
        plate.position.set(s * span / 2, h, 0.02);
        g.add(plate);
      }
      return g;
    },
  },

  // --- Carrocería ---------------------------------------------------------
  {
    id: 'tomaTecho',
    nombre: 'Toma de aire de techo',
    categoria: 'Carrocería',
    acabado: 'carroceria',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(f.techoDesde + 0.03)), direccion: DOWN }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const w = 0.3;
      const body = pintable(extrudeAlong([[-w / 2, 0], [w / 2, 0], [w / 2 - 0.03, 0.1], [-w / 2 + 0.03, 0.1]], 0.45, m.base));
      body.scale.set(1, 1, 1);
      body.position.z = -0.2;
      g.add(body);
      const mouth = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.08, 0.07), m.plastico);
      mouth.position.set(0, 0.05, 0.031);
      g.add(mouth);
      return g;
    },
  },
  {
    id: 'salidasAleta',
    nombre: 'Salidas de aire en aleta',
    categoria: 'Carrocería',
    simetrica: true,
    acabado: 'negro',
    anclaje: (f) => {
      const t = f.ejes[0] + 0.02;
      return { origen: V(f.semiAncho(t) * 0.85, 5, f.zAt(t)), direccion: DOWN };
    },
    construir: (f, m) => {
      const g = new THREE.Group();
      g.add(pintable(roundedBox(0.16, 0.018, 0.3, 0.007, m.base)));
      for (let i = 0; i < 6; i++) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.01, 0.016), m.plastico);
        s.position.set(0, 0.01, -0.12 + i * 0.048);
        s.rotation.x = -0.6;
        g.add(s);
      }
      return g;
    },
  },
  {
    id: 'persianaLuneta',
    nombre: 'Persiana de luneta',
    categoria: 'Carrocería',
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(f.techoHasta + 0.015)), direccion: DOWN }),
    construir: (f, m) => {
      // Lamas que siguen la caída del techo detrás del habitáculo.
      const g = new THREE.Group();
      const t0 = f.techoHasta + 0.015;
      const w = f.semiAnchoTecho(t0) * 1.7;
      for (let i = 0; i < 7; i++) {
        const t = t0 + i * 0.016;
        const s = pintable(roundedBox(w, 0.012, 0.05, 0.005, m.base));
        s.position.set(0, f.techo(t) - f.techo(t0) + 0.03, f.zAt(t) - f.zAt(t0));
        s.rotation.x = -0.35;
        g.add(s);
      }
      for (const sx of [-1, 1]) {
        const rail = pintable(roundedBox(0.02, 0.02, 0.016 * 6 * f.largo + 0.06, 0.006, m.base));
        const t = t0 + 0.048;
        rail.position.set(sx * w * 0.42, f.techo(t) - f.techo(t0) + 0.03, f.zAt(t) - f.zAt(t0));
        rail.rotation.x = Math.atan2(f.techo(t0) - f.techo(t0 + 0.096), 0.096 * f.largo);
        g.add(rail);
      }
      return g;
    },
  },

  // --- Exterior -------------------------------------------------------------
  {
    id: 'estribos',
    nombre: 'Estribos laterales',
    categoria: 'Exterior',
    ranura: 'faldonesLaterales',
    simetrica: true,
    acabado: 'cromo',
    anclaje: (f) => ({ origen: V(5, f.bajos(0.5) + 0.03, f.zAt(0.5)), direccion: V(-1, 0, 0) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const len = (f.ejes[1] - f.ejes[0]) * f.largo - f.radioRueda * 2.6;
      const step = pintable(roundedBox(0.16, 0.035, len, 0.012, m.base));
      step.position.set(0.07, -0.08, 0);
      g.add(step);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.006, len * 0.9), m.plastico);
      pad.position.set(0.07, -0.06, 0);
      g.add(pad);
      for (const z of [-len * 0.35, len * 0.35]) {
        const arm = roundedBox(0.1, 0.03, 0.04, 0.01, m.negroBrillo);
        arm.position.set(0.02, -0.05, z);
        g.add(arm);
      }
      return g;
    },
  },
  {
    id: 'defensa',
    nombre: 'Defensa delantera (bull bar)',
    categoria: 'Exterior',
    acabado: 'cromo',
    anclaje: (f) => ({ origen: V(0, (f.bajos(0.01) + f.cubierta(0.01)) / 2, f.zAt(0) + 2), direccion: V(0, 0, -1) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const w = f.planta(0) * 0.75;
      const h = (f.cubierta(0.01) - f.bajos(0.01)) * 0.55;
      const z = 0.1;
      const mat = m.base;
      g.add(pintable(tube([[-w, -h, z - 0.04], [-w, h * 0.7, z], [-w * 0.6, h, z + 0.02], [w * 0.6, h, z + 0.02], [w, h * 0.7, z], [w, -h, z - 0.04]], 0.025, mat)));
      g.add(pintable(tube([[-w * 0.95, -h * 0.2, z + 0.01], [w * 0.95, -h * 0.2, z + 0.01]], 0.022, mat)));
      for (const s of [-1, 1]) g.add(pintable(tube([[s * w * 0.35, -h * 0.2, z + 0.01], [s * w * 0.35, h * 0.98, z + 0.02]], 0.02, mat)));
      const plate = roundedBox(w * 1.6, 0.03, 0.1, 0.01, m.negroBrillo);
      plate.position.set(0, -h, z - 0.06);
      g.add(plate);
      return g;
    },
  },
  {
    id: 'ganchoRemolque',
    nombre: 'Gancho de remolque',
    categoria: 'Exterior',
    acabado: 'plastico',
    anclaje: (f) => ({ origen: V(f.planta(0) * 0.45, f.bajos(0.01) + 0.08, f.zAt(0) + 2), direccion: V(0, 0, -1) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 8, 24), m.pinza);
      strap.scale.set(0.7, 1.3, 1);
      strap.position.set(0, -0.06, 0.02);
      g.add(strap);
      g.add(pintable(roundedBox(0.06, 0.03, 0.04, 0.008, m.base)));
      return g;
    },
  },
  {
    id: 'escapesLaterales',
    nombre: 'Escapes laterales',
    categoria: 'Escapes',
    ranura: 'escape',
    simetrica: true,
    acabado: 'cromo',
    anclaje: (f) => {
      const t = f.ejes[1] - (f.radioRueda * 1.6) / f.largo;
      return { origen: V(5, f.bajos(t) + 0.06, f.zAt(t)), direccion: V(-1, 0, 0) };
    },
    construir: (f, m) => {
      const g = new THREE.Group();
      for (const dz of [-0.05, 0.05]) {
        const pipe = pintable(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.12, 20, 1, true), m.base));
        pipe.rotation.z = Math.PI / 2;
        pipe.position.set(0.04, -0.02, dz);
        const inner = new THREE.Mesh(new THREE.CircleGeometry(0.032, 20), m.plastico);
        inner.rotation.y = Math.PI / 2;
        inner.position.set(0.06, -0.02, dz);
        g.add(pipe, inner);
      }
      return g;
    },
  },
  {
    id: 'snorkel',
    nombre: 'Snorkel',
    categoria: 'Exterior',
    acabado: 'negro',
    anclaje: (f) => {
      const t = f.ejes[0] + (f.radioRueda * 1.5) / f.largo;
      return { origen: V(5, f.cubierta(t) - 0.12, f.zAt(t)), direccion: V(-1, 0, 0) };
    },
    construir: (f, m) => {
      const g = new THREE.Group();
      const t = f.ejes[0] + (f.radioRueda * 1.5) / f.largo;
      const tTop = f.techoDesde - 0.02;
      const up = f.techo(tTop) - (f.cubierta(t) - 0.12) - 0.02;
      const back = f.zAt(tTop) - f.zAt(t);
      g.add(pintable(tube([[0.03, 0, 0], [0.05, up * 0.35, back * 0.1], [0.06, up * 0.75, back * 0.6], [0.06, up, back]], 0.04, m.base)));
      const head = pintable(roundedBox(0.1, 0.1, 0.16, 0.03, m.base));
      head.position.set(0.06, up + 0.02, back + 0.05);
      g.add(head);
      const mouth = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.06), m.plastico);
      mouth.position.set(0.06, up + 0.02, back + 0.131);
      g.add(mouth);
      return g;
    },
  },
  {
    id: 'ruedaRepuesto',
    nombre: 'Rueda de repuesto trasera',
    categoria: 'Exterior',
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(0, (f.bajos(0.99) + f.cubierta(0.99)) / 2 + 0.08, f.zAt(1) - 2), direccion: V(0, 0, 1) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const r = f.radioRueda * 0.95;
      const w = buildWheel(r, f.anchoRueda * 0.9, m, 'acero');
      w.rotation.y = Math.PI / 2; // la cara de la llanta mira hacia atrás
      w.position.z = -f.anchoRueda * 0.5 - 0.03;
      g.add(w);
      const cover = pintable(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.72, r * 0.72, 0.02, 40), m.base));
      cover.rotation.x = Math.PI / 2;
      cover.position.z = -f.anchoRueda - 0.04;
      g.add(cover);
      return g;
    },
  },
  {
    id: 'barraAntivuelco',
    nombre: 'Barra deportiva (antivuelco)',
    categoria: 'Exterior',
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(Math.min(0.94, f.techoHasta + 0.1))), direccion: DOWN }),
    construir: (f, m) => {
      const t = Math.min(0.94, f.techoHasta + 0.1);
      const w = f.semiAncho(t) * 0.85;
      const h = Math.max(0.3, f.techo(f.techoHasta) - f.cubierta(t) + 0.04);
      const g = new THREE.Group();
      g.add(pintable(tube([[-w, 0, 0], [-w * 0.95, h * 0.85, 0], [-w * 0.8, h, 0], [w * 0.8, h, 0], [w * 0.95, h * 0.85, 0], [w, 0, 0]], 0.035, m.base)));
      for (const s of [-1, 1]) g.add(pintable(tube([[s * w * 0.9, h * 0.8, 0], [s * w * 0.8, 0, -0.45]], 0.028, m.base)));
      return g;
    },
  },

  // --- Luces ---------------------------------------------------------------
  {
    id: 'neonCian',
    nombre: 'Neón de bajos (cian)',
    categoria: 'Luces',
    ranura: 'neon',
    acabado: 'negro',
    anclaje: (f) => ({ punto: V(0, f.bajos(0.5), f.zAt(0.5)) }),
    construir: (f) => underglow(f, '#25d9ff'),
  },
  {
    id: 'neonMagenta',
    nombre: 'Neón de bajos (magenta)',
    categoria: 'Luces',
    ranura: 'neon',
    acabado: 'negro',
    anclaje: (f) => ({ punto: V(0, f.bajos(0.5), f.zAt(0.5)) }),
    construir: (f) => underglow(f, '#ff2fb3'),
  },
];
