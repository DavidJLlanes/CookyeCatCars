import * as THREE from 'three';
import { box, cyl, tube, pair, sidePoint } from './util.js';

// Alerones, capó, techo, laterales, retrovisores y snorkel.

export const aleron = {
  nombre: 'Alerón',
  orden: 40,
  variantes: {
    labio: {
      nombre: 'Labio en la cola',
      construir: (s, m) => {
        const d = s.deck(0.8);
        return box(d.w * 2, 0.04, 0.22, m.pintura, [0, d.y + 0.03, d.fin + 0.02], [0.28, 0, 0]);
      },
    },
    gt: {
      nombre: 'Alerón GT',
      construir: (s, m) => {
        const a = s.deck(0.55);
        const w = a.w * 2 * 0.98;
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
        const a = s.deck(0.7);
        const g = new THREE.Group();
        g.add(box(a.w * 2.1, 0.06, 0.36, m.pintura, [0, a.y + 0.07, a.fin + 0.06], [0.42, 0, 0]));
        g.add(box(a.w * 2.1, 0.03, 0.06, m.plastico, [0, a.y + 0.15, a.fin - 0.08]));
        return g;
      },
    },
    biplano: {
      nombre: 'Doble plano',
      construir: (s, m) => {
        const a = s.deck(0.55);
        const w = a.w * 2 * 0.98;
        const g = new THREE.Group();
        g.add(box(w, 0.035, 0.26, m.plastico, [0, a.y + 0.22, a.z - 0.02], [0.1, 0, 0]));
        g.add(box(w, 0.035, 0.2, m.pintura, [0, a.y + 0.36, a.z - 0.1], [0.2, 0, 0]));
        g.add(pair((sx) => box(0.03, 0.26, 0.42, m.pintura, [sx * w / 2, a.y + 0.26, a.z - 0.06])));
        g.add(pair((sx) => box(0.05, 0.22, 0.07, m.plastico, [sx * w * 0.28, a.y + 0.11, a.z])));
        return g;
      },
    },
    cisne: {
      nombre: 'Cuello de cisne',
      construir: (s, m) => {
        const a = s.deck(0.6);
        const w = a.w * 2;
        const g = new THREE.Group();
        g.add(box(w, 0.04, 0.32, m.plastico, [0, a.y + 0.3, a.z - 0.12], [0.1, 0, 0]));
        g.add(pair((sx) => tube([sx * w * 0.25, a.y, a.z + 0.04], [sx * w * 0.25, a.y + 0.4, a.z - 0.06], 0.02, m.plastico, 4)));
        g.add(pair((sx) => tube([sx * w * 0.25, a.y + 0.4, a.z - 0.06], [sx * w * 0.25, a.y + 0.33, a.z - 0.16], 0.02, m.plastico, 4)));
        g.add(pair((sx) => box(0.025, 0.14, 0.38, m.plastico, [sx * w / 2, a.y + 0.32, a.z - 0.12])));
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
    turbo: {
      nombre: 'Turbo a la vista',
      construir: (s, m) => {
        const a = s.lerp(s.body, 0, 1, 4, 0.6), b = s.cab[0][0];
        const z = (a.z + b.z) / 2, y = Math.max(a.y, b.y);
        const g = new THREE.Group();
        g.add(box(0.36, 0.05, 0.4, m.rejilla, [0, y + 0.01, z]));
        g.add(cyl(0.11, 0.13, 0.16, 10, m.cromo, [0, y + 0.1, z], 'y'));
        g.add(cyl(0.13, 0.13, 0.03, 10, m.rejilla, [0, y + 0.19, z], 'y'));
        g.add(cyl(0.04, 0.04, 0.22, 6, m.cromo, [0.16, y + 0.07, z - 0.05], 'x'));
        return g;
      },
    },
    compresor: {
      nombre: 'Compresor',
      construir: (s, m) => {
        const a = s.lerp(s.body, 0, 1, 4, 0.6), b = s.cab[0][0];
        const z = (a.z + b.z) / 2, y = Math.max(a.y, b.y);
        const g = new THREE.Group();
        g.add(box(0.3, 0.14, 0.42, m.cromo, [0, y + 0.07, z]));
        for (let i = 0; i < 5; i++) g.add(box(0.32, 0.015, 0.02, m.rejilla, [0, y + 0.04 + i * 0.022, z + 0.21]));
        g.add(box(0.26, 0.12, 0.2, m.rejilla, [0, y + 0.2, z + 0.06]));
        g.add(pair((sx) => box(0.1, 0.02, 0.16, m.cromo, [sx * 0.065, y + 0.27, z + 0.06], [0.4, 0, 0])));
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
    cesta: {
      nombre: 'Cesta de techo',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const L = Math.abs(p1.z - p2.z) * 0.75, W = Math.min(p1.x, p2.x) * 1.8;
        const y = Math.max(p1.y, p2.y) + 0.06, z = (p1.z + p2.z) / 2;
        const g = new THREE.Group();
        g.add(pair((sx) => box(0.06, 0.06, 0.08, m.plastico, [sx * W * 0.4, y - 0.03, z + L * 0.35])));
        g.add(pair((sx) => box(0.06, 0.06, 0.08, m.plastico, [sx * W * 0.4, y - 0.03, z - L * 0.35])));
        const r = 0.015;
        for (const h of [0.01, 0.13]) {
          g.add(pair((sx) => tube([sx * W / 2, y + h, z + L / 2], [sx * W / 2, y + h, z - L / 2], r, m.metal, 4)));
          g.add(pair((sz) => tube([-W / 2, y + h, z + sz * L / 2], [W / 2, y + h, z + sz * L / 2], r, m.metal, 4)));
        }
        for (let i = 0; i <= 5; i++) {
          const zz = z - L / 2 + (L * i) / 5;
          g.add(pair((sx) => tube([sx * W / 2, y, zz], [sx * W / 2, y + 0.13, zz], r * 0.8, m.metal, 4)));
          g.add(tube([-W / 2, y, zz], [W / 2, y, zz], r * 0.8, m.metal, 4));
        }
        // Una bolsa dentro.
        g.add(box(W * 0.5, 0.12, L * 0.4, m.tela, [-W * 0.15, y + 0.07, z + L * 0.1]));
        return g;
      },
    },
    kayak: {
      nombre: 'Kayak',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const W = Math.min(p1.x, p2.x) * 2, y = Math.max(p1.y, p2.y), z = (p1.z + p2.z) / 2;
        const L = Math.max(2.4, Math.abs(p1.z - p2.z) * 1.6);
        const g = new THREE.Group();
        for (const t of [0.25, 0.75]) g.add(box(W, 0.04, 0.06, m.plastico, [0, y + 0.06, p1.z + (p2.z - p1.z) * t]));
        const k = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 4), m.accesorio);
        k.scale.set(0.5, 0.22, L);
        k.position.set(W * 0.18, y + 0.14, z);
        g.add(k);
        g.add(box(0.26, 0.04, 0.4, m.plastico, [W * 0.18, y + 0.24, z]));
        return g;
      },
    },
    surf: {
      nombre: 'Tabla de surf',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const W = Math.min(p1.x, p2.x) * 2, y = Math.max(p1.y, p2.y), z = (p1.z + p2.z) / 2;
        const g = new THREE.Group();
        for (const t of [0.25, 0.75]) g.add(box(W, 0.04, 0.06, m.plastico, [0, y + 0.06, p1.z + (p2.z - p1.z) * t]));
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 10), m.franja);
        b.scale.set(0.55, 0.04, 2.1);
        b.position.set(0, y + 0.1, z);
        g.add(b);
        g.add(box(0.03, 0.01, 1.8, m.accesorio, [0, y + 0.125, z]));
        return g;
      },
    },
    paneles: {
      nombre: 'Paneles solares',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const L = Math.abs(p1.z - p2.z) * 0.85, W = Math.min(p1.x, p2.x) * 1.8;
        const y = Math.max(p1.y, p2.y), z = (p1.z + p2.z) / 2;
        const g = new THREE.Group();
        const nz = Math.max(2, Math.round(L / 0.45));
        for (let i = 0; i < nz; i++) for (const sx of [-1, 1]) {
          const zz = z - L / 2 + (L * (i + 0.5)) / nz;
          g.add(box(W / 2 - 0.03, 0.025, L / nz - 0.03, m.cromo, [sx * W / 4, y + 0.05, zz]));
          g.add(box(W / 2 - 0.06, 0.03, L / nz - 0.06, m.cristal, [sx * W / 4, y + 0.055, zz]));
        }
        g.add(pair((sx) => box(0.04, 0.05, L, m.plastico, [sx * W * 0.45, y + 0.02, z])));
        return g;
      },
    },
    escaleraBomberos: {
      nombre: 'Escalera de bomberos',
      construir: (s, m) => {
        const p1 = s.cab[1][2], p2 = s.cab[2][2];
        const y = Math.max(p1.y, p2.y) + 0.12, z = (p1.z + p2.z) / 2;
        const L = Math.abs(p1.z - p2.z) + 0.9, W = 0.36;
        const g = new THREE.Group();
        g.add(pair((sx) => box(0.05, 0.08, L, m.cromo, [sx * W / 2, y, z - 0.2])));
        for (let i = 0; i < 12; i++) g.add(cyl(0.014, 0.014, W, 4, m.cromo, [0, y, z - 0.2 - L / 2 + (L * (i + 0.5)) / 12], 'x'));
        g.add(pair((sz) => box(0.06, 0.12, 0.06, m.plastico, [0, y - 0.08, z + sz * 0.3])));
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
    tubos: {
      nombre: 'Tubos protectores',
      construir: (s, m) => {
        const { radio: R, z: [zf, zt] } = s.ruedas;
        const z0 = zf - R * 1.25, z1 = zt + R * 1.25;
        const y = s.body[2][1].y - 0.06, x = s.ancho * 0.92;
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(tube([sx * x, y, z0], [sx * x, y, z1], 0.035, m.metal));
          g.add(tube([sx * x, y, z0], [sx * (x - 0.22), y + 0.02, z0 + 0.05], 0.03, m.metal));
          g.add(tube([sx * x, y, z1], [sx * (x - 0.22), y + 0.02, z1 - 0.05], 0.03, m.metal));
          return g;
        });
      },
    },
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
    clasicos: {
      nombre: 'Clásicos en la aleta',
      construir: (s, m) => {
        const p = s.lerp(s.body, 1, 2, 3, 0.35);
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(cyl(0.008, 0.012, 0.12, 4, m.cromo, [sx * p.x, p.y + 0.06, p.z]));
          g.add(cyl(0.045, 0.045, 0.03, 10, m.cromo, [sx * p.x, p.y + 0.14, p.z], 'z'));
          g.add(cyl(0.038, 0.038, 0.01, 10, m.cristal, [sx * p.x, p.y + 0.14, p.z - 0.018], 'z'));
          return g;
        });
      },
    },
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
      // Sube por el lateral delante del parabrisas, cruza el borde de la
      // carrocería y sigue el pilar del parabrisas. Todo sale de los vértices
      // actuales, así que encaja en cualquier base y sigue la deformación.
      construir: (s, m, car) => {
        const c0 = s.cab[0][2], c1 = s.cab[1][2];
        const z = c0.z + 0.02;
        const sh = sidePoint(car, z, 2, 0) ?? s.body[1][2];
        const te = sidePoint(car, z, 2, 1) ?? s.body[1][3];
        const out = 0.065;
        const pts = [
          new THREE.Vector3(sh.x + 0.05, sh.y - 0.14, z),
          new THREE.Vector3(sh.x + 0.05, te.y + 0.04, z),
          new THREE.Vector3(c0.x + out, c0.y + 0.05, c0.z),
          new THREE.Vector3().lerpVectors(c0, c1, 0.82).add(new THREE.Vector3(out, 0, 0)),
        ];
        const r = 0.045;
        const g = new THREE.Group();
        for (let i = 1; i < pts.length; i++) {
          g.add(tube(pts[i - 1].toArray(), pts[i].toArray(), r, m.plastico));
          g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(r * 1.05, 0), m.plastico).translateX(pts[i].x).translateY(pts[i].y).translateZ(pts[i].z));
        }
        // Base atornillada en el lateral y cabeza mirando hacia delante.
        g.add(box(0.04, 0.16, 0.12, m.plastico, [pts[0].x - 0.03, pts[0].y + 0.05, z]));
        const top = pts[3];
        const dir = new THREE.Vector3().subVectors(top, pts[2]).normalize();
        const head = box(0.13, 0.12, 0.2, m.plastico, top.clone().addScaledVector(dir, 0.05).toArray());
        head.position.y += 0.02;
        g.add(head);
        g.add(box(0.1, 0.07, 0.02, m.rejilla, [head.position.x, head.position.y, head.position.z + 0.105]));
        return g;
      },
    },
  },
};
