import * as THREE from 'three';
import { box, cyl, tube, pair } from './util.js';

// Antena, faldillas, caja del pickup y accesorios traseros.

export const antena = {
  nombre: 'Antena',
  orden: 85,
  variantes: {
    aleta: {
      nombre: 'Aleta de tiburón',
      construir: (s, m) => {
        const r = s.cab[2][2];
        const g = new THREE.Group();
        const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 4, 1), m.techo);
        fin.scale.set(0.5, 1, 1);
        fin.rotation.set(-Math.PI / 2 + 0.35, 0, 0);
        fin.position.set(0, r.y + 0.035, r.z + 0.14);
        g.add(fin);
        return g;
      },
    },
    larga: {
      nombre: 'Antena larga',
      construir: (s, m) => {
        const c = s.cab[0][1];
        const x = -(c.x + 0.02), y = c.y, z = c.z - 0.05;
        const g = new THREE.Group();
        g.add(cyl(0.025, 0.03, 0.04, 6, m.plastico, [x, y + 0.02, z]));
        g.add(tube([x, y, z], [x, y + 0.9, z - 0.18], 0.006, m.plastico, 4));
        return g;
      },
    },
    bola: {
      nombre: 'Con bola',
      construir: (s, m) => {
        const c = s.cab[0][1];
        const x = -(c.x + 0.02), y = c.y, z = c.z - 0.05;
        const g = new THREE.Group();
        g.add(cyl(0.025, 0.03, 0.04, 6, m.plastico, [x, y + 0.02, z]));
        g.add(tube([x, y, z], [x, y + 0.55, z - 0.05], 0.006, m.plastico, 4));
        const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(0.05, 1), m.accesorio);
        ball.position.set(x, y + 0.58, z - 0.055);
        g.add(ball);
        return g;
      },
    },
    cb: {
      nombre: 'Emisora en el paragolpes',
      construir: (s, m) => {
        const p = s.parTrasero;
        const x = -p.w * 0.85, y = p.y1, z = p.z + 0.06;
        const g = new THREE.Group();
        g.add(box(0.06, 0.04, 0.06, m.metal, [x, y + 0.02, z]));
        g.add(cyl(0.02, 0.02, 0.12, 6, m.plastico, [x, y + 0.1, z]));
        g.add(tube([x, y + 0.16, z], [x, y + 1.7, z + 0.1], 0.007, m.plastico, 4));
        return g;
      },
    },
  },
};

/**
 * Faldillas tras cada rueda: material (nombre o material propio), alto (en
 * radios) y placa (true = cromada, o su material). Opciones: ruedas (índices
 * de eje), ancho (en anchos de rueda) y extra(g, centro, medidas) para
 * dibujar encima.
 */
export function mudflaps(mat, alto = 0.75, placa = false, { ruedas = [0, 1], ancho = 0.9, extra } = {}) {
  return (s, m) => {
    const { radio: R, ancho: W, x, z } = s.ruedas;
    const y = R * (0.925 - alto / 2);
    const M = m[mat] ?? mat, P = placa === true ? m.cromo : m[placa] ?? placa;
    const g = new THREE.Group();
    for (const i of ruedas) {
      const zz = z[i] - R * 1.1;
      g.add(pair((sx) => box(W * ancho, R * alto, 0.03, M, [sx * x, y, zz])));
      if (placa) g.add(pair((sx) => box(W * 0.5, R * 0.12, 0.012, P, [sx * x, y - R * alto * 0.25, zz - 0.02])));
      if (extra) g.add(pair((sx) => {
        const h = new THREE.Group();
        extra(h, [sx * x, y, zz - 0.02], { R, W: W * ancho, H: R * alto, m });
        return h;
      }));
    }
    return g;
  };
}

export const faldillas = {
  nombre: 'Faldillas',
  orden: 57,
  variantes: {
    faldillas: { nombre: 'Faldillas tras las ruedas', construir: mudflaps('plastico') },
    rojas: { nombre: 'Rojas', construir: mudflaps('rojo') },
    largas: { nombre: 'Largas con placa', construir: mudflaps('plastico', 0.85, true) },
  },
};

