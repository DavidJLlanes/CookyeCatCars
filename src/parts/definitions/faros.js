import * as THREE from 'three';
import { pintable, roundedBox, ringShape } from '../shapes.js';

// Faros y pilotos en 3D. Cada uno ocupa la ranura 'faros' o 'pilotos': al
// ponerlo se quitan los faros (o pilotos) de serie de la base y el que
// hubiera puesto antes. Se colocan donde van los de serie (frame.montajeLuz).
// El formato de una pieza está explicado en ../catalog.js.
//
// Para añadir un diseño: añade una entrada con lampPart(cual, id, nombre,
// [ancho, alto], interior). interior(g, A, H, m) monta lo de dentro de la
// carcasa en un plano XY centrado (x hacia fuera del coche, z hacia el
// exterior), sobre el fondo de la carcasa.


// Materiales propios de las luces (compartidos por todas las piezas).
const LUZ = {
  rojo: new THREE.MeshStandardMaterial({ color: '#b00000', emissive: '#ff0000', emissiveIntensity: 1.5, roughness: 0.3 }),
  rojoOscuro: new THREE.MeshPhysicalMaterial({ color: '#3a0306', emissive: '#5a0008', emissiveIntensity: 0.6, roughness: 0.15, clearcoat: 1 }),
  ambar: new THREE.MeshStandardMaterial({ color: '#c06000', emissive: '#ff7a00', emissiveIntensity: 1.1, roughness: 0.3 }),
  blanco: new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#f1f6ff', emissiveIntensity: 2.6, roughness: 0.2 }),
  fondo: new THREE.MeshStandardMaterial({ color: '#15171a', metalness: 0.7, roughness: 0.35 }),
  reflector: new THREE.MeshStandardMaterial({ color: '#d9dde2', metalness: 1, roughness: 0.12, side: THREE.DoubleSide }),
  lente: new THREE.MeshPhysicalMaterial({ color: '#dfe8f2', metalness: 0, roughness: 0.02, clearcoat: 1, transparent: true, opacity: 0.22, depthWrite: false }),
  lenteHumo: new THREE.MeshPhysicalMaterial({ color: '#2a0d10', metalness: 0, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.45, depthWrite: false }),
};

const PROFUNDO = 0.16; // fondo de la carcasa (casi todo queda dentro de la chapa)
const SALE = 0.06; // lo que sobresale de la chapa

/** Anillo circular (radio exterior R, grosor t). */
function ringCircle(R, t) {
  const s = new THREE.Shape().absarc(0, 0, R, 0, Math.PI * 2);
  s.holes.push(new THREE.Path().absarc(0, 0, R - t, 0, Math.PI * 2, true));
  return s;
}

/** Tamaño de la unidad para esta base (el catálogo es para un coche medio). */
function sized(f, cual, tamano) {
  const w = f.montajeLuz(cual, tamano).w;
  const k = w / 0.75;
  return [tamano[0] * k, tamano[1]];
}

