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
      // Hilera de LED hundidos en la carcasa, cada uno con su reflector.
      const n = Math.max(6, Math.round((w - 0.06) / 0.06));
      for (let i = 0; i < n; i++) {
        const x = -(w - 0.08) / 2 + ((w - 0.08) * i) / (n - 1);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.012, 0.02, 20, 1, true), m.cromo);
        cup.rotation.x = Math.PI / 2;
        cup.position.set(x, 0.07, 0.046);
        const led = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 8), m.luzAux);
        led.position.set(x, 0.07, 0.044);
        g.add(cup, led);
      }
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
      // Carcasa en forma de cazo, aro cromado, reflector y lente abombada.
      const body = pintable(new THREE.Mesh(new THREE.SphereGeometry(0.08, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.55), m.base));
      body.rotation.x = -Math.PI / 2;
      body.position.z = 0.1;
      body.scale.set(1, 1.2, 1);
      g.add(body);
      const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.009, 12, 40), m.cromo);
      bezel.position.z = 0.1;
      g.add(bezel);
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.03, 0.04, 32, 1, true), m.cromo);
      cup.rotation.x = -Math.PI / 2;
      cup.position.z = 0.08;
      g.add(cup);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.022, 16, 12), m.luzAux);
      bulb.position.z = 0.07;
      g.add(bulb);
      const lens = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 12, 0, Math.PI * 2, 0, 0.5),
        new THREE.MeshPhysicalMaterial({ color: '#fff8e6', emissive: '#fff0c0', emissiveIntensity: 0.25, roughness: 0.03, clearcoat: 1, transparent: true, opacity: 0.45 }));
      lens.rotation.x = Math.PI / 2;
      lens.scale.y = 0.35;
      lens.position.z = 0.1 - 0.075 * Math.cos(0.5) * 0.35;
      g.add(lens);
      // Soporte que lo une al paragolpes.
      const arm = pintable(roundedBox(0.03, 0.06, 0.1, 0.01, m.base));
      arm.position.set(0, -0.05, 0.04);
      g.add(arm);
      return g;
    },
  },
];
