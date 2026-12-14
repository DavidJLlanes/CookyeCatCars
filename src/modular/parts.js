import * as THREE from 'three';

// Piezas del editor modular. Cada una se ancla a vértices concretos de un
// bloque, así que sigue la forma del coche y se adapta a su tamaño.
//
// Formato: { nombre, anclaje(car) → { punto, ancho, largo }, construir(a, m) → Object3D }
// construir monta la pieza con origen en a.punto.

const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

/** Punto entre dos anillos de un bloque, en el vértice k (centro superior…). */
function between(block, i0, i1, k, t) {
  return new THREE.Vector3().lerpVectors(block.verts[i0][k], block.verts[i1][k], t);
}

export const MODULAR_PARTS = {
  aleron: {
    nombre: 'Alerón',
    anclaje: (car) => {
      const b = car.byId.carroceria;
      const last = b.verts.length - 1;
      const top = b.verts[0].length - 1; // centro superior
      return { punto: between(b, last - 1, last, top, 0.55), ancho: b.verts[last - 1][top - 1].x * 2 };
    },
    construir: (a, m) => {
      const g = new THREE.Group();
      const w = a.ancho * 0.98;
      const wing = box(w, 0.04, 0.3, m.plastico);
      wing.position.set(0, 0.3, -0.04);
      wing.rotation.x = 0.12;
      g.add(wing);
      for (const s of [-1, 1]) {
        const post = box(0.05, 0.3, 0.08, m.plastico);
        post.position.set(s * w * 0.3, 0.15, 0);
        const plate = box(0.03, 0.16, 0.36, m.pintura);
        plate.position.set(s * w / 2, 0.3, -0.04);
        g.add(post, plate);
      }
      return g;
    },
  },
  baca: {
    nombre: 'Baca',
    anclaje: (car) => {
      const b = car.byId.cabina;
      // Techo: centro entre los puntos superiores de los anillos 1 y 2.
      const p1 = b.verts[1][2], p2 = b.verts[2][2];
      return {
        punto: new THREE.Vector3(0, Math.max(p1.y, p2.y), (p1.z + p2.z) / 2),
        ancho: Math.min(p1.x, p2.x) * 2,
        largo: Math.abs(p1.z - p2.z),
      };
    },
    construir: (a, m) => {
      const g = new THREE.Group();
      const L = a.largo * 0.85, W = a.ancho * 0.9;
      for (const s of [-1, 1]) {
        const rail = box(0.05, 0.05, L, m.plastico);
        rail.position.set(s * W / 2, 0.06, 0);
        g.add(rail);
        for (const e of [-1, 1]) {
          const foot = box(0.06, 0.06, 0.08, m.plastico);
          foot.position.set(s * W / 2, 0.02, e * L * 0.42);
          g.add(foot);
        }
      }
      for (let i = 0; i < 4; i++) {
        const bar = box(W, 0.035, 0.05, m.cromo);
        bar.position.set(0, 0.09, -L / 2 + (L * (i + 0.5)) / 4);
        g.add(bar);
      }
      return g;
    },
  },
  faldones: {
    nombre: 'Faldones laterales',
    anclaje: (car) => {
      const b = car.byId.bajos;
      const p = b.verts[1][2];
      return { punto: new THREE.Vector3(0, b.verts[1][1].y + 0.04, 0), ancho: p.x * 2 + 0.06, largo: Math.abs(b.verts[1][1].z - b.verts[2][1].z) * 0.62 };
    },
    construir: (a, m) => {
      const g = new THREE.Group();
      for (const s of [-1, 1]) {
        const sk = box(0.08, 0.12, a.largo, m.pintura);
        sk.position.set(s * (a.ancho / 2 + 0.02), 0.04, 0);
        g.add(sk);
      }
      return g;
    },
  },
};
