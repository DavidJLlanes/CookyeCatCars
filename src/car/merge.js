import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Une las mallas de una pieza que comparten material en una sola malla:
// una pieza de 60 cajas pasa a dibujarse en 2 o 3 llamadas (va mucho más
// fluido en móvil). Las mallas con textura o marcadas como `sinSombra`
// (brillos, neones) se dejan tal cual.

const keep = (o) => o.userData.sinSombra || o.material?.map || Array.isArray(o.material);

/** Devuelve un grupo nuevo con las mallas de `obj` unidas por material. */
export function mergeByMaterial(obj) {
  obj.updateMatrixWorld(true);
  const groups = new Map();
  const loose = [];
  obj.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    if (keep(o)) { loose.push(o); return; }
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    g.applyMatrix4(o.matrixWorld);
    // Un espejo (escala negativa) da la vuelta a los triángulos: se corrige el orden.
    if (o.matrixWorld.determinant() < 0) flipWinding(g);
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [mat, list] of groups) {
    const geo = list.length === 1 ? list[0] : mergeGeometries(list, false);
    if (list.length > 1) list.forEach((g) => g.dispose());
    out.add(new THREE.Mesh(geo, mat));
  }
  for (const o of loose) {
    const m = o.clone();
    o.matrixWorld.decompose(m.position, m.quaternion, m.scale);
    out.add(m);
  }
  // Las geometrías originales ya no se usan (las sueltas se comparten con el clon).
  obj.traverse((o) => { if (o.isMesh && !loose.includes(o)) o.geometry.dispose(); });
  return out;
}

function flipWinding(g) {
  for (const name of ['position', 'normal']) {
    const a = g.attributes[name];
    for (let i = 0; i < a.count; i += 3) {
      const x = a.getX(i + 1), y = a.getY(i + 1), z = a.getZ(i + 1);
      a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2));
      a.setXYZ(i + 2, x, y, z);
    }
  }
}