export const caja = {
  nombre: 'Caja de carga',
  orden: 65,
  disponible: (car) => !!car.byId.cajaLateral,
  variantes: {
    lona: {
      nombre: 'Lona',
      construir: (s, m, car) => {
        const l = car.byId.cajaLateral.verts, f = car.byId.cajaFrontal.verts;
        const top = l[0][2].y, W = l[0][0].x * 2;
        const z0 = f[0][0].z, z1 = car.byId.porton.verts[1][0].z;
        return box(W, 0.03, z0 - z1, m.tela, [0, top + 0.005, (z0 + z1) / 2]);
      },
    },
    grua: {
      nombre: 'Grúa',
      construir: (s, m, car) => {
        const l = car.byId.cajaLateral.verts;
        const y = l[0][0].y, zp = car.byId.porton.verts[1][0].z;
        const z = zp + 0.35;
        const g = new THREE.Group();
        g.add(box(0.3, 0.2, 0.3, m.accesorio, [0, y + 0.1, z]));
        g.add(cyl(0.08, 0.08, 0.2, 8, m.metal, [0, y + 0.25, z]));
        g.add(tube([0, y + 0.3, z], [0, y + 1.0, z - 0.9], 0.06, m.accesorio));
        g.add(tube([0, y + 1.0, z - 0.9], [0, y + 0.4, z - 0.95], 0.008, m.plastico, 4));
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 8, Math.PI * 1.4), m.metal);
        hook.position.set(0, y + 0.36, z - 0.95);
        g.add(hook);
        g.add(box(0.06, 0.1, 0.06, m.intermitente, [0, y + 0.36, z + 0.05]));
        return g;
      },
    },
    antivuelco: {
      nombre: 'Barra antivuelco',
      construir: (s, m, car) => {
        const l = car.byId.cajaLateral.verts;
        const W = l[0][0].x - 0.06, y = l[0][2].y, z = car.byId.cajaFrontal.verts[1][0].z - 0.18;
        const top = s.cab[2][2].y + 0.06, r = 0.035;
        const g = new THREE.Group();
        g.add(pair((sx) => tube([sx * W, y, z], [sx * W * 0.9, top, z], r, m.metal)));
        g.add(tube([-W * 0.9, top, z], [W * 0.9, top, z], r, m.metal));
        g.add(pair((sx) => cyl(0.06, 0.06, 0.05, 8, m.faro, [sx * W * 0.4, top + 0.07, z + 0.03], 'z')));
        g.add(pair((sx) => box(0.13, 0.13, 0.06, m.plastico, [sx * W * 0.4, top + 0.07, z])));
        return g;
      },
    },
    herramientas: {
      nombre: 'Caja de herramientas',
      construir: (s, m, car) => {
        const l = car.byId.cajaLateral.verts;
        const top = l[0][2].y, W = l[0][0].x * 2;
        const z = car.byId.cajaFrontal.verts[1][0].z - 0.17;
        const g = new THREE.Group();
        g.add(box(W + 0.04, 0.16, 0.3, m.cromo, [0, top + 0.06, z]));
        g.add(box(W * 0.9, 0.01, 0.01, m.rejilla, [0, top + 0.12, z - 0.151]));
        g.add(pair((sx) => box(0.06, 0.02, 0.02, m.plastico, [sx * W * 0.3, top + 0.09, z - 0.16])));
        return g;
      },
    },
    tapa: {
      nombre: 'Tapa rígida',
      construir: (s, m, car) => {
        const l = car.byId.cajaLateral.verts, f = car.byId.cajaFrontal.verts;
        const top = l[0][2].y, W = l[0][0].x * 2;
        const z0 = f[0][0].z, z1 = car.byId.porton.verts[1][0].z;
        const g = new THREE.Group();
        g.add(box(W + 0.02, 0.05, z0 - z1, m.pintura, [0, top + 0.02, (z0 + z1) / 2]));
        g.add(box(0.2, 0.02, 0.03, m.cromo, [0, top + 0.03, z1 - 0.01]));
        return g;
      },
    },
  },
};

