import * as THREE from 'three';
import { pintable, roundedBox } from '../shapes.js';

// Luces añadidas. El formato de una pieza está explicado en ../catalog.js.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

export default [
  {
    id: 'barraLed',
    nombre: 'Barra LED de techo',
    categoria: 'Luces',
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(f.techoDesde + 0.02)), direccion: V(0, -1, 0) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const w = f.semiAnchoTecho(f.techoDesde) * 1.6;
      const housing = pintable(roundedBox(w, 0.07, 0.08, 0.02, m.base));
      housing.position.y = 0.07;
      g.add(housing);
      const lens = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.04, 0.04), m.luzAux);
      lens.position.set(0, 0.07, 0.041);
      g.add(lens);
      return g;
    },
  },
  {
    id: 'farosAuxiliares',
    nombre: 'Faros auxiliares',
    categoria: 'Luces',
    simetrica: true,
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(f.semiAncho(0.02) * 0.55, f.bajos(0.02) + 0.14, f.zAt(0) + 2), direccion: V(0, 0, -1) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const body = pintable(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.06, 0.08, 28), m.base));
      body.rotation.x = Math.PI / 2;
      body.position.z = 0.04;
      g.add(body);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.066, 28), m.luzAux);
      lens.position.z = 0.081;
      g.add(lens);
      return g;
    },
  },
];
