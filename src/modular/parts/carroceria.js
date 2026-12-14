import * as THREE from 'three';
import { box, tube, pair } from './util.js';

// Alerones, capó, techo, laterales, retrovisores y snorkel.

export const aleron = {
  nombre: 'Alerón',
  orden: 40,
  variantes: {
    labio: {
      nombre: 'Labio en la cola',
      construir: (s, m) => {
        const c = s.cola, p = s.body[s.body.length - 2];
        const a = new THREE.Vector3().lerpVectors(p[4], c[4], 0.8);
        return box(c[3].x * 2, 0.04, 0.22, m.pintura, [0, a.y + 0.03, c[4].z + 0.02], [0.28, 0, 0]);
      },
    },
    gt: {
      nombre: 'Alerón GT',
      construir: (s, m) => {
        const n = s.body.length;
        const a = s.lerp(s.body, n - 2, n - 1, 4, 0.55);
        const w = s.body[n - 2][3].x * 2 * 0.98;
        const g = new THREE.Group();
        g.add(box(w, 0.04, 0.3, m.plastico, [0, a.y + 0.3, a.z - 0.04], [0.12, 0, 0]));
        g.add(pair((sx) => box(0.05, 0.3, 0.08, m.plastico, [sx * w * 0.3, a.y + 0.15, a.z])));
        g.add(pair((sx) => box(0.03, 0.16, 0.36, m.pintura, [sx * w / 2, a.y + 0.3, a.z - 0.04])));
        return g;
      },
    },
    pato: {
      nombre: 'Cola de pato',
      construir: (s, m) => {
        const c = s.cola, p = s.body[s.body.length - 2];
        const a = new THREE.Vector3().lerpVectors(p[4], c[4], 0.7);
        const g = new THREE.Group();
        g.add(box(c[3].x * 2.1, 0.06, 0.36, m.pintura, [0, a.y + 0.07, c[4].z + 0.06], [0.42, 0, 0]));
        g.add(box(c[3].x * 2.1, 0.03, 0.06, m.plastico, [0, a.y + 0.15, c[4].z - 0.08]));
        return g;
      },
    },
    techo: {
      nombre: 'En el techo',
      construir: (s, m) => {
        const r = s.cab[2][2];
        return box(r.x * 2, 0.035, 0.26, m.techo, [0, r.y + 0.01, r.z - 0.1], [-0.12, 0, 0]);
      },
    },
  },
};

export const capo = {
  nombre: 'Capó',
  orden: 50,
  variantes: {
    toma: {
      nombre: 'Toma de aire',
      construir: (s, m) => {
        const a = s.lerp(s.body, 0, 1, 4, 0.5), b = s.cab[0][0];
        const z = (a.z + b.z) / 2, y = Math.max(a.y, b.y) + 0.03;
        const g = new THREE.Group();
        g.add(box(0.42, 0.09, 0.5, m.pintura, [0, y, z]));
        g.add(box(0.32, 0.055, 0.02, m.rejilla, [0, y + 0.005, z + 0.25]));
        return g;
      },
    },
    bulto: {
      nombre: 'Capó abultado',
      construir: (s, m) => {
        const a = s.lerp(s.body, 0, 1, 4, 0.3), b = s.cab[0][0];
        const L = a.z - b.z, z = (a.z + b.z) / 2, y = (a.y + b.y) / 2;
        const ang = Math.atan2(b.y - a.y, L);
        const g = new THREE.Group();
        g.add(box(0.5, 0.07, L * 0.9, m.pintura, [0, y + 0.03, z], [ang, 0, 0]));
        g.add(box(0.36, 0.06, L * 0.7, m.pintura, [0, y + 0.07, z - L * 0.06], [ang, 0, 0]));
        return g;
      },
    },
    rejillas: {
      nombre: 'Rejillas laterales',
      construir: (s, m) => {
        const a = s.body[1][3], b = s.cab[0][1];
        const z = (a.z + b.z) / 2, y = (a.y + b.y) / 2 + 0.015;
        return pair((sx) => box(0.24, 0.02, 0.32, m.rejilla, [sx * a.x * 0.62, y, z]));
      },
    },
  },
};