function lampPart(cual, id, nombre, tamano, interior, { forma = 'caja', humo = false } = {}) {
  return {
    id,
    nombre,
    categoria: cual === 'faros' ? 'Faros' : 'Pilotos',
    ranura: cual,
    simetrica: true,
    acabado: 'negro',
    anclaje: (f) => {
      const M = f.montajeLuz(cual, sized(f, cual, tamano));
      return { origen: M.punto.clone().addScaledVector(M.normal, 1), direccion: M.normal.clone().negate() };
    },
    construir: (f, m) => {
      const [A, H] = sized(f, cual, tamano);
      const M = f.montajeLuz(cual, [A, H]);
      const front = cual === 'faros';
      const unit = new THREE.Group();
      // Carcasa: pintable (negro brillo por defecto, o color carrocería…).
      const r = forma === 'redonda' ? H * 0.5 : Math.min(0.03, H * 0.35);
      // Carcasa abierta por delante (un marco con fondo), para ver el interior.
      const T = 0.014; // grosor del marco
      const shellGeo = forma === 'redonda'
        ? new THREE.ExtrudeGeometry(ringCircle(H * 0.5 + T, T), { depth: PROFUNDO, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3, curveSegments: 40 })
        : new THREE.ExtrudeGeometry(ringShape(A + 2 * T, H + 2 * T, r, T), { depth: PROFUNDO, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 3, curveSegments: 12 });
      shellGeo.translate(0, 0, SALE - PROFUNDO);
      const shell = pintable(new THREE.Mesh(shellGeo, m.base));
      unit.add(shell);
      // Fondo oscuro un poco hundido: da profundidad bajo la lente.
      const back = forma === 'redonda'
        ? new THREE.Mesh(new THREE.CircleGeometry(H * 0.5, 40), LUZ.fondo)
        : roundedBox(A, H, 0.004, Math.min(0.02, H * 0.3), LUZ.fondo);
      back.position.z = SALE - 0.024;
      unit.add(back);
      const inner = new THREE.Group();
      inner.position.z = SALE - 0.022;
      interior(inner, A, H, m);
      unit.add(inner);
      // Lente transparente, a ras del borde de la carcasa.
      const lens = forma === 'redonda'
        ? new THREE.Mesh(new THREE.SphereGeometry(H * 0.5, 40, 12, 0, Math.PI * 2, 0, Math.PI * 0.22), humo ? LUZ.lenteHumo : LUZ.lente)
        : roundedBox(A + 0.004, H + 0.004, 0.012, Math.min(0.02, H * 0.3), humo ? LUZ.lenteHumo : LUZ.lente);
      if (forma === 'redonda') {
        lens.rotation.x = Math.PI / 2;
        lens.scale.y = 0.4;
        lens.position.z = SALE - 0.006 - H * 0.5 * 0.4 * Math.cos(Math.PI * 0.22);
      } else lens.position.z = SALE + 0.002;
      lens.renderOrder = 2;
      unit.add(lens);
      // Orientación: mira hacia donde apunta el frontal en esa esquina.
      const n = M.normal;
      unit.rotation.order = 'YXZ';
      unit.rotation.y = Math.atan2(n.x, n.z) * 0.55;
      unit.rotation.x = (front ? -1 : 1) * Math.atan(M.inclinacion) * 0.8;
      return unit;
    },
  };
}

// --- Piezas de interior ----------------------------------------------------

/** Proyector: copa cromada y lente abombada. */
function projector(r, m) {
  const g = new THREE.Group();
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.25, r * 0.7, 0.02, 32, 1, true), LUZ.reflector);
  cup.rotation.x = Math.PI / 2;
  cup.position.z = 0.002;
  const lens = new THREE.Mesh(new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), m.faro);
  lens.rotation.x = Math.PI / 2;
  lens.scale.y = 0.55;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(r * 1.25, 0.004, 8, 32), m.cromo);
  ring.position.z = 0.012;
  g.add(cup, lens, ring);
  return g;
}

/** Coloca un objeto y lo devuelve. */
function at(o, x, y, z) {
  o.position.set(x, y, z);
  return o;
}

/** Tira de LED (caja fina y luminosa). */
function strip(w, h, mat, x = 0, y = 0, rot = 0) {
  const s = roundedBox(w, h, 0.01, Math.min(w, h) * 0.45, mat);
  s.position.set(x, y, 0.006);
  s.rotation.z = rot;
  return s;
}

/** Anillo luminoso. */
function halo(r, t, mat, x = 0, y = 0) {
  const h = new THREE.Mesh(new THREE.TorusGeometry(r, t, 10, 48), mat);
  h.position.set(x, y, 0.008);
  return h;
}

// --- Catálogo ----------------------------------------------------------------

