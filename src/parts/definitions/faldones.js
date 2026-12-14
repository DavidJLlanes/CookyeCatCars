import * as THREE from 'three';
import { pintable, sweepPlan, noseOutline, extrudeAcross } from '../shapes.js';

// Faldones delanteros y traseros: siguen el contorno en planta del morro o de
// la zaga de cada base. El formato de una pieza está explicado en ../catalog.js.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Faldón barrido por el contorno, con su perfil [fuera, arriba]. */
function skirt(f, m, lado, profile, hasta = 0.12) {
  const path = noseOutline(f, { lado, hasta });
  return pintable(sweepPlan(path, profile, m.base, [0, -lado * 0.5]));
}

/** Aletas verticales (strakes) bajo el faldón. */
function strakes(f, m, lado, count, depth) {
  const g = new THREE.Group();
  const w = f.planta(lado > 0 ? 0 : 1) * 0.8;
  for (let i = 0; i < count; i++) {
    const x = -w + (2 * w * i) / (count - 1);
    const fin = pintable(extrudeAcross([[0, 0], [lado * 0.02, -depth], [-lado * 0.22, -depth], [-lado * 0.24, 0]], 0.022, m.base, { bevel: 0.004 }));
    fin.position.set(x, -0.06, 0);
    g.add(fin);
  }
  return g;
}

const front = (f) => ({ punto: V(0, f.bajos(0.005), f.zAt(0)) });
const rear = (f) => ({ punto: V(0, f.bajos(0.995), f.zAt(1)) });

export default [
  {
    id: 'faldonDelantero',
    nombre: 'Faldón delantero',
    categoria: 'Faldones',
    ranura: 'faldonDelantero',
    acabado: 'carroceria',
    anclaje: front,
    construir: (f, m) => skirt(f, m, 1, [[-0.06, 0.05], [0.01, 0.05], [0.035, 0.0], [0.04, -0.05], [0.02, -0.075], [-0.06, -0.075]]),
  },
  {
    id: 'faldonDelanteroRacing',
    nombre: 'Faldón delantero racing',
    categoria: 'Faldones',
    ranura: 'faldonDelantero',
    acabado: 'carbono',
    anclaje: front,
    construir: (f, m) => {
      const g = new THREE.Group();
      g.add(skirt(f, m, 1, [[-0.08, 0.04], [0.02, 0.04], [0.05, -0.02], [0.11, -0.085], [0.11, -0.1], [-0.08, -0.1]], 0.14));
      g.add(strakes(f, m, 1, 4, 0.04));
      return g;
    },
  },
  {
    id: 'faldonTrasero',
    nombre: 'Faldón trasero',
    categoria: 'Faldones',
    ranura: 'faldonTrasero',
    acabado: 'carroceria',
    anclaje: rear,
    construir: (f, m) => skirt(f, m, -1, [[-0.06, 0.05], [0.01, 0.05], [0.03, 0.0], [0.035, -0.05], [0.015, -0.07], [-0.06, -0.07]]),
  },
  {
    id: 'faldonTraseroRacing',
    nombre: 'Faldón trasero racing',
    categoria: 'Faldones',
    ranura: 'faldonTrasero',
    acabado: 'carbono',
    anclaje: rear,
    construir: (f, m) => {
      const g = new THREE.Group();
      g.add(skirt(f, m, -1, [[-0.08, 0.04], [0.02, 0.04], [0.05, -0.03], [0.06, -0.09], [-0.08, -0.09]], 0.14));
      g.add(strakes(f, m, -1, 6, 0.06));
      return g;
    },
  },
];