export const techo = {
  nombre: 'Techo',
  orden: 45,
  variantes: {
    baca: {
      nombre: 'Baca',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const L = Math.abs(p1.z - p2.z) * 0.85, W = Math.min(p1.x, p2.x) * 1.8;
        const y = Math.max(p1.y, p2.y), z = (p1.z + p2.z) / 2;
        const g = new THREE.Group();
        g.add(pair((sx) => box(0.05, 0.05, L, m.plastico, [sx * W / 2, y + 0.06, z])));
        g.add(pair((sx) => box(0.06, 0.06, 0.08, m.plastico, [sx * W / 2, y + 0.02, z + L * 0.42])));
        g.add(pair((sx) => box(0.06, 0.06, 0.08, m.plastico, [sx * W / 2, y + 0.02, z - L * 0.42])));
        for (let i = 0; i < 4; i++) g.add(box(W, 0.035, 0.05, m.cromo, [0, y + 0.09, z - L / 2 + (L * (i + 0.5)) / 4]));
        return g;
      },
    },
    cofre: {
      nombre: 'Cofre de techo',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const L = Math.abs(p1.z - p2.z) * 0.72, W = Math.min(p1.x, p2.x) * 1.15;
        const y = Math.max(p1.y, p2.y), z = (p1.z + p2.z) / 2;
        const g = new THREE.Group();
        g.add(pair((sx) => box(0.04, 0.05, L * 0.9, m.plastico, [sx * W * 0.35, y + 0.025, z])));
        g.add(box(W, 0.18, L, m.plastico, [0, y + 0.14, z]));
        g.add(box(W * 0.86, 0.06, L * 0.9, m.plastico, [0, y + 0.25, z]));
        g.add(box(W * 0.6, 0.02, 0.02, m.cromo, [0, y + 0.16, z + L / 2 + 0.005]));
        return g;
      },
    },
    solar: {
      nombre: 'Techo solar',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const y = Math.max(p1.y, p2.y), z = p1.z + (p2.z - p1.z) * 0.32;
        const W = Math.min(p1.x, p2.x) * 1.1, L = Math.min(0.7, Math.abs(p1.z - p2.z) * 0.45);
        const g = new THREE.Group();
        g.add(box(W + 0.05, 0.012, L + 0.05, m.plastico, [0, y + 0.004, z]));
        g.add(box(W, 0.02, L, m.cristal, [0, y + 0.01, z]));
        return g;
      },
    },
    tienda: {
      nombre: 'Tienda de techo',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const L = Math.abs(p1.z - p2.z) * 0.8, W = Math.min(p1.x, p2.x) * 1.9;
        const y = Math.max(p1.y, p2.y), z = (p1.z + p2.z) / 2;
        const g = new THREE.Group();
        g.add(pair((sx) => box(0.05, 0.05, L * 0.9, m.plastico, [sx * W * 0.4, y + 0.03, z])));
        g.add(box(W, 0.06, L, m.plastico, [0, y + 0.08, z]));
        g.add(box(W * 0.96, 0.14, L * 0.96, m.tela, [0, y + 0.18, z]));
        g.add(box(W, 0.05, L, m.plastico, [0, y + 0.27, z]));
        g.add(tube([-W * 0.4, y + 0.05, z + L / 2], [-W * 0.4, y - 0.5, z + L / 2 + 0.25], 0.012, m.metal, 4));
        return g;
      },
    },
    portaesquis: {
      nombre: 'Barras transversales',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const W = Math.min(p1.x, p2.x) * 2.02, y = Math.max(p1.y, p2.y);
        const g = new THREE.Group();
        for (const t of [0.25, 0.7]) {
          const z = p1.z + (p2.z - p1.z) * t;
          g.add(box(W, 0.04, 0.06, m.plastico, [0, y + 0.07, z]));
          g.add(pair((sx) => box(0.06, 0.07, 0.08, m.plastico, [sx * W * 0.46, y + 0.03, z])));
        }
        return g;
      },
    },
  },
};

