import * as THREE from 'three';
import { box, cyl, pair, segBox, capPoint, sidePoint } from './util.js';
import { LUCES } from '../bases/generator.js';

// Detalles de carrocería: parrilla, faros, aletines, tomas laterales,
// deflectores, parasol y ganchos de remolque.

/** Zona (u, v) de una luz de la base (sus `luces` o las comunes). */
const zona = (car, k) => ({ ...LUCES[k], ...car.base.luces?.[k] });

export const parrilla = {
  nombre: 'Parrilla',
  orden: 12,
  variantes: {
    cromo: {
      nombre: 'Marco cromado',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'rejilla');
        const P = (u, v) => capPoint(car, 'delante', u, v);
        const g = new THREE.Group();
        const d = 0.03;
        const corners = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)].map(([x, y, z]) => [x, y, z + d]);
        for (let i = 0; i < 4; i++) g.add(segBox(corners[i], corners[(i + 1) % 4], 0.035, 0.035, m.cromo));
        const [x, y, z] = P(0.5, (v0 + v1) / 2);
        g.add(box(0.08, 0.05, 0.02, m.cromo, [x, y, z + d + 0.01]));
        return g;
      },
    },
    barras: {
      nombre: 'Barras verticales',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'rejilla');
        const g = new THREE.Group();
        const n = 7;
        for (let i = 0; i < n; i++) {
          const u = u0 + ((u1 - u0) * (i + 0.5)) / n;
          const a = capPoint(car, 'delante', u, v0 + 0.04), b = capPoint(car, 'delante', u, v1 - 0.04);
          a[2] += 0.03; b[2] += 0.03;
          g.add(segBox(a, b, 0.03, 0.025, m.cromo));
        }
        return g;
      },
    },
    panal: {
      nombre: 'Panal deportivo',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'rejilla');
        const g = new THREE.Group();
        const cols = 6, rows = 3;
        for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
          const u = u0 + ((u1 - u0) * (c + 0.5 + (r % 2) * 0.25)) / (cols + 0.25);
          const v = v0 + ((v1 - v0) * (r + 0.5)) / rows;
          const [x, y, z] = capPoint(car, 'delante', u, v);
          g.add(box(0.05, 0.035, 0.03, m.plastico, [x, y, z + 0.03]));
        }
        return g;
      },
    },
    lamas: {
      nombre: 'Lamas horizontales',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'rejilla');
        const g = new THREE.Group();
        const n = 4;
        for (let i = 0; i < n; i++) {
          const v = v0 + ((v1 - v0) * (i + 0.5)) / n;
          const a = capPoint(car, 'delante', u0 + 0.02, v), b = capPoint(car, 'delante', u1 - 0.02, v);
          a[2] += 0.03; b[2] += 0.03;
          g.add(segBox(a, b, 0.025, 0.03, m.cromo));
        }
        return g;
      },
    },
    malla: {
      nombre: 'Malla',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'rejilla');
        const P = (u, v) => {
          const p = capPoint(car, 'delante', u, v);
          p[2] += 0.025;
          return p;
        };
        const g = new THREE.Group();
        for (let i = 0; i <= 5; i++) {
          const v = v0 + ((v1 - v0) * i) / 5;
          g.add(segBox(P(u0, v), P(u1, v), 0.014, 0.014, m.metal));
        }
        for (let i = 0; i <= 10; i++) {
          const u = u0 + ((u1 - u0) * i) / 10;
          g.add(segBox(P(u, v0), P(u, v1), 0.014, 0.014, m.metal));
        }
        return g;
      },
    },
  },
};

