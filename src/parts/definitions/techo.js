import * as THREE from 'three';
import { pintable, roundedBox, extrudeAcross } from '../shapes.js';

// Piezas de techo. El formato de una pieza está explicado en ../catalog.js.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);
const roofMid = (f) => (f.techoDesde + f.techoHasta) / 2;

export default [
  {
    id: 'baca',
    nombre: 'Barras de techo',
    categoria: 'Techo',
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(roofMid(f))), direccion: DOWN }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const len = (f.techoHasta - f.techoDesde) * f.largo * 1.05;
      const x = f.semiAnchoTecho(roofMid(f)) * 0.75;
      for (const s of [-1, 1]) {
        const rail = pintable(roundedBox(0.035, 0.03, len, 0.012, m.base));
        rail.position.set(s * x, 0.045, 0);
        g.add(rail);
        for (const z of [-len / 2 + 0.06, len / 2 - 0.06]) {
          const foot = roundedBox(0.04, 0.06, 0.08, 0.01, m.plastico);
          foot.position.set(s * x, 0.0, z);
          g.add(foot);
        }
      }
      for (const z of [-len * 0.25, len * 0.25]) {
        const cross = pintable(roundedBox(x * 2 + 0.06, 0.025, 0.05, 0.01, m.base));
        cross.position.set(0, 0.075, z);
        g.add(cross);
      }
      return g;
    },
  },
  {
    id: 'cofre',
    nombre: 'Cofre de techo',
    categoria: 'Techo',
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(roofMid(f))), direccion: DOWN }),
    construir: (f, m) => {
      const len = Math.min(1.7, (f.techoHasta - f.techoDesde) * f.largo * 1.1);
      const box = pintable(roundedBox(f.semiAnchoTecho(roofMid(f)) * 1.3, 0.3, len, 0.12, m.base));
      box.position.y = 0.19;
      return box;
    },
  },
  {
    id: 'antena',
    nombre: 'Antena de aleta de tiburón',
    categoria: 'Techo',
    acabado: 'carroceria',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(f.techoHasta - 0.03)), direccion: DOWN }),
    construir: (f, m) => pintable(extrudeAcross([[0.08, 0], [-0.1, 0], [-0.09, 0.05], [-0.04, 0.07]], 0.05, m.base, { bevel: 0.01 })),
  },
];