export const laterales = {
  nombre: 'Laterales',
  orden: 55,
  variantes: {
    faldones: {
      nombre: 'Faldones',
      construir: (s, m) => {
        const { radio: R, z: [zf, zt] } = s.ruedas;
        const z0 = zf - R * 1.25, z1 = zt + R * 1.25;
        const y = s.body[2][1].y, x = s.ancho * 0.86;
        return pair((sx) => box(0.12, 0.14, z0 - z1, m.pintura, [sx * x, y - 0.03, (z0 + z1) / 2]));
      },
    },
    estribos: {
      nombre: 'Estribos',
      construir: (s, m) => {
        const { radio: R, z: [zf, zt] } = s.ruedas;
        const z0 = zf - R * 1.2, z1 = zt + R * 1.2;
        const y = s.body[2][1].y - 0.12, x = s.ancho * 0.9;
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(box(0.2, 0.04, z0 - z1, m.metal, [sx * x, y, (z0 + z1) / 2]));
          g.add(box(0.16, 0.015, (z0 - z1) * 0.94, m.plastico, [sx * x, y + 0.026, (z0 + z1) / 2]));
          for (const t of [0.25, 0.75]) g.add(box(0.05, 0.12, 0.05, m.metal, [sx * (x - 0.12), y + 0.06, z1 + (z0 - z1) * t]));
          return g;
        });
      },
    },
  },
};

/** Retrovisor en el pie del parabrisas. */
function mirror(sport) {
  return (s, m) => {
    const p = new THREE.Vector3().lerpVectors(s.cab[0][1], s.cab[1][1], 0.35);
    return pair((sx) => {
      const g = new THREE.Group();
      const x = sx * (p.x + 0.04), y = p.y + 0.09, z = p.z;
      const w = sport ? 0.16 : 0.15, h = sport ? 0.07 : 0.11;
      g.add(box(0.1, 0.025, 0.05, m.plastico, [sx * (p.x + 0.0), p.y + 0.04, z]));
      g.add(box(w, h, 0.07, m.techo, [x + sx * 0.06, y, z], [0, sx * (sport ? 0.25 : 0.12), 0]));
      g.add(box(w * 0.82, h * 0.74, 0.01, m.cristal, [x + sx * 0.06, y, z - 0.036], [0, sx * (sport ? 0.25 : 0.12), 0]));
      return g;
    });
  };
}

export const retrovisores = {
  nombre: 'Retrovisores',
  orden: 80,
  variantes: {
    normales: { nombre: 'Normales', construir: mirror(false) },
    deportivos: { nombre: 'Deportivos', construir: mirror(true) },
  },
};

export const snorkel = {
  nombre: 'Snorkel',
  orden: 75,
  variantes: {
    snorkel: {
      nombre: 'Snorkel',
      construir: (s, m) => {
        const c0 = s.cab[0][1], c1 = s.cab[1][2];
        const x = s.ancho + 0.03, z = c0.z + 0.05;
        const y0 = s.body[2][2].y - 0.02, y1 = c1.y - 0.08;
        const g = new THREE.Group();
        g.add(tube([x, y0, z], [x, y1, z - 0.04], 0.05, m.plastico));
        g.add(tube([x, y1, z - 0.04], [x - 0.06, y1 + 0.1, c1.z + 0.02], 0.05, m.plastico));
        g.add(box(0.12, 0.13, 0.16, m.plastico, [x - 0.07, y1 + 0.16, c1.z + 0.05]));
        g.add(box(0.1, 0.07, 0.02, m.rejilla, [x - 0.07, y1 + 0.17, c1.z + 0.135]));
        return g;
      },
    },
  },
};
