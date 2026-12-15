import * as THREE from 'three';
import { cyl, pair, segBox, topAt, topSurface, sidePoint, sideNormal } from './util.js';

// Vinilos: franjas, llamas, dorsal de carreras, huellas y bitono. Usan el
// material `franja` (color «Vinilos» del panel), salvo el dorsal (textura).
// Para un vinilo nuevo: una variante más en `vinilos.variantes`.

const V3 = THREE.Vector3;

/** Franjas a lo largo del coche por arriba (saltan los cristales). */
export function stripes(xs, ancho) {
  return (s, m, car) => {
    const z0 = s.frente[4].z - 0.02, z1 = s.cola[4].z + 0.02, N = 70;
    const g = new THREE.Group();
    let prev = null;
    for (let n = 0; n <= N; n++) {
      const z = z0 + ((z1 - z0) * n) / N;
      const t = topAt(car, z);
      const p = t.vidrio ? null : [z, t.y + 0.006];
      if (p && prev) for (const x of xs) g.add(segBox([x, prev[1], prev[0]], [x, p[1], p[0]], ancho, 0.008, m.franja));
      prev = p;
    }
    return g;
  };
}

/** Capó: de la punta del coche a la base del parabrisas. */
export function hood(s) {
  const z0 = s.frente[4].z, z1 = s.cab[0][1].z;
  return { z0, z1, largo: z0 - z1, w: s.frente[3].x };
}

/**
 * Polígono 2D (x, distancia hacia atrás desde la punta) tendido sobre el
 * capó, subdividido para que siga su curva.
 */
export function hoodDecal(car, s, pts, lift, mat) {
  const h = hood(s);
  const geo = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, d]) => new THREE.Vector2(x, d))));
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = h.z0 - 0.02 - pos.getY(i);
    pos.setXYZ(i, x, (topSurface(car, x, z) ?? s.frente[4].y) + lift, z);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

/** Contorno de llamas: lenguas que salen de la punta hacia el parabrisas. */
function flamePoints(W, L, escala = 1) {
  const tips = [0.55, 0.85, 0.65, 1, 0.65, 0.85, 0.55];
  const out = [[W * escala, 0]];
  const n = tips.length;
  for (let k = 0; k < n; k++) {
    const x = W * escala * (1 - (2 * (k + 0.5)) / n);
    const xv = W * escala * (1 - (2 * (k + 1)) / n);
    out.push([x + W * 0.05, L * tips[k] * escala]); // punta (un poco ladeada)
    if (k < n - 1) out.push([xv, L * 0.32 * escala]); // valle
  }
  out.push([-W * escala, 0]);
  return out;
}

const llamas = (s, m, car) => {
  const h = hood(s);
  const W = h.w * 0.82, L = Math.min(h.largo * 0.92, 1.4);
  const g = new THREE.Group();
  g.add(hoodDecal(car, s, flamePoints(W, L), 0.007, m.franja));
  g.add(hoodDecal(car, s, flamePoints(W * 0.85, L * 0.62), 0.009, m.amarillo));
  return g;
};

// Texturas del dorsal (círculo blanco con el número), una por número.
const dorsales = new Map();
function dorsalMaterial(n) {
  if (!dorsales.has(n)) {
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const x = c.getContext('2d');
    x.fillStyle = '#f7f7f2';
    x.beginPath(); x.arc(128, 128, 124, 0, Math.PI * 2); x.fill();
    x.lineWidth = 12; x.strokeStyle = '#15171c';
    x.beginPath(); x.arc(128, 128, 110, 0, Math.PI * 2); x.stroke();
    x.fillStyle = '#15171c';
    x.font = `bold ${n > 9 ? 130 : 160}px system-ui, sans-serif`;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(String(n), 128, 140);
    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    dorsales.set(n, new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: -2 }));
  }
  return dorsales.get(n);
}

const dorsal = (s, m, car) => {
  const n = Math.max(0, Math.min(99, Math.round(car.design.numero ?? 7)));
  const mat = dorsalMaterial(n);
  const cab = s.cab;
  const z = (cab[0][1].z + cab[cab.length - 1][1].z) / 2 + 0.05;
  const g = new THREE.Group();
  for (const sx of [1, -1]) {
    const p = sidePoint(car, z, 1, 0.55);
    if (!p) continue;
    const nrm = sideNormal(car, z, 1, 0.55);
    p.x *= sx; nrm.x *= sx;
    const disc = new THREE.Mesh(new THREE.CircleGeometry(0.24, 20), mat);
    disc.position.copy(p).addScaledVector(nrm, 0.012);
    disc.lookAt(disc.position.clone().add(nrm));
    g.add(disc);
  }
  // Y otro en el capó, que se lee desde delante.
  const h = hood(s);
  const zc = h.z0 - h.largo * 0.45;
  const top = new THREE.Mesh(new THREE.CircleGeometry(Math.min(0.26, h.largo * 0.24), 20), mat);
  top.position.set(0, (topSurface(car, 0, zc) ?? 0) + 0.01, zc);
  top.rotation.x = -Math.PI / 2;
  g.add(top);
  return g;
};

