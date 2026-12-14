import * as THREE from 'three';

// Piezas en coches asimétricos (Forma → Simetría apagada).
// Las piezas se construyen leyendo el lado derecho y se copian en espejo.
// Aquí se doblan después: cada vértice del lado izquierdo se mueve lo mismo
// que los puntos de la carrocería que tiene más cerca. Así cualquier pieza,
// también las nuevas, sigue al lado izquierdo sin tocar su código.

const V3 = THREE.Vector3;
const CERCANOS = 6;      // puntos de la carrocería que se mezclan
const COSTURA = 0.18;    // m desde el centro en los que se pasa de 0 a 1 (sin corte en el medio)

/** Puntos del lado izquierdo (sin desplazar) y cuánto se han movido. */
function leftField(car) {
  const pts = [];
  for (const b of car.blocks) {
    if (!b.isAsym) continue;
    b.verts.forEach((ring, i) => ring.forEach((v, k) => {
      if (b.isCenter(k)) return;
      pts.push({ p: new V3(-v.x, v.y, v.z), d: b.offL[i][k] });
    }));
  }
  return pts;
}

/** Desplazamiento en un punto: media de los más cercanos, pesada por distancia. */
function displacement(pts, x, y, z, out) {
  const near = [];
  for (const q of pts) {
    const d2 = (q.p.x - x) ** 2 + (q.p.y - y) ** 2 + (q.p.z - z) ** 2;
    if (near.length < CERCANOS) { near.push([d2, q.d]); near.sort((a, b) => a[0] - b[0]); }
    else if (d2 < near[CERCANOS - 1][0]) { near[CERCANOS - 1] = [d2, q.d]; near.sort((a, b) => a[0] - b[0]); }
  }
  out.set(0, 0, 0);
  let wsum = 0;
  for (const [d2, d] of near) {
    const w = 1 / (d2 + 1e-4);
    out.addScaledVector(d, w);
    wsum += w;
  }
  return wsum ? out.multiplyScalar(1 / wsum) : out;
}

const seam = (x) => {
  const t = Math.min(1, Math.max(0, -x / COSTURA));
  return t * t * (3 - 2 * t);
};

/** Dobla la pieza (ya unida por material) para que siga al lado izquierdo. */
export function followLeftSide(car, obj) {
  if (!car.blocks.some((b) => b.isAsym)) return obj;
  const pts = leftField(car);
  const d = new V3(), wp = new V3();
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(obj.matrixWorld).invert();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    if (o.matrix.equals(new THREE.Matrix4())) {
      // Malla unida: se mueve vértice a vértice.
      const pos = o.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const k = seam(x);
        if (!k) continue;
        displacement(pts, x, pos.getY(i), pos.getZ(i), d);
        pos.setXYZ(i, x + d.x * k, pos.getY(i) + d.y * k, pos.getZ(i) + d.z * k);
      }
      pos.needsUpdate = true;
      o.geometry.computeBoundingBox();
      o.geometry.computeBoundingSphere();
    } else {
      // Malla suelta (brillos, neones): se mueve entera.
      o.getWorldPosition(wp).applyMatrix4(inv);
      const k = seam(wp.x);
      if (k) o.position.addScaledVector(displacement(pts, wp.x, wp.y, wp.z, d), k);
    }
  });
  return obj;
}