export const faros = {
  nombre: 'Faros',
  orden: 13,
  variantes: {
    cejas: {
      nombre: 'Cejas',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [, v1] } = zona(car, 'faro');
        return pair((sx) => {
          const side = sx > 0 ? (u) => u : (u) => 1 - u;
          const a = capPoint(car, 'delante', side(u0 - 0.01), v1 - 0.02), b = capPoint(car, 'delante', side(u1 + 0.01), v1 - 0.2);
          a[2] += 0.05; b[2] += 0.05;
          return segBox(a, b, 0.07, 0.06, m.pintura);
        });
      },
    },
    protectores: {
      nombre: 'Rejillas protectoras',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'faro');
        const g = new THREE.Group();
        for (const flip of [false, true]) {
          const U = (u) => (flip ? 1 - u : u);
          for (let i = 0; i < 4; i++) {
            const u = u0 + ((u1 - u0) * (i + 0.5)) / 4;
            const a = capPoint(car, 'delante', U(u), v0 - 0.02), b = capPoint(car, 'delante', U(u), v1 + 0.02);
            a[2] += 0.06; b[2] += 0.06;
            g.add(segBox(a, b, 0.012, 0.012, m.metal));
          }
          const a = capPoint(car, 'delante', U(u0), (v0 + v1) / 2), b = capPoint(car, 'delante', U(u1), (v0 + v1) / 2);
          a[2] += 0.065; b[2] += 0.065;
          g.add(segBox(a, b, 0.012, 0.012, m.metal));
        }
        return g;
      },
    },
    tapas: {
      nombre: 'Tapas de rally',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0, v1] } = zona(car, 'faro');
        const g = new THREE.Group();
        for (const flip of [false, true]) {
          const U = (u) => (flip ? 1 - u : u);
          const [x, y, z] = capPoint(car, 'delante', U((u0 + u1) / 2), (v0 + v1) / 2);
          const w = Math.abs(capPoint(car, 'delante', U(u1), v0)[0] - capPoint(car, 'delante', U(u0), v0)[0]);
          const h = Math.abs(capPoint(car, 'delante', U(u0), v1)[1] - capPoint(car, 'delante', U(u0), v0)[1]);
          g.add(box(w * 1.08, h * 1.15, 0.03, m.plastico, [x, y, z + 0.04]));
          const ang = Math.atan2(h, w), d = Math.hypot(w, h);
          for (const sg of [1, -1]) g.add(box(d, 0.025, 0.01, m.franja, [x, y, z + 0.06], [0, 0, sg * ang]));
        }
        return g;
      },
    },
    led: {
      nombre: 'Tira de LED',
      construir: (s, m, car) => {
        const { u: [u0, u1], v: [v0] } = zona(car, 'faro');
        const v = Math.max(0.03, v0 - 0.06);
        const g = new THREE.Group();
        for (const flip of [false, true]) {
          const U = (u) => (flip ? 1 - u : u);
          const a = capPoint(car, 'delante', U(u0), v), b = capPoint(car, 'delante', U(u1), v);
          a[2] += 0.02; b[2] += 0.02;
          g.add(segBox(a, b, 0.02, 0.025, m.faro));
        }
        return g;
      },
    },
  },
};

/**
 * Aletines: tira gruesa que sigue el borde de cada aleta. `mat` es el nombre
 * de un material del coche o un material propio; opciones: aletas, ancho,
 * alto, fuera y remache (material de los remaches).
 */
export function flares(remaches, mat = 'plastico', { aletas = ['aletaDelantera', 'aletaTrasera'], ancho = 0.08, alto = 0.1, fuera = 0.03, remache = 'cromo' } = {}) {
  return (s, m, car) => {
    const g = new THREE.Group();
    const M = m[mat] ?? mat, R = m[remache] ?? remache;
    for (const id of aletas) {
      const pts = car.byId[id].verts.map((r) => r[2].clone().add(new THREE.Vector3(fuera, -0.02, 0)));
      g.add(pair((sx) => {
        const h = new THREE.Group();
        for (let i = 1; i < pts.length; i++) {
          const a = pts[i - 1], b = pts[i];
          h.add(segBox([sx * a.x, a.y, a.z], [sx * b.x, b.y, b.z], ancho, alto, M));
          if (remaches) h.add(cyl(0.015, 0.015, 0.02, 6, R, [sx * (a.x + ancho / 2), a.y, a.z], 'x'));
        }
        return h;
      }));
    }
    return g;
  };
}

export const aletines = {
  nombre: 'Aletines',
  orden: 56,
  variantes: {
    anchos: { nombre: 'Anchos', construir: flares(false) },
    remachados: { nombre: 'Remachados', construir: flares(true) },
    pintados: { nombre: 'Pintados', construir: flares(false, 'pintura') },
    acero: { nombre: 'De acero remachados', construir: flares(true, 'metal') },
  },
};

export const tomasLaterales = {
  nombre: 'Tomas laterales',
  orden: 54,
  variantes: {
    branquias: {
      nombre: 'Branquias',
      construir: (s, m, car) => {
        const z0 = s.ruedas.z[0] - s.ruedas.radio * 1.6;
        return pair((sx) => {
          const g = new THREE.Group();
          for (let i = 0; i < 3; i++) {
            const p = sidePoint(car, z0 - i * 0.08, 2, 0.35);
            if (!p) continue;
            g.add(box(0.03, 0.12, 0.035, m.rejilla, [sx * (p.x + 0.01), p.y, p.z], [0, 0, sx * -0.2]));
          }
          return g;
        });
      },
    },
    toma: {
      nombre: 'Toma ante la rueda trasera',
      construir: (s, m, car) => {
        const z = s.ruedas.z[1] + s.ruedas.radio * 1.7;
        const p = sidePoint(car, z, 1, 0.6);
        if (!p) return new THREE.Group();
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(box(0.08, 0.16, 0.34, m.pintura, [sx * (p.x + 0.02), p.y, p.z], [0, sx * 0.12, 0]));
          g.add(box(0.02, 0.12, 0.22, m.rejilla, [sx * (p.x + 0.065), p.y, p.z + 0.04], [0, sx * 0.12, 0]));
          return g;
        });
      },
    },
    rejilla: {
      nombre: 'Rejilla tras la rueda delantera',
      construir: (s, m, car) => {
        const z = s.ruedas.z[0] - s.ruedas.radio * 1.5;
        const p = sidePoint(car, z, 1, 0.55);
        if (!p) return new THREE.Group();
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(box(0.03, 0.14, 0.26, m.cromo, [sx * (p.x + 0.01), p.y, p.z]));
          g.add(box(0.03, 0.1, 0.22, m.rejilla, [sx * (p.x + 0.02), p.y, p.z]));
          return g;
        });
      },
    },
    lamas: {
      nombre: 'Lamas ante la rueda trasera',
      construir: (s, m, car) => {
        const z = s.ruedas.z[1] + s.ruedas.radio * 1.6;
        const g = new THREE.Group();
        for (let i = 0; i < 4; i++) {
          const p = sidePoint(car, z, 1, 0.3 + i * 0.15);
          if (!p) continue;
          g.add(pair((sx) => box(0.04, 0.025, 0.3 - i * 0.04, m.plastico, [sx * (p.x + 0.015), p.y, p.z])));
        }
        return g;
      },
    },
  },
};