export const accesorioTrasero = {
  nombre: 'Accesorio trasero',
  orden: 72,
  // Solo si la cabina llega hasta la cola (no en berlinas ni pickups).
  disponible: (car) => {
    const c = car.byId.cabina.rest, b = car.byId.carroceria.rest;
    return !car.byId.cajaLateral && c[c.length - 1][0].z - b[b.length - 1][0].z < 0.35;
  },
  variantes: {
    escalera: {
      nombre: 'Escalera',
      construir: (s, m) => {
        const c = s.cola, r = s.cab[s.cab.length - 1];
        const x = -(c[2].x - 0.2), z = Math.min(c[2].z, r[2].z) - 0.06;
        const y0 = c[1].y + 0.05, y1 = s.cab[2][2].y + 0.02;
        const g = new THREE.Group();
        for (const dx of [-0.12, 0.12]) g.add(tube([x + dx, y0, z], [x + dx, y1, z], 0.016, m.metal));
        for (let y = y0 + 0.12; y < y1 - 0.05; y += 0.16) g.add(tube([x - 0.12, y, z], [x + 0.12, y, z], 0.012, m.metal));
        g.add(tube([x + 0.12, y1, z], [x + 0.12, y1, z + 0.3], 0.016, m.metal));
        g.add(tube([x - 0.12, y1, z], [x - 0.12, y1, z + 0.3], 0.016, m.metal));
        return g;
      },
    },
    bidones: {
      nombre: 'Bidones',
      construir: (s, m) => {
        // De pie sobre el paragolpes trasero, en las esquinas.
        const p = s.parTrasero;
        const y = p.y1 + 0.16, z = p.z + 0.12, x = p.w * 0.72;
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(box(0.16, 0.3, 0.1, m.rojo, [sx * x, y, z]));
          g.add(box(0.04, 0.05, 0.04, m.plastico, [sx * (x - 0.05), y + 0.17, z]));
          g.add(box(0.18, 0.03, 0.12, m.metal, [sx * x, y - 0.16, z + 0.01]));
          return g;
        });
      },
    },
    portabicis: {
      nombre: 'Portabicis',
      construir: (s, m) => {
        const c = s.cola;
        const y = c[1].y + 0.1, z = c[0].z - 0.12, W = c[1].x * 1.2;
        const g = new THREE.Group();
        g.add(box(0.06, 0.06, 0.2, m.metal, [0, y - 0.12, z + 0.08]));
        g.add(tube([0, y - 0.12, z], [0, y + 0.45, z], 0.025, m.metal));
        g.add(box(W, 0.04, 0.04, m.metal, [0, y + 0.42, z]));
        // Una bici esquemática: dos ruedas y un cuadro.
        const bz = z - 0.08, by = y + 0.32;
        for (const sx of [-1, 1]) {
          const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 4, 12), m.plastico);
          wheel.position.set(sx * 0.36, by, bz);
          g.add(wheel);
        }
        g.add(tube([-0.36, by, bz], [0, by + 0.18, bz], 0.014, m.franja));
        g.add(tube([0, by + 0.18, bz], [0.36, by, bz], 0.014, m.franja));
        g.add(tube([-0.05, by, bz], [0, by + 0.18, bz], 0.014, m.franja));
        return g;
      },
    },
    planchas: {
      nombre: 'Planchas de arena',
      construir: (s, m) => {
        const c = s.cola, r = s.cab[s.cab.length - 1];
        const z = Math.min(c[2].z, r[2].z) - 0.04;
        const y0 = c[1].y + 0.12, y1 = Math.max(y0 + 0.45, s.cab[2][2].y - 0.25);
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * 0.22;
          g.add(box(0.28, y1 - y0, 0.03, m.accesorio, [x, (y0 + y1) / 2, z]));
          for (let y = y0 + 0.08; y < y1 - 0.04; y += 0.1) g.add(box(0.2, 0.025, 0.02, m.plastico, [x, y, z - 0.02]));
          return g;
        });
      },
    },
    cofre: {
      nombre: 'Cofre de enganche',
      construir: (s, m) => {
        const c = s.cola, p = s.parTrasero;
        const W = c[1].x * 1.5, z = p.z - 0.32;
        const g = new THREE.Group();
        g.add(box(0.06, 0.06, 0.3, m.metal, [0, p.y0 + 0.05, p.z - 0.12]));
        g.add(box(W, 0.04, 0.42, m.metal, [0, p.y0 + 0.1, z]));
        g.add(box(W * 0.95, 0.36, 0.38, m.plastico, [0, p.y0 + 0.3, z]));
        g.add(box(W * 0.5, 0.02, 0.02, m.cromo, [0, p.y0 + 0.36, z - 0.195]));
        g.add(pair((sx) => box(0.06, 0.04, 0.02, m.piloto, [sx * W * 0.42, p.y0 + 0.2, z - 0.195])));
        return g;
      },
    },
  },
};
