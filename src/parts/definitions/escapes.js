import * as THREE from 'three';
import { pintable, roundedBox, ringShape } from '../shapes.js';

// Escapes. Todos ocupan la ranura 'escape': al poner uno se quita el escape de
// serie de la base y el que hubiera antes. El formato de una pieza está
// explicado en ../catalog.js.
//
// Para añadir un diseño: añade exhaust(id, nombre, salidas) donde salidas es
// una lista de { x, y, tipo, r } (x en fracción del semiancho de la zaga, de
// −1 a 1; y en metros sobre el anclaje; r = radio) o una función (f) => lista.

const LARGO = 0.17; // largo del tubo; casi la mitad queda dentro de la chapa
const SALE = 0.09;

const titanio = new THREE.MeshStandardMaterial({ color: '#9d8cc4', metalness: 1, roughness: 0.22 });
const hollin = new THREE.MeshStandardMaterial({ color: '#08080a', roughness: 0.9, side: THREE.DoubleSide });

/** Una salida de escape que mira hacia atrás (−Z), con la boca en z = −SALE. */
function outlet({ tipo = 'redondo', r = 0.045 }, m) {
  const g = new THREE.Group();
  const metal = tipo === 'titanio' ? titanio : m.base;
  const paint = (mesh) => (tipo === 'titanio' ? mesh : pintable(mesh));
  if (tipo === 'rectangular') {
    const w = r * 3.2, h = r * 1.5;
    const geo = new THREE.ExtrudeGeometry(ringShape(w, h, h * 0.4, 0.012), { depth: LARGO, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
    geo.translate(0, 0, -SALE); // boca en −SALE, el resto hacia dentro
    g.add(paint(new THREE.Mesh(geo, metal)));
    // Lamas oscuras dentro de la boca.
    for (let i = 0; i < 3; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, 0.006, 0.04), hollin);
      s.position.set(0, -h * 0.25 + i * h * 0.25, -SALE + 0.04);
      g.add(s);
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(w, h), hollin);
    back.position.z = -SALE + 0.07;
    g.add(back);
    return g;
  }
  const sx = tipo === 'ovalado' ? 1.45 : 1;
  const pipe = paint(new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.92, LARGO, 36, 1, true), metal));
  pipe.rotation.x = Math.PI / 2;
  pipe.position.z = -SALE + LARGO / 2;
  // Borde enrollado: el grosor que hace que no parezca una pegatina.
  const lip = paint(new THREE.Mesh(new THREE.TorusGeometry(r, 0.007, 10, 36), metal));
  lip.position.z = -SALE;
  // Doble pared y fondo tiznado.
  const inner = paint(new THREE.Mesh(new THREE.CylinderGeometry(r * 0.78, r * 0.78, 0.05, 32, 1, true), metal));
  inner.rotation.x = Math.PI / 2;
  inner.position.z = -SALE + 0.03;
  const soot = new THREE.Mesh(new THREE.CircleGeometry(r * 0.8, 32), hollin);
  soot.position.z = -SALE + 0.055;
  g.add(pipe, lip, inner, soot);
  g.scale.x = sx;
  return g;
}

function exhaust(id, nombre, salidas, { marco = false } = {}) {
  return {
    id,
    nombre,
    categoria: 'Escapes',
    ranura: 'escape',
    acabado: 'cromo',
    anclaje: (f) => ({ punto: new THREE.Vector3(0, f.bajos(0.99) + 0.08, f.zAt(1) + 0.012) }),
    construir: (f, m) => {
      const g = new THREE.Group();
      const w = f.contorno(0.985, f.bajos(0.99) + 0.08);
      const list = typeof salidas === 'function' ? salidas(f) : salidas;
      for (const s of list) {
        const o = outlet(s, m);
        o.position.set(s.x * w, s.y ?? 0, 0);
        g.add(o);
        if (marco) {
          // Embellecedor negro alrededor de la salida, encastrado en el paragolpes.
          const rr = s.r ?? 0.045;
          const bw = (s.tipo === 'rectangular' ? rr * 3.2 : rr * 2 * (s.tipo === 'ovalado' ? 1.45 : 1)) + 0.05;
          const bez = roundedBox(bw, (s.tipo === 'rectangular' ? rr * 1.5 : rr * 2) + 0.045, 0.1, 0.02, m.negroBrillo);
          bez.position.set(s.x * w, s.y ?? 0, 0.03);
          g.add(bez);
        }
      }
      return g;
    },
  };
}

const R = 0.045;

export default [
  exhaust('escapeCentral', 'Escape central único', [{ x: 0, r: 0.065 }]),
  exhaust('escapeCentralDoble', 'Escape central doble', [{ x: -0.09, r: R }, { x: 0.09, r: R }]),
  exhaust('escapeCentralTriple', 'Escape central triple', [{ x: -0.13, r: R * 0.85 }, { x: 0, r: R * 1.1 }, { x: 0.13, r: R * 0.85 }]),
  exhaust('escapeDobleSimetrico', 'Escape doble simétrico', [{ x: -0.62, r: R * 1.1 }, { x: 0.62, r: R * 1.1 }]),
  exhaust('escapeOvalSimetrico', 'Escape ovalado simétrico', [{ x: -0.6, tipo: 'ovalado', r: R }, { x: 0.6, tipo: 'ovalado', r: R }], { marco: true }),
  exhaust('escapeCuadruple', 'Escape cuádruple', [-0.7, -0.5, 0.5, 0.7].map((x) => ({ x, r: R * 0.9 }))),
  exhaust('escapeRectangular', 'Escape rectangular integrado', [{ x: -0.58, tipo: 'rectangular', r: R }, { x: 0.58, tipo: 'rectangular', r: R }], { marco: true }),
  exhaust('escapeTitanio', 'Escape de titanio cuádruple', [-0.66, -0.47, 0.47, 0.66].map((x) => ({ x, tipo: 'titanio', r: R * 0.95 }))),
  exhaust('escapeLateralUnico', 'Escape único a un lado', [{ x: 0.62, r: 0.055 }]),
];