/** Deflector sobre el borde de las ventanas, del material y alto dados. */
function windDeflector(mat, alto) {
  return (s, m) => {
    const a = s.cab[1][2], b = s.cab[2][2];
    const len = Math.abs(a.z - b.z);
    const A = [a.x + 0.03, a.y - 0.03, a.z - len * 0.03], B = [b.x + 0.03, b.y - 0.03, b.z + len * 0.03];
    return pair((sx) => segBox([sx * A[0], A[1], A[2]], [sx * B[0], B[1], B[2]], 0.012, alto, m[mat]));
  };
}

export const deflectores = {
  nombre: 'Deflectores de ventana',
  orden: 82,
  variantes: {
    deflectores: { nombre: 'Deflectores', construir: windDeflector('cristal', 0.07) },
    oscuros: { nombre: 'Negros anchos', construir: windDeflector('plastico', 0.1) },
    cromados: { nombre: 'Cromados', construir: windDeflector('cromo', 0.035) },
  },
};

export const parasol = {
  nombre: 'Parasol',
  orden: 83,
  variantes: {
    visera: {
      nombre: 'Visera',
      construir: (s, m) => {
        const a = s.cab[1][2];
        return box(a.x * 2.05, 0.03, 0.24, m.techo, [0, a.y - 0.01, a.z + 0.1], [0.25, 0, 0]);
      },
    },
    tintada: {
      nombre: 'Visera tintada',
      construir: (s, m) => {
        const a = s.cab[1][2];
        return box(a.x * 2.05, 0.02, 0.28, m.cristal, [0, a.y - 0.01, a.z + 0.12], [0.25, 0, 0]);
      },
    },
    focos: {
      nombre: 'Visera con focos',
      construir: (s, m) => {
        const a = s.cab[1][2];
        const g = new THREE.Group();
        g.add(box(a.x * 2.05, 0.03, 0.24, m.techo, [0, a.y - 0.01, a.z + 0.1], [0.25, 0, 0]));
        for (let i = 0; i < 4; i++) {
          const x = (i - 1.5) * a.x * 0.45;
          g.add(box(0.1, 0.06, 0.05, m.plastico, [x, a.y + 0.03, a.z + 0.12]));
          g.add(box(0.08, 0.04, 0.02, m.faro, [x, a.y + 0.03, a.z + 0.15]));
        }
        return g;
      },
    },
  },
};

/** Ganchos delanteros y uno trasero, del material dado. */
function towHooks(mat) {
  return (s, m) => {
    const p = s.parDelantero, r = s.parTrasero;
    const g = new THREE.Group();
    g.add(pair((sx) => box(0.05, 0.08, 0.1, m[mat], [sx * p.w * 0.55, p.y0 + 0.02, p.z + 0.02])));
    g.add(box(0.05, 0.08, 0.1, m[mat], [r.w * 0.55, r.y0 + 0.02, r.z - 0.02]));
    return g;
  };
}

export const ganchos = {
  nombre: 'Ganchos de remolque',
  orden: 25,
  variantes: {
    rojos: { nombre: 'Rojos', construir: towHooks('rojo') },
    amarillos: { nombre: 'Amarillos', construir: towHooks('amarillo') },
    anilla: {
      nombre: 'Anilla cromada',
      construir: (s, m) => {
        const p = s.parDelantero;
        const x = p.w * 0.55, y = p.y0 + 0.04;
        const g = new THREE.Group();
        g.add(cyl(0.015, 0.015, 0.08, 6, m.cromo, [x, y, p.z + 0.02], 'z'));
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 6, 10), m.cromo);
        ring.position.set(x, y, p.z + 0.1);
        ring.rotation.x = Math.PI / 2;
        g.add(ring);
        return g;
      },
    },
  },
};
