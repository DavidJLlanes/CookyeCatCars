import * as THREE from 'three';
import { pintable, roundedBox, extrudeAcross, extrudeAlong, airfoil, wingMount } from '../shapes.js';

// Piezas aerodinámicas. El formato de una pieza está explicado en ../catalog.js.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const DOWN = V(0, -1, 0);

export default [
  {
    id: 'aleronGT',
    nombre: 'Alerón GT',
    categoria: 'Aerodinámica',
    ranura: 'aleron',
    acabado: 'carbono',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(wingMount(f, 0).t)), direccion: DOWN }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const W = wingMount(f, 0.3);
      const span = (W.porton ? f.semiAnchoTecho(W.t) * 1.15 : f.semiAncho(W.t)) * 1.8;
      const h = W.h;
      const wing = pintable(extrudeAcross(airfoil(0.3, 0.14), span, m.base));
      wing.position.set(0, h, 0.12);
      wing.rotation.x = 0.12;
      g.add(wing);
      for (const s of [-1, 1]) {
        const plate = pintable(extrudeAcross([[0.16, -0.06], [0.16, 0.1], [-0.2, 0.12], [-0.22, -0.04]], 0.022, m.base, { bevel: 0.004 }));
        plate.position.set(s * span / 2, h, 0);
        g.add(plate);
        const post = roundedBox(0.025, h, 0.09, 0.008, m.negroBrillo);
        post.position.set(s * span * 0.3, h / 2, -0.02);
        post.rotation.x = -0.15;
        g.add(post);
      }
      return g;
    },
  },
  {
    id: 'aleronLabio',
    nombre: 'Alerón de labio (ducktail)',
    categoria: 'Aerodinámica',
    ranura: 'aleron',
    acabado: 'carroceria',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(0.975)), direccion: DOWN }),
    construir: (f, m) => {
      const lip = pintable(extrudeAcross([[0.08, 0], [-0.06, 0.07], [-0.08, 0.05], [-0.04, -0.01]], f.semiAncho(0.97) * 1.35, m.base));
      return lip;
    },
  },
  {
    id: 'aleronTecho',
    nombre: 'Alerón de techo',
    categoria: 'Aerodinámica',
    acabado: 'carroceria',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(f.techoHasta - 0.01)), direccion: DOWN }),
    construir: (f, m) => {
      const w = f.semiAnchoTecho(f.techoHasta) * 2.1;
      const s = pintable(extrudeAcross([[0.05, 0.0], [-0.22, -0.01], [-0.24, -0.04], [0.02, -0.03]], w, m.base));
      return s;
    },
  },
  {
    id: 'splitter',
    nombre: 'Splitter delantero',
    categoria: 'Aerodinámica',
    ranura: 'faldonDelantero',
    acabado: 'carbono',
    anclaje: (f) => ({ origen: V(0, f.bajos(0.02) + 0.03, f.zAt(0) + 2), direccion: V(0, 0, -1) }),
    construir: (f, m) => {
      const w = f.semiAncho(0.03) * 1.9;
      const plate = pintable(extrudeAlong([[-w / 2, 0], [w / 2, 0], [w / 2 - 0.05, 0.032], [-w / 2 + 0.05, 0.032]], 0.24, m.base, { bevel: 0.006 }));
      plate.position.set(0, -0.04, -0.04);
      return plate;
    },
  },
  {
    id: 'difusor',
    nombre: 'Difusor trasero',
    categoria: 'Aerodinámica',
    ranura: 'faldonTrasero',
    acabado: 'carbono',
    anclaje: (f) => ({ origen: V(0, f.bajos(0.98) + 0.02, f.zAt(1) - 2), direccion: V(0, 0, 1) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const w = f.semiAncho(0.97) * 1.5;
      const ramp = pintable(roundedBox(w, 0.028, 0.4, 0.01, m.base));
      ramp.rotation.x = -0.22;
      ramp.position.set(0, -0.02, 0.12);
      g.add(ramp);
      for (let i = 0; i < 5; i++) {
        const fin = pintable(extrudeAcross([[0.32, -0.04], [0, 0.0], [-0.04, 0.0], [-0.04, -0.07], [0.3, -0.06]], 0.022, m.base, { bevel: 0.004 }));
        fin.position.set(-w / 2 + (w / 4) * i, 0, 0);
        g.add(fin);
      }
      return g;
    },
  },
  {
    id: 'faldones',
    nombre: 'Faldones laterales',
    categoria: 'Aerodinámica',
    ranura: 'faldonesLaterales',
    simetrica: true,
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(5, f.bajos(0.5) + 0.05, f.zAt(0.5)), direccion: V(-1, 0, 0) }),
    construir: (f, m) => {
      const len = (f.ejes[1] - f.ejes[0]) * f.largo - f.radioRueda * 2.5;
      const s = pintable(extrudeAlong([[-0.02, 0.05], [0.04, 0.04], [0.06, -0.05], [-0.02, -0.06]], len, m.base));
      s.position.y = -0.02;
      return s;
    },
  },
  {
    id: 'canards',
    nombre: 'Canards',
    categoria: 'Aerodinámica',
    simetrica: true,
    acabado: 'carbono',
    anclaje: (f) => ({ origen: V(5, f.bajos(0.03) + 0.12, f.zAt(0.04)), direccion: V(-1, 0, 0) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      for (const [y, s] of [[0, 1], [0.09, 0.8]]) {
        // Aleta con grosor y cantos redondeados.
        const geo = new THREE.ExtrudeGeometry(new THREE.Shape([
          new THREE.Vector2(0, 0), new THREE.Vector2(0.17 * s, 0.025), new THREE.Vector2(0, 0.17 * s),
        ]), { depth: 0.014, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
        geo.translate(0, 0, -0.007);
        const fin = new THREE.Mesh(geo, m.base);
        pintable(fin);
        fin.rotation.set(-Math.PI / 2, 0, -0.1);
        fin.position.set(-0.05, y, 0.06);
        g.add(fin);
      }
      return g;
    },
  },
];
