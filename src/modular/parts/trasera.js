import * as THREE from 'three';
import { box, cyl, pair } from './util.js';
import { buildWheel } from '../wheels.js';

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
