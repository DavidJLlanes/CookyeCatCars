import * as THREE from 'three';
import {
  rng, mat, glow, box, cyl, cone, ball, mesh, at, group, ground, scatter, ring,
  tree, pine, rock, mountain, building, lamp, cactus, palm, fence, tires, flag, sky,
} from './kit.js';

// Escenarios de fondo, en el mismo estilo low-poly que los coches.
//
// Formato de un escenario:
//   {
//     nombre,
//     entorno: clave de core/environments.js que mejor le va (luz y reflejos)
//     cielo: [arriba, horizonte]   degradado del fondo
//     niebla: [color, cerca, lejos] para fundir el suelo con el cielo
//     estrellas: true              puntos de luz en el cielo (noche)
//     construir(r) → Group         r: números al azar con semilla
//   }
// Deja libre el círculo central (unos 6 m): ahí está el coche.
// Para un escenario nuevo: una entrada más; el panel lo muestra solo.

export const ESCENARIOS = {
  estudio: { nombre: 'Estudio (sin escenario)' },

  ciudad: {
    nombre: 'Ciudad',
    entorno: 'nublado',
    cielo: ['#7fb2e5', '#dce8f2'],
    niebla: ['#dce8f2', 25, 70],
    construir: (r) => group(
      ground(r, { colores: ['#8c9097', '#868a91', '#92969d'], lomas: 0, llano: 60 }),
      box(60, 0.02, 6, mat('#3a3d42'), [0, 0.01, 0]), // calle
      ...Array.from({ length: 12 }, (_, i) => box(1.6, 0.025, 0.18, mat('#f4f4f0'), [-26 + i * 4.8, 0.03, 0])),
      box(60, 0.16, 2, mat('#b4b8bf'), [0, 0.08, 4]), box(60, 0.16, 2, mat('#b4b8bf'), [0, 0.08, -4]), // aceras
      ...[-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => at(building(r, { color: r.pick(['#d9cbb8', '#c9cdd4', '#e6d3c3', '#b9c4cf', '#d8b4a0']) }), -24 + i * 6, s * 9.5, s > 0 ? Math.PI : 0))),
      ...[-1, 1].flatMap((s) => [-20, -10, 10, 20].map((x) => at(lamp(), x, s * 4.6, s > 0 ? Math.PI / 2 : -Math.PI / 2))),
      ...[-1, 1].flatMap((s) => [-15, 15].map((x) => at(tree(r), x, s * 4.4, 0, 0.7))),
    ),
  },

  bosque: {
    nombre: 'Bosque',
    entorno: 'nublado',
    cielo: ['#8ec5e8', '#e3efe6'],
    niebla: ['#d9e8dc', 22, 60],
    construir: (r) => group(
      ground(r, { colores: ['#6fa152', '#77aa58', '#68984c'], lomas: 2 }),
      scatter(r, 70, 9, 40, (rr) => (rr() < 0.5 ? pine(rr) : tree(rr))),
      scatter(r, 18, 7, 30, (rr) => rock(rr)),
      scatter(r, 30, 6.5, 25, (rr) => group(cone(0.25, 0.4, 5, mat(rr.pick(['#e0525c', '#f2c12e', '#ffffff'])), [0, 0.35, 0]), cyl(0.05, 0.05, 0.3, 4, mat('#4f8f3f'), [0, 0.15, 0]))),
    ),
  },

  playa: {
    nombre: 'Playa',
    entorno: 'atardecer',
    cielo: ['#5fb4f0', '#fde3b8'],
    niebla: ['#f6e3c4', 30, 80],
    construir: (r) => group(
      ground(r, { colores: ['#ead7a6', '#e3cf9c', '#efdcae'], lomas: 0.5 }),
      mesh(new THREE.CircleGeometry(60, 32, Math.PI * 0.62, Math.PI * 0.76), mat('#2f9fd8', { roughness: 0.25, metalness: 0.1 }), [0, 0.06, -6], [-Math.PI / 2, 0, 0]),
      scatter(r, 9, 9, 22, (rr) => palm(rr)),
      at(group(cyl(0.05, 0.05, 2.4, 5, mat('#f4f4f0'), [0, 1.2, 0]), cone(1.4, 0.6, 8, mat('#e0525c'), [0, 2.4, 0])), 7, 4),
      at(group(box(1.8, 0.08, 0.7, mat('#2f6fe4'), [0, 0.3, 0]), box(0.08, 0.3, 0.7, mat('#f4f4f0'), [-0.8, 0.15, 0]), box(0.08, 0.3, 0.7, mat('#f4f4f0'), [0.8, 0.15, 0])), 7.8, 2.6, 0.4),
      ball(0.35, mat('#ff7a00'), [-6.5, 0.35, 5]),
      ball(3.2, glow('#ffcf6b', 1.6), [-18, 9, -60]),
    ),
  },

  desierto: {
    nombre: 'Desierto',
    entorno: 'atardecer',
    cielo: ['#f29a52', '#fde0b0'],
    niebla: ['#f6d3a4', 25, 75],
    construir: (r) => group(
      ground(r, { colores: ['#e3b36e', '#dba862', '#e8bd7c'], lomas: 2.5 }),
      scatter(r, 22, 8, 34, (rr) => cactus(rr)),
      scatter(r, 12, 8, 30, (rr) => rock(rr, '#b9774a')),
      ring(5, 42, () => group(cyl(6, 8, 9, 6, mat('#c26a3c'), [0, 4.5, 0]), cyl(6.2, 6, 0.8, 6, mat('#a8552d'), [0, 9.2, 0])), 0.4),
      scatter(r, 5, 12, 20, (rr) => group(ball(0.5, mat('#c9a165'), [0, 0.5, 0]), ball(0.4, mat('#b8915a'), [0.5, 0.35, 0.2]))),
    ),
  },

  nieve: {
    nombre: 'Montaña nevada',
    entorno: 'nublado',
    cielo: ['#9cc6ec', '#eef4fa'],
    niebla: ['#eef4fa', 22, 70],
    construir: (r) => group(
      ground(r, { colores: ['#f4f7fb', '#e8eef5', '#dfe7f0'], lomas: 2.2 }),
      scatter(r, 45, 9, 36, (rr) => pine(rr, true)),
      ring(7, 46, () => mountain(r)),
      scatter(r, 6, 7, 14, (rr) => group(ball(0.45, mat('#ffffff'), [0, 0.45, 0]), ball(0.32, mat('#ffffff'), [0, 1.05, 0]), ball(0.24, mat('#ffffff'), [0, 1.5, 0]), cone(0.06, 0.25, 5, mat('#ff7a00'), [0, 1.5, 0.3], [Math.PI / 2, 0, 0]))),
    ),
  },

  taller: {
    nombre: 'Taller',
    entorno: 'estudioClaro',
    cielo: ['#3a3f47', '#5b6069'],
    niebla: ['#4a4f57', 20, 40],
    construir: (r) => group(
      mesh(new THREE.PlaneGeometry(26, 26), mat('#7d8188', { roughness: 0.6 }), [0, 0, 0], [-Math.PI / 2, 0, 0]),
      ...[[0, -12, 0], [0, 12, Math.PI], [-12, 0, Math.PI / 2], [12, 0, -Math.PI / 2]].map(([x, z, a]) => at(group(box(24, 6, 0.3, mat('#d8d2c6'), [0, 3, 0]), box(24, 1.2, 0.32, mat('#ff7a00'), [0, 0.6, 0.01])), x, z, a)),
      at(group(...Array.from({ length: 3 }, (_, k) => box(4, 0.1, 0.8, mat('#5b6069'), [0, 0.6 + k * 0.9, 0])), box(0.1, 2.6, 0.8, mat('#3a3d44'), [-2, 1.3, 0]), box(0.1, 2.6, 0.8, mat('#3a3d44'), [2, 1.3, 0]), ...Array.from({ length: 6 }, (_, k) => box(0.4, 0.4, 0.4, mat(r.pick(['#d21f26', '#1d5fd8', '#f2b705'])), [-1.6 + k * 0.6, 0.85 + (k % 3) * 0.9, 0]))), 0, -11.2),
      at(tires(4), -8, -9), at(tires(3), -7.1, -9.4), at(tires(5), 8.5, -8.8),
      at(group(box(0.9, 1.1, 0.6, mat('#d21f26'), [0, 0.55, 0]), box(0.95, 0.08, 0.65, mat('#3a3d44'), [0, 0.8, 0])), 9, 6, -0.6),
      at(group(box(0.3, 2, 0.3, mat('#2f6fe4'), [0, 1, 0]), box(1.8, 0.12, 0.5, mat('#2f6fe4'), [0.8, 0.5, 0])), -9.5, 5),
      ...[-6, 0, 6].map((x) => box(1.6, 0.1, 0.4, glow('#fff6d8', 1.3), [x, 5.9, 0])),
    ),
  },

  circuito: {
    nombre: 'Boxes del circuito',
    entorno: 'nublado',
    cielo: ['#6fa8e0', '#e2ecf4'],
    niebla: ['#e2ecf4', 28, 75],
    construir: (r) => group(
      ground(r, { colores: ['#78ad5a', '#6fa152'], lomas: 0.6, llano: 14 }),
      box(70, 0.02, 9, mat('#3d4046'), [0, 0.01, 0]),
      ...Array.from({ length: 24 }, (_, i) => box(1.5, 0.05, 0.4, mat(i % 2 ? '#d21f26' : '#f4f4f0'), [-34 + i * 3, 0.03, 4.7])),
      ...Array.from({ length: 24 }, (_, i) => box(1.5, 0.05, 0.4, mat(i % 2 ? '#d21f26' : '#f4f4f0'), [-34 + i * 3, 0.03, -4.7])),
      ...Array.from({ length: 8 }, (_, i) => box(0.6, 0.02, 0.6, mat(i % 2 ? '#15171c' : '#f4f4f0'), [-2.1 + i * 0.6, 0.025, 0])),
      // Tribuna
      at(group(...Array.from({ length: 5 }, (_, k) => box(30, 0.5, 1.2, mat('#b8bcc2'), [0, 0.25 + k * 0.6, -k * 1.2])), ...Array.from({ length: 60 }, () => box(0.35, 0.55, 0.3, mat(r.pick(['#d21f26', '#1d5fd8', '#f2b705', '#2bb673', '#ff3b8d', '#f4f4f0'])), [r.range(-14, 14), 0.8 + Math.floor(r() * 5) * 0.6, -Math.floor(r() * 5) * 1.2])), box(31, 0.3, 7, mat('#d21f26'), [0, 4.4, -2.4])), 0, -10),
      // Boxes
      at(group(box(30, 4, 6, mat('#e9ebef'), [0, 2, 0]), ...Array.from({ length: 6 }, (_, k) => box(3.6, 3, 0.1, mat('#2b2e35'), [-12.5 + k * 5, 1.5, 3.02])), box(30, 0.8, 0.12, mat('#1d5fd8'), [0, 3.5, 3.05])), 0, 10.5, Math.PI),
      ...[-12, -4, 4, 12].map((x) => at(flag([r.pick(['#d21f26', '#1d5fd8', '#f2b705']), '#f4f4f0']), x, -6.2)),
      ...Array.from({ length: 4 }, (_, k) => at(tires(3), -18 + k * 12, 6)),
    ),
  },

  noche: {
    nombre: 'Ciudad de noche',
    entorno: 'neon',
    cielo: ['#070a1c', '#2a1d4a'],
    niebla: ['#1d1638', 20, 60],
    estrellas: true,
    construir: (r) => group(
      ground(r, { colores: ['#22252c', '#1f2229', '#262a31'], lomas: 0, llano: 60 }),
      box(60, 0.02, 6, mat('#15171c', { roughness: 0.35, metalness: 0.4 }), [0, 0.01, 0]),
      ...Array.from({ length: 12 }, (_, i) => box(1.6, 0.025, 0.18, glow('#ffd27a', 0.6), [-26 + i * 4.8, 0.03, 0])),
      ...[-1, 1].flatMap((s) => Array.from({ length: 9 }, (_, i) => at(building(r, { color: r.pick(['#2b2e3a', '#30283d', '#232a3a']), luz: true, alto: r.range(7, 18) }), -24 + i * 6, s * 9.5, s > 0 ? Math.PI : 0))),
      ...[-1, 1].flatMap((s) => [-16, -2, 12].map((x) => box(3, 0.7, 0.1, glow(r.pick(['#ff3fb4', '#22a7ff', '#39ff6a', '#b44bff']), 2), [x, 3.2, s * 7.4]))),
      ...[-1, 1].flatMap((s) => [-20, -10, 10, 20].map((x) => at(lamp('#ff9fe0'), x, s * 4.6, s > 0 ? Math.PI / 2 : -Math.PI / 2))),
    ),
  },

  granja: {
    nombre: 'Granja',
    entorno: 'atardecer',
    cielo: ['#86c0ea', '#f6e7c8'],
    niebla: ['#efe4c9', 25, 70],
    construir: (r) => group(
      ground(r, { colores: ['#8cbf5a', '#86b653', '#9ac463'], lomas: 1.4 }),
      // Granero
      at(group(box(7, 4.5, 9, mat('#b8342c'), [0, 2.25, 0]), mesh(new THREE.CylinderGeometry(5.2, 5.2, 9.2, 3), mat('#5b6069'), [0, 4.5, 0], [Math.PI / 2, 0, Math.PI / 2]), box(2.6, 3.2, 0.1, mat('#f4f4f0'), [0, 1.6, 4.55]), box(2.2, 2.8, 0.12, mat('#8c2a24'), [0, 1.5, 4.57])), -10, -11, 0.5),
      ring(16, 12, () => fence(4.4)),
      scatter(r, 10, 14, 28, (rr) => group(cyl(0.7, 0.7, 1.1, 8, mat('#e3c26a'), [0, 0.7, 0], [Math.PI / 2, 0, 0]))),
      scatter(r, 14, 16, 40, (rr) => tree(rr)),
      at(group(cyl(0.9, 0.9, 6, 8, mat('#c9cdd4', { metalness: 0.5, roughness: 0.4 }), [0, 3, 0]), cone(1.0, 1.2, 8, mat('#9aa1ab'), [0, 6.6, 0])), -15, -4),
    ),
  },

  luna: {
    nombre: 'Luna',
    entorno: 'estudioOscuro',
    cielo: ['#02030a', '#0b0f22'],
    niebla: ['#0b0f22', 30, 80],
    estrellas: true,
    construir: (r) => group(
      ground(r, { colores: ['#9a9da3', '#8e9197', '#a5a8ad'], lomas: 1.5 }),
      scatter(r, 16, 8, 34, (rr) => {
        const d = rr.range(1.2, 3);
        return group(mesh(new THREE.TorusGeometry(d, d * 0.22, 4, 12), mat('#7f8288'), [0, 0.05, 0], [Math.PI / 2, 0, 0]));
      }),
      scatter(r, 14, 7, 30, (rr) => rock(rr, '#7a7d83')),
      ball(6, mat('#2f6fe4', { emissive: '#1d4fb0', emissiveIntensity: 0.5 }), [22, 18, -55], 1),
      ball(2.2, mat('#3fb06b', { emissive: '#1f6f3f', emissiveIntensity: 0.5 }), [20, 19, -50], 0),
      at(group(cyl(0.03, 0.03, 2.2, 4, mat('#cfd3da'), [0, 1.1, 0]), box(1.2, 0.7, 0.02, mat('#f4f4f0'), [0.62, 1.8, 0]), box(0.5, 0.35, 0.025, mat('#d21f26'), [0.4, 1.95, 0])), 6.5, -4),
      at(group(cone(1.4, 1.6, 4, mat('#d6d8dc', { metalness: 0.5 }), [0, 1.6, 0]), ...[0, 1, 2, 3].map((k) => cyl(0.05, 0.05, 1.6, 4, mat('#cfd3da'), [Math.cos(k * Math.PI / 2 + 0.78) * 1.2, 0.7, Math.sin(k * Math.PI / 2 + 0.78) * 1.2], [0.4 * Math.sin(k * Math.PI / 2 + 0.78), 0, -0.4 * Math.cos(k * Math.PI / 2 + 0.78)]))), -9, -7),
    ),
  },

  gatos: {
    nombre: 'Parque CookyeCat',
    entorno: 'estudioClaro',
    cielo: ['#ffb8d9', '#fff1e0'],
    niebla: ['#fff1e0', 26, 70],
    construir: (r) => {
      const gato = (color) => group(
        cyl(1.2, 1.5, 2.6, 7, mat(color), [0, 1.3, 0]),
        ball(1.3, mat(color), [0, 3.4, 0]),
        cone(0.45, 0.9, 4, mat(color), [-0.7, 4.5, 0], [0, 0, 0.3]),
        cone(0.45, 0.9, 4, mat(color), [0.7, 4.5, 0], [0, 0, -0.3]),
        box(0.22, 0.32, 0.1, mat('#15171c'), [-0.45, 3.55, 1.17]), box(0.22, 0.32, 0.1, mat('#15171c'), [0.45, 3.55, 1.17]),
        cone(0.14, 0.2, 3, mat('#ff8fb8'), [0, 3.25, 1.28], [Math.PI / 2, 0, 0]),
        mesh(new THREE.TorusGeometry(1.2, 0.18, 5, 10, Math.PI), mat(color), [1.4, 0.6, -0.6], [0, Math.PI / 2, 0]),
      );
      const ovillo = (rr) => group(ball(rr.range(0.4, 0.8), mat(rr.pick(['#ff3b8d', '#22a7ff', '#f2b705', '#7c4dff'])), [0, 0.6, 0], 1));
      const pez = () => group(mesh(new THREE.OctahedronGeometry(0.7), mat('#7fd4ff'), [0, 0.9, 0]), cone(0.4, 0.6, 3, mat('#7fd4ff'), [-0.9, 0.9, 0], [0, 0, Math.PI / 2]));
      return group(
        ground(r, { colores: ['#a6d97c', '#9ccf72', '#b0e086'], lomas: 1 }),
        ring(6, 13, (i) => gato(['#ff7b2e', '#15171c', '#f4f4f0', '#8a8d8f', '#e0a96d', '#ff7b2e'][i]), 0.3),
        scatter(r, 18, 7, 26, ovillo),
        scatter(r, 6, 9, 22, pez),
        scatter(r, 12, 18, 40, (rr) => tree(rr, ['#ff9fcf', '#ffc2e0', '#9fe3c7'])),
      );
    },
  },
};

export const DEFAULT_ESCENARIO = 'estudio';