/** Una huella de gato: almohadilla y cuatro dedos (los dedos hacia +z). */
function paw(mat) {
  const g = new THREE.Group();
  const pad = cyl(0.055, 0.055, 0.008, 9, mat);
  pad.scale.z = 0.85;
  g.add(pad);
  for (const [x, z, r] of [[-0.06, 0.06, 0.022], [-0.022, 0.092, 0.024], [0.022, 0.092, 0.024], [0.06, 0.06, 0.022]]) {
    g.add(cyl(r, r, 0.008, 7, mat, [x, 0, z]));
  }
  return g;
}

const huellas = (s, m, car) => {
  const g = new THREE.Group();
  const z0 = s.frente[4].z - 0.12, z1 = s.cola[4].z + 0.1;
  let k = 0;
  for (let z = z1; z <= z0; z += 0.42, k++) {
    const t = topAt(car, z);
    if (t.vidrio) continue;
    const a = topAt(car, z + 0.05).y, b = topAt(car, z - 0.05).y;
    const p = paw(m.franja);
    p.scale.set(1.7, 1, 1.7);
    p.position.set(k % 2 ? 0.17 : -0.17, t.y + 0.006, z);
    p.rotation.x = -Math.atan((a - b) / 0.1);
    p.rotation.y = k % 2 ? -0.12 : 0.12;
    g.add(p);
  }
  return g;
};

/** Franja ancha en la parte baja de los costados (coche en dos tonos). */
const bitono = (s, m) => pair((sx) => {
  const rings = s.body.map((r) => [r[1], new V3().lerpVectors(r[1], r[2], 0.55)]);
  const pts = [];
  const P = (v) => [sx * (v.x + 0.006), v.y, v.z];
  for (let i = 0; i < rings.length - 1; i++) {
    const [a0, a1] = rings[i], [b0, b1] = rings[i + 1];
    pts.push(...P(a0), ...P(b0), ...P(b1), ...P(a0), ...P(b1), ...P(a1));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, m.franja);
});

export const vinilos = {
  nombre: 'Vinilos',
  orden: 58,
  variantes: {
    dobles: { nombre: 'Dos franjas', construir: stripes([-0.13, 0.13], 0.12) },
    central: { nombre: 'Franja central', construir: stripes([0], 0.22) },
    lateral: {
      nombre: 'Franja lateral',
      construir: (s, m) => {
        const pts = s.body.map((r) => new V3().lerpVectors(r[2], r[3], 0.25));
        return pair((sx) => {
          const g = new THREE.Group();
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i];
            g.add(segBox([sx * (a.x + 0.006), a.y, a.z], [sx * (b.x + 0.006), b.y, b.z], 0.01, 0.07, m.franja));
          }
          return g;
        });
      },
    },
    llamas: { nombre: 'Llamas en el capó', construir: llamas },
    dorsal: { nombre: 'Dorsal de carreras', construir: dorsal },
    huellas: { nombre: 'Huellas de gato', construir: huellas },
    bitono: { nombre: 'Bitono (parte baja)', construir: bitono },
    triple: { nombre: 'Tres franjas', construir: stripes([-0.2, 0, 0.2], 0.08) },
    finas: { nombre: 'Dos franjas finas', construir: stripes([-0.26, 0.26], 0.05) },
    rayo: {
      nombre: 'Rayo lateral',
      construir: (s, m, car) => {
        const z0 = s.frente[1].z - 0.3, z1 = s.cola[1].z + 0.3, n = 6;
        const pts = [];
        for (let i = 0; i <= n; i++) {
          const p = sidePoint(car, z0 + ((z1 - z0) * i) / n, 1, i % 2 ? 0.3 : 0.85);
          if (p) pts.push(p);
        }
        return pair((sx) => {
          const g = new THREE.Group();
          for (let i = 1; i < pts.length; i++) {
            const a = pts[i - 1], b = pts[i];
            g.add(segBox([sx * (a.x + 0.015), a.y, a.z], [sx * (b.x + 0.015), b.y, b.z], 0.012, 0.07, m.franja));
          }
          return g;
        });
      },
    },
  },
};
