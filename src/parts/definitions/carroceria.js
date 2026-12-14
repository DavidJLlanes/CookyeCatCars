import * as THREE from 'three';
import { pintable, roundedBox, extrudeAlong, slats } from '../shapes.js';

// Piezas de carrocería. El formato de una pieza está explicado en ../catalog.js.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

function flare(f, m) {
  const g = new THREE.Group();
  const r = f.radioRueda * 1.2;
  const arc = pintable(new THREE.Mesh(new THREE.TorusGeometry(r, 0.05, 10, 40, Math.PI * 1.04), m.base));
  arc.rotation.y = Math.PI / 2; // el arco rodea la rueda en el plano ZY
  arc.scale.set(1, 1, 0.55); // más plano hacia fuera
  g.add(arc);
  return g;
}

export default [
  {
    id: 'tomaCapo',
    nombre: 'Toma de aire de capó',
    categoria: 'Carrocería',
    acabado: 'carroceria',
    anclaje: (f) => ({ origen: V(0, 5, f.zAt(0.17)), direccion: V(0, -1, 0) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const w = f.semiAncho(0.17) * 0.55;
      // Cuerpo hueco (perfil en ∩): la boca tiene profundidad de verdad.
      const t = 0.022;
      const body = pintable(extrudeAlong([
        [-w / 2, -0.02], [-w / 2 + t, -0.02], [-w / 2 + t + 0.02, 0.085 - t], [w / 2 - t - 0.02, 0.085 - t],
        [w / 2 - t, -0.02], [w / 2, -0.02], [w / 2 - 0.035, 0.085], [-w / 2 + 0.035, 0.085],
      ], 0.5, m.base, { bevel: 0.008 }));
      body.position.z = -0.05;
      g.add(body);
      // Fondo oscuro hundido 12 cm dentro de la boca, con lamas.
      const inner = new THREE.Mesh(new THREE.BoxGeometry(w - 2 * t - 0.03, 0.085 - t, 0.36), m.plastico);
      inner.position.set(0, (0.085 - t) / 2 - 0.02, -0.11);
      g.add(inner);
      for (let i = 0; i < 3; i++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.06, 0.1), m.negroBrillo);
        fin.position.set((i - 1) * (w - 0.1) / 3, 0.02, 0.13);
        g.add(fin);
      }
      return g;
    },
  },
  {
    id: 'ensanchesDelanteros',
    nombre: 'Ensanches delanteros',
    categoria: 'Carrocería',
    simetrica: true,
    acabado: 'plastico',
    anclaje: (f) => ({ punto: V(f.semiAncho(f.ejes[0]) - 0.02, f.radioRueda, f.zAt(f.ejes[0])) }),
    construir: (f, m) => flare(f, m),
  },
  {
    id: 'ensanchesTraseros',
    nombre: 'Ensanches traseros',
    categoria: 'Carrocería',
    simetrica: true,
    acabado: 'plastico',
    anclaje: (f) => ({ punto: V(f.semiAncho(f.ejes[1]) - 0.02, f.radioRueda, f.zAt(f.ejes[1])) }),
    construir: (f, m) => flare(f, m),
  },
  {
    id: 'branquias',
    nombre: 'Branquias laterales',
    categoria: 'Carrocería',
    simetrica: true,
    acabado: 'negro',
    anclaje: (f) => {
      const t = f.ejes[0] + (f.radioRueda * 1.6) / f.largo;
      return { origen: V(5, (f.bajos(t) + f.cubierta(t)) / 2 + 0.05, f.zAt(t)), direccion: V(-1, 0, 0) };
    },
    construir: (f, m) => {
      const g = new THREE.Group();
      const frame = pintable(roundedBox(0.05, 0.17, 0.28, 0.018, m.base));
      g.add(frame);
      const s = slats(0.22, 0.12, 4, m.plastico);
      s.rotation.y = Math.PI / 2;
      s.position.x = 0.026;
      g.add(s);
      return g;
    },
  },
  {
    id: 'lamasCapo',
    nombre: 'Rejillas de capó',
    categoria: 'Carrocería',
    simetrica: true,
    acabado: 'negro',
    anclaje: (f) => ({ origen: V(f.semiAncho(0.12) * 0.45, 5, f.zAt(0.12)), direccion: V(0, -1, 0) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const frame = pintable(roundedBox(0.24, 0.04, 0.22, 0.014, m.base));
      g.add(frame);
      for (let i = 0; i < 5; i++) {
        const s = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.014, 0.03), m.plastico);
        s.position.set(0, 0.025, -0.08 + i * 0.04);
        s.rotation.x = 0.5;
        g.add(s);
      }
      return g;
    },
  },
];
