import * as THREE from 'three';
import { box, cyl, tube, pair } from './util.js';

// Paragolpes delanteros y luces auxiliares.

export const paragolpesDelantero = {
  nombre: 'Paragolpes delantero',
  orden: 10,
  reemplaza: ['paragolpesDelantero'], // bloque de serie que se oculta
  variantes: {
    deportivo: {
      nombre: 'Deportivo con splitter',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z - 0.11;
        g.add(box(p.w * 2, h, 0.24, m.pintura, [0, p.y0 + h / 2, zc]));
        g.add(box(p.w * 2 + 0.1, 0.035, 0.34, m.plastico, [0, p.y0 - 0.01, zc + 0.05]));
        g.add(box(p.w * 0.7, h * 0.42, 0.03, m.rejilla, [0, p.y0 + h * 0.36, p.z + 0.005]));
        g.add(pair((sx) => box(p.w * 0.36, h * 0.5, 0.03, m.rejilla, [sx * p.w * 0.66, p.y0 + h * 0.4, p.z + 0.005])));
        return g;
      },
    },
    defensa: {
      nombre: 'Defensa tubular',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z - 0.1;
        g.add(box(p.w * 2 + 0.06, h, 0.22, m.metal, [0, p.y0 + h / 2, zc]));
        const z = p.z + 0.08, top = s.frente[4].y + 0.06, r = 0.035;
        g.add(pair((sx) => tube([sx * p.w * 0.35, p.y1 - 0.02, z], [sx * p.w * 0.35, top, z], r, m.metal)));
        g.add(pair((sx) => tube([sx * p.w * 0.35, top, z], [sx * p.w * 0.12, top + 0.04, z], r, m.metal)));
        g.add(tube([-p.w * 0.12, top + 0.04, z], [p.w * 0.12, top + 0.04, z], r, m.metal));
        g.add(pair((sx) => tube([sx * p.w * 0.35, p.y1 + 0.1, z], [sx * p.w * 0.95, p.y1 - 0.02, z - 0.06], r, m.metal)));
        g.add(pair((sx) => tube([sx * p.w * 0.35, p.y1 - 0.02, z], [sx * p.w * 0.35, p.y1 - 0.02, z - 0.12], r, m.metal)));
        return g;
      },
    },
    rally: {
      nombre: 'Rally con cubrecárter',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z - 0.1;
        g.add(box(p.w * 2, h, 0.22, m.pintura, [0, p.y0 + h / 2, zc]));
        g.add(box(p.w * 1.3, 0.03, 0.6, m.metal, [0, p.y0 - 0.03, zc - 0.1], [-0.12, 0, 0]));
        g.add(pair((sx) => box(p.w * 0.4, h * 0.4, 0.03, m.rejilla, [sx * p.w * 0.55, p.y0 + h * 0.45, p.z + 0.005])));
        g.add(pair((sx) => box(0.035, 0.035, 0.04, m.cromo, [sx * p.w * 0.3, p.y0 + 0.02, p.z + 0.01])));
        return g;
      },
    },
    empujador: {
      nombre: 'Empujador',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, z = p.z + 0.1, top = s.frente[3].y + 0.02, r = 0.03;
        g.add(box(p.w * 2, h, 0.22, m.plastico, [0, p.y0 + h / 2, p.z - 0.1]));
        g.add(pair((sx) => box(0.08, top - p.y0, 0.06, m.plastico, [sx * p.w * 0.4, (top + p.y0) / 2, z])));
        g.add(box(p.w * 0.88, 0.07, 0.06, m.plastico, [0, top - 0.03, z]));
        g.add(box(p.w * 0.88, 0.07, 0.06, m.plastico, [0, p.y0 + h * 0.55, z]));
        g.add(pair((sx) => box(0.04, 0.03, 0.02, sx > 0 ? m.sirenaAzul : m.sirenaRoja, [sx * p.w * 0.2, top - 0.03, z + 0.035])));
        g.add(pair((sx) => tube([sx * p.w * 0.4, p.y0 + h * 0.5, z], [sx * p.w * 0.4, p.y0 + h * 0.5, z - 0.16], r, m.plastico)));
        return g;
      },
    },
    cabrestante: {
      nombre: 'Acero con cabrestante',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0 + 0.04, zc = p.z - 0.08;
        g.add(box(p.w * 2 + 0.14, h, 0.26, m.metal, [0, p.y0 + h / 2 - 0.02, zc]));
        g.add(pair((sx) => box(0.14, h * 0.8, 0.2, m.metal, [sx * (p.w + 0.03), p.y0 + h * 0.4, zc - 0.03], [0, sx * 0.5, 0])));
        g.add(box(0.44, 0.16, 0.14, m.plastico, [0, p.y1 + 0.02, p.z + 0.02]));
        g.add(cyl(0.06, 0.06, 0.32, 8, m.cromo, [0, p.y1 + 0.02, p.z + 0.06], 'x'));
        g.add(pair((sx) => box(0.05, 0.1, 0.08, m.piloto, [sx * p.w * 0.62, p.y0 + h * 0.35, p.z + 0.06])));
        return g;
      },
    },
    labio: {
      nombre: 'Con labio de goma',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z - 0.1;
        g.add(box(p.w * 2, h, 0.22, m.pintura, [0, p.y0 + h / 2, zc]));
        g.add(box(p.w * 2 + 0.04, 0.05, 0.1, m.plastico, [0, p.y0 - 0.01, p.z + 0.02], [-0.3, 0, 0]));
        g.add(box(p.w * 1.1, h * 0.3, 0.03, m.rejilla, [0, p.y0 + h * 0.45, p.z + 0.005]));
        return g;
      },
    },
    clasico: {
      nombre: 'Cromado clásico',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z - 0.1;
        g.add(box(p.w * 2, h * 0.42, 0.2, m.plastico, [0, p.y0 + h * 0.21, zc]));
        g.add(box(p.w * 2 + 0.08, h * 0.6, 0.2, m.cromo, [0, p.y0 + h * 0.7, zc]));
        g.add(pair((sx) => box(0.07, h * 1.1, 0.1, m.cromo, [sx * p.w * 0.45, p.y0 + h * 0.55, p.z + 0.02])));
        g.add(box(0.36, Math.min(0.1, h * 0.36), 0.02, m.matricula, [0, p.y0 + h * 0.2, p.z + 0.005]));
        return g;
      },
    },
  },
};

