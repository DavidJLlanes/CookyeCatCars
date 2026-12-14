import * as THREE from 'three';
import { box, cyl, pair } from './util.js';
import { buildWheel } from '../car/wheels.js';

// Paragolpes traseros, escapes y rueda de repuesto.

export const paragolpesTrasero = {
  nombre: 'Paragolpes trasero',
  orden: 20,
  reemplaza: ['paragolpesTrasero'],
  variantes: {
    difusor: {
      nombre: 'Con difusor',
      construir: (s, m) => {
        const p = s.parTrasero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z + 0.1;
        g.add(box(p.w * 2, h * 0.62, 0.22, m.pintura, [0, p.y1 - h * 0.31, zc]));
        g.add(box(p.w * 1.6, h * 0.38, 0.26, m.plastico, [0, p.y0 + h * 0.19, zc - 0.02]));
        for (let i = 0; i < 5; i++) {
          const x = (i - 2) * p.w * 0.3;
          g.add(box(0.025, h * 0.42, 0.3, m.plastico, [x, p.y0 + h * 0.2, zc - 0.04]));
        }
        g.add(box(0.08, 0.05, 0.02, m.piloto, [0, p.y0 + h * 0.2, p.z - 0.02]));
        return g;
      },
    },
    deportivo: {
      nombre: 'Deportivo con antiniebla',
      construir: (s, m) => {
        const p = s.parTrasero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0, zc = p.z + 0.1;
        g.add(box(p.w * 2, h, 0.22, m.pintura, [0, p.y0 + h / 2, zc]));
        g.add(box(p.w * 1.2, h * 0.35, 0.05, m.plastico, [0, p.y0 + h * 0.18, p.z - 0.005]));
        g.add(box(0.12, 0.06, 0.02, m.sirenaRoja, [0, p.y0 + h * 0.2, p.z - 0.03]));
        g.add(pair((sx) => box(p.w * 0.3, 0.025, 0.02, m.piloto, [sx * p.w * 0.6, p.y1 - 0.06, p.z - 0.005])));
        return g;
      },
    },
    acero: {
      nombre: 'Acero con enganche',
      construir: (s, m) => {
        const p = s.parTrasero;
        const g = new THREE.Group();
        const h = p.y1 - p.y0 + 0.04, zc = p.z + 0.09;
        g.add(box(p.w * 2 + 0.12, h, 0.24, m.metal, [0, p.y0 + h / 2 - 0.02, zc]));
        g.add(box(0.08, 0.06, 0.22, m.metal, [0, p.y0 + 0.04, p.z - 0.08]));
        g.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.045, 0), m.cromo).translateY(p.y0 + 0.1).translateZ(p.z - 0.17));
        g.add(pair((sx) => box(0.05, 0.1, 0.05, m.piloto, [sx * p.w * 0.85, p.y0 + h * 0.5, p.z - 0.03])));
        return g;
      },
    },
  },
};

/** Tubos de escape bajo el paragolpes trasero (x relativas al ancho). */
function exhaust(nombre, xs, { r = 0.045, forma = 'redondo' } = {}) {
  return {
    nombre,
    construir: (s, m) => {
      const p = s.parTrasero;
      const g = new THREE.Group();
      const y = p.y0 + 0.05, z = p.z + 0.06;
      for (const fx of xs) {
        const x = fx * p.w;
        if (forma === 'cuadrado') {
          g.add(box(r * 2.6, r * 1.8, 0.26, m.cromo, [x, y, z]));
          g.add(box(r * 2.1, r * 1.3, 0.02, m.rejilla, [x, y, z - 0.125]));
        } else {
          g.add(cyl(r, r * 1.1, 0.26, 8, m.cromo, [x, y, z], 'z'));
          g.add(cyl(r * 0.72, r * 0.72, 0.02, 8, m.rejilla, [x, y, z - 0.125], 'z'));
        }
      }
      return g;
    },
  };
}

export const escape = {
  nombre: 'Escape',
  orden: 30,
  variantes: {
    simple: exhaust('Un tubo', [-0.55]),
    doble: exhaust('Dos tubos, uno a cada lado', [-0.6, 0.6]),
    dobleIzq: exhaust('Dos tubos juntos', [-0.62, -0.42]),
    centrado: exhaust('Centrado', [-0.09, 0.09], { r: 0.05 }),
    cuadruple: exhaust('Cuatro tubos', [-0.68, -0.48, 0.48, 0.68]),
    cuadrado: exhaust('Rectangulares', [-0.58, 0.58], { forma: 'cuadrado' }),
    lateral: {
      nombre: 'Salida lateral',
      construir: (s, m) => {
        const { radio: R, z: [, zt] } = s.ruedas;
        const z = zt + R * 1.45, y = s.body[2][1].y - 0.08, x = s.ancho * 0.88;
        return pair((sx) => {
          const g = new THREE.Group();
          for (const dz of [-0.06, 0.06]) {
            g.add(cyl(0.035, 0.04, 0.24, 8, m.cromo, [sx * x, y, z + dz], 'x'));
            g.add(cyl(0.026, 0.026, 0.02, 8, m.rejilla, [sx * (x + 0.12), y, z + dz], 'x'));
          }
          return g;
        });
      },
    },
    chimenea: {
      nombre: 'Chimeneas',
      construir: (s, m) => {
        const c = s.cab[s.cab.length - 1];
        const x = c[1].x * 0.85, z = c[1].z - 0.12, y0 = c[1].y - 0.1, y1 = s.cab[2][2].y + 0.3;
        return pair((sx) => {
          const g = new THREE.Group();
          g.add(cyl(0.045, 0.045, y1 - y0, 8, m.cromo, [sx * x, (y0 + y1) / 2, z]));
          g.add(cyl(0.05, 0.05, 0.08, 8, m.cromo, [sx * x, y1 + 0.02, z - 0.01]));
          g.add(box(0.12, 0.25, 0.04, m.metal, [sx * x, y0 + 0.25, z - 0.06]));
          return g;
        });
      },
    },
  },
};

export const portaRueda = {
  nombre: 'Rueda de repuesto',
  orden: 70,
  variantes: {
    ruedaRepuesto: {
      nombre: 'En el portón',
      construir: (s, m, car) => {
        const c = s.cola;
        const R = car.base.ruedas.radio * 0.92, W = car.base.ruedas.ancho * 0.85;
        const wheel = buildWheel(R, W, m, car.design?.llantas, 'tacos');
        wheel.rotation.y = Math.PI / 2;
        const y = Math.max(c[1].y + R * 0.95, (c[1].y + c[3].y) / 2 + 0.06);
        wheel.position.set(0, y, c[0].z - W / 2 - 0.02);
        const g = new THREE.Group();
        g.add(wheel, box(0.1, 0.1, 0.06, m.metal, [0, y, c[0].z - 0.02]));
        return g;
      },
    },
  },
};