export default [
  lampPart('faros', 'faroProyectores', 'Faros de doble proyector', [0.4, 0.15], (g, A, H, m) => {
    const r = H * 0.3;
    g.add(at(projector(r, m), -A * 0.18, -H * 0.06, 0));
    g.add(at(projector(r * 0.8, m), A * 0.16, -H * 0.06, 0));
    g.add(strip(A * 0.86, H * 0.1, LUZ.blanco, 0, H * 0.36));
    g.add(strip(H * 0.08, H * 0.6, LUZ.blanco, A * 0.43, H * 0.08));
  }),
  lampPart('faros', 'faroRedondo', 'Faros redondos clásicos', [0.22, 0.22], (g, A, H, m) => {
    const cup = new THREE.Mesh(new THREE.SphereGeometry(H * 0.46, 32, 12, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5), LUZ.reflector);
    cup.rotation.x = Math.PI / 2;
    cup.scale.y = 0.35;
    g.add(cup);
    g.add(at(projector(H * 0.16, m), 0, 0, 0.004));
    g.add(halo(H * 0.4, 0.008, LUZ.blanco));
    const bezel = new THREE.Mesh(new THREE.TorusGeometry(H * 0.5 + 0.01, 0.014, 12, 48), m.cromo);
    bezel.position.z = 0.028;
    g.add(bezel);
  }, { forma: 'redonda' }),
  lampPart('faros', 'faroLedFino', 'Faros LED finos', [0.5, 0.075], (g, A, H) => {
    g.add(strip(A * 0.94, H * 0.22, LUZ.blanco, 0, H * 0.22));
    for (let i = 0; i < 4; i++) {
      const c = roundedBox(H * 0.36, H * 0.36, 0.02, 0.004, LUZ.reflector);
      c.position.set(-A * 0.3 + i * A * 0.16, -H * 0.15, 0.006);
      g.add(c);
      const d = roundedBox(H * 0.22, H * 0.22, 0.022, 0.003, LUZ.blanco);
      d.position.copy(c.position);
      g.add(d);
    }
  }),
  lampPart('faros', 'faroCuadruple', 'Faros de cuatro ópticas', [0.36, 0.17], (g, A, H, m) => {
    for (const [x, y] of [[-0.25, 0.22], [0.25, 0.22], [-0.25, -0.22], [0.25, -0.22]]) {
      const cup = roundedBox(A * 0.44, H * 0.4, 0.02, 0.01, LUZ.reflector);
      cup.position.set(x * A, y * H, 0.004);
      g.add(cup);
      g.add(at(projector(H * 0.13, m), x * A, y * H, 0.01));
    }
    const bar = roundedBox(A * 0.95, 0.008, 0.02, 0.003, m.cromo);
    bar.position.z = 0.01;
    g.add(bar);
    g.add(strip(A * 0.9, H * 0.06, LUZ.ambar, 0, -H * 0.47));
  }),

  lampPart('pilotos', 'pilotoLed', 'Pilotos LED ahumados', [0.42, 0.11], (g, A, H) => {
    g.add(strip(A * 0.92, H * 0.14, LUZ.rojo, 0, H * 0.26));
    g.add(strip(A * 0.7, H * 0.1, LUZ.rojo, A * 0.1, -H * 0.05));
    g.add(strip(A * 0.25, H * 0.16, LUZ.blanco, -A * 0.3, -H * 0.3));
  }, { humo: true }),
  lampPart('pilotos', 'pilotoRedondoDoble', 'Pilotos de doble aro', [0.42, 0.17], (g, A, H, m) => {
    for (const x of [-0.24, 0.24]) {
      g.add(halo(H * 0.34, 0.014, LUZ.rojo, x * A, 0));
      const c = new THREE.Mesh(new THREE.CircleGeometry(H * 0.18, 32), LUZ.rojoOscuro);
      c.position.set(x * A, 0, 0.004);
      g.add(c);
      const b = new THREE.Mesh(new THREE.TorusGeometry(H * 0.44, 0.006, 8, 40), m.cromo);
      b.position.set(x * A, 0, 0.01);
      g.add(b);
    }
  }),
  lampPart('pilotos', 'pilotoVertical', 'Pilotos verticales', [0.15, 0.36], (g, A, H) => {
    for (let i = 0; i < 4; i++) g.add(strip(A * 0.75, H * 0.05, LUZ.rojo, 0, H * (0.38 - i * 0.14)));
    g.add(strip(A * 0.75, H * 0.12, LUZ.blanco, 0, -H * 0.24));
    g.add(strip(A * 0.75, H * 0.06, LUZ.ambar, 0, -H * 0.42));
  }, { humo: true }),
];