export const luces = {
  nombre: 'Luces extra',
  orden: 60,
  variantes: {
    auxiliares: {
      nombre: 'Faros auxiliares',
      construir: (s, m) => {
        const p = s.parDelantero;
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * p.w * 0.5, y = p.y1 + 0.07, z = p.z - 0.05;
          g.add(cyl(0.075, 0.075, 0.08, 8, m.plastico, [x, y, z], 'z'));
          g.add(cyl(0.062, 0.062, 0.02, 8, m.faro, [x, y, z + 0.045], 'z'));
          g.add(box(0.03, 0.06, 0.03, m.plastico, [x, y - 0.06, z]));
          return g;
        });
      },
    },
    rally: {
      nombre: 'Focos de rally',
      construir: (s, m) => {
        const f = s.frente;
        const y = (f[1].y + f[3].y) / 2, z = f[1].z + 0.1, W = f[1].x;
        const g = new THREE.Group();
        g.add(box(W * 1.6, 0.03, 0.03, m.metal, [0, y - 0.1, z - 0.03]));
        for (let i = 0; i < 4; i++) {
          const x = (i - 1.5) * W * 0.42;
          g.add(cyl(0.085, 0.07, 0.07, 8, m.plastico, [x, y, z], 'z'));
          g.add(cyl(0.072, 0.072, 0.02, 8, m.faro, [x, y, z + 0.04], 'z'));
          g.add(box(0.025, 0.08, 0.025, m.metal, [x, y - 0.06, z - 0.02]));
        }
        return g;
      },
    },
    sirena: {
      nombre: 'Sirenas',
      construir: (s, m) => {
        const a = s.cab[1][2], b = s.cab[2][2];
        const W = Math.min(a.x, b.x) * 1.6, y = Math.max(a.y, b.y) + 0.05, z = a.z + (b.z - a.z) * 0.3;
        const g = new THREE.Group();
        g.add(box(W, 0.04, 0.22, m.plastico, [0, y, z]));
        g.add(box(W * 0.45, 0.08, 0.2, m.sirenaRoja, [-W * 0.27, y + 0.06, z]));
        g.add(box(W * 0.45, 0.08, 0.2, m.sirenaAzul, [W * 0.27, y + 0.06, z]));
        g.add(box(W * 0.1, 0.08, 0.2, m.cromo, [0, y + 0.06, z]));
        return g;
      },
    },
    taxi: {
      nombre: 'Cartel de taxi',
      construir: (s, m) => {
        const a = s.cab[1][2], b = s.cab[2][2];
        const y = Math.max(a.y, b.y), z = a.z + (b.z - a.z) * 0.35;
        const g = new THREE.Group();
        g.add(box(0.5, 0.025, 0.14, m.plastico, [0, y + 0.012, z]));
        const sign = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.46, 3), m.amarillo);
        sign.rotation.z = Math.PI / 2;
        sign.position.set(0, y + 0.07, z);
        g.add(sign);
        return g;
      },
    },
    barraTecho: {
      nombre: 'Barra de luces en el techo',
      construir: (s, m) => {
        const a = s.cab[1][2];
        const W = a.x * 1.7, y = a.y + 0.08, z = a.z - 0.12;
        const g = new THREE.Group();
        g.add(box(W, 0.09, 0.1, m.plastico, [0, y, z]));
        const n = 4;
        for (let i = 0; i < n; i++) g.add(box((W / n) * 0.8, 0.055, 0.02, m.faro, [-W / 2 + (W * (i + 0.5)) / n, y, z + 0.055]));
        g.add(pair((sx) => box(0.04, 0.08, 0.06, m.plastico, [sx * W * 0.42, y - 0.06, z])));
        return g;
      },
    },
    antiniebla: {
      nombre: 'Antiniebla en el paragolpes',
      construir: (s, m) => {
        const p = s.parDelantero;
        const h = p.y1 - p.y0;
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(box(0.16, 0.08, 0.04, m.plastico, [sx * p.w * 0.7, p.y0 + h * 0.35, p.z + 0.03]));
          g.add(box(0.13, 0.055, 0.02, m.faro, [sx * p.w * 0.7, p.y0 + h * 0.35, p.z + 0.055]));
          return g;
        });
      },
    },
    rotativo: {
      nombre: 'Rotativo naranja',
      construir: (s, m) => {
        const a = s.cab[1][2], b = s.cab[2][2];
        const y = Math.max(a.y, b.y), z = a.z + (b.z - a.z) * 0.3;
        const g = new THREE.Group();
        g.add(cyl(0.1, 0.11, 0.04, 10, m.plastico, [0, y + 0.02, z]));
        g.add(cyl(0.08, 0.09, 0.14, 10, m.intermitente, [0, y + 0.11, z]));
        g.add(cyl(0.06, 0.08, 0.025, 10, m.plastico, [0, y + 0.19, z]));
        return g;
      },
    },
  },
};
