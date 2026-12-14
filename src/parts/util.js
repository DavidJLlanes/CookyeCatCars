import * as THREE from 'three';

// Ayudas para construir piezas low-poly y para leer la forma del coche.

const V3 = THREE.Vector3;

/** Caja de w × h × d centrada en (x, y, z), con giro opcional [rx, ry, rz]. */
export function box(w, h, d, mat, [x, y, z] = [0, 0, 0], rot) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  return m;
}

/** Cilindro a lo largo de un eje ('x', 'y' o 'z'). */
export function cyl(r0, r1, h, seg, mat, [x, y, z] = [0, 0, 0], eje = 'y') {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
  m.position.set(x, y, z);
  if (eje === 'x') m.rotation.z = Math.PI / 2;
  if (eje === 'z') m.rotation.x = Math.PI / 2;
  return m;
}

/** Barra (tubo low-poly) entre dos puntos. */
export function tube(a, b, r, mat, seg = 6) {
  const A = new V3(...a), B = new V3(...b);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, A.distanceTo(B), seg), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new V3(0, 1, 0), B.clone().sub(A).normalize());
  return m;
}

/** Copia en espejo (x → −x) de un objeto o grupo. */
export function mirrored(obj) {
  const g = new THREE.Group();
  g.add(obj);
  g.scale.x = -1;
  return g;
}

/** Pone el objeto y su espejo en un grupo. */
export function pair(make) {
  const g = new THREE.Group();
  g.add(make(1), make(-1));
  return g;
}

/**
 * Medidas vivas del coche (siguen a la deformación), para anclar piezas.
 * Bloques con la sección común (ver bases/generator.js):
 *   carroceria [anillo][0 centro abajo, 1 lateral abajo, 2 hombro, 3 borde, 4 centro arriba]
 *   cabina     [anillo][0 centro, 1 lateral base, 2 lateral techo]
 *   paragolpes [0 | 1][igual que la carrocería]
 */
export function shape(car) {
  const b = car.byId;
  const body = b.carroceria.verts, cab = b.cabina.verts;
  const last = body.length - 1;
  const pf = b.paragolpesDelantero.verts, pr = b.paragolpesTrasero.verts;
  const w = car.base.ruedas;
  return {
    body, cab,
    frente: body[0], cola: body[last],
    ancho: Math.max(...body.map((r) => r[2].x)),
    /** Punto del borde superior o del centro superior entre dos anillos. */
    lerp: (verts, i0, i1, k, t) => new V3().lerpVectors(verts[i0][k], verts[i1][k], t),
    parDelantero: { z: pf[0][0].z, fondo: pf[1][0].z, y0: pf[0][0].y, y1: pf[0][4].y, w: pf[0][1].x },
    parTrasero: { z: pr[1][0].z, fondo: pr[0][0].z, y0: pr[1][0].y, y1: pr[1][4].y, w: pr[1][1].x },
    ruedas: w,
    /**
     * Borde de la cola donde se ponen los alerones: entre los dos últimos
     * anillos de la carrocería (t de 0 a 1) o, en el pickup, sobre el portón.
     * { y, z, w (semiancho), fin (z del final) }
     */
    deck: (t = 0.55) => {
      if (b.porton) {
        const v = b.porton.verts;
        return { y: v[0][3].y, z: (v[0][3].z + v[1][3].z) / 2 + 0.05, w: v[0][2].x, fin: v[1][3].z };
      }
      const p = new V3().lerpVectors(body[last - 1][4], body[last][4], t);
      return { y: p.y, z: p.z, w: body[last - 1][3].x, fin: body[last][4].z };
    },
  };
}

/** Caja alargada de a a b (ancho en X local, alto en Y local). */
export function segBox(a, b, ancho, alto, mat) {
  const A = new V3(...a), B = new V3(...b);
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, A.distanceTo(B) + 0.004), mat);
  m.position.copy(A).add(B).multiplyScalar(0.5);
  m.lookAt(B.x, B.y, B.z);
  return m;
}

/**
 * Altura de la parte de arriba del coche en el plano central a la altura z
 * (carrocería o cabina, lo que esté más alto) y si ahí hay cristal.
 */
export function topAt(car, z) {
  const ring = (verts, k) => verts.map((r) => [r[k].z, r[k].y]);
  const interp = (pts, z) => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [z0, y0] = pts[i], [z1, y1] = pts[i + 1];
      if (z <= z0 && z >= z1) return { y: y0 + ((z0 - z) / (z0 - z1 || 1)) * (y1 - y0), i };
    }
    return null;
  };
  const body = interp(ring(car.byId.carroceria.verts, 4), z);
  const cabV = car.byId.cabina.verts;
  const cab = interp(ring(cabV, 2), z);
  let y = body?.y ?? 0, vidrio = false;
  if (cab && cab.y > y) {
    y = cab.y;
    const luneta = car.byId.cabina.def.detalles?.some((d) => d.cara?.[0] === 2 && d.cara?.[1] === 2);
    vidrio = cab.i === 0 || (cab.i === 2 && luneta);
  }
  return { y, vidrio };
}

/**
 * Punto de la tapa delantera o trasera de la carrocería en (u, v): u de la
 * esquina derecha (0) a la izquierda (1), v de abajo (0) a arriba (1).
 * Devuelve [x, y, z] y el signo de la normal en z (+1 delante, −1 detrás).
 */
export function capPoint(car, extremo, u, v) {
  const q = car.byId.carroceria.capQuad(extremo, [1, 3]);
  const A = q[0], B = q[1], C = q[2], D = q[3];
  const lo = new V3().lerpVectors(A, B, u), hi = new V3().lerpVectors(D, C, u);
  return lo.lerp(hi, v).toArray();
}

/** Punto del lado derecho de la carrocería a la altura z, en el tramo j (1 bajo, 2 alto) y u. */
export function sidePoint(car, z, j, u) {
  const verts = car.byId.carroceria.verts;
  for (let i = 0; i < verts.length - 1; i++) {
    const z0 = verts[i][j].z, z1 = verts[i + 1][j].z;
    if (z <= z0 && z >= z1) {
      const t = (z0 - z) / (z0 - z1 || 1);
      const a = new V3().lerpVectors(verts[i][j], verts[i][j + 1], u);
      const b = new V3().lerpVectors(verts[i + 1][j], verts[i + 1][j + 1], u);
      return a.lerp(b, t);
    }
  }
  return null;
}

/**
 * Altura de la superficie de arriba de la carrocería en (x, z): entre el
 * centro y el borde superior del anillo (capó, maletero). null fuera del coche.
 */
export function topSurface(car, x, z) {
  const v = car.byId.carroceria.verts;
  for (let i = 0; i < v.length - 1; i++) {
    const z0 = v[i][4].z, z1 = v[i + 1][4].z;
    if (z <= z0 && z >= z1) {
      const t = (z0 - z) / (z0 - z1 || 1);
      const yc = v[i][4].y + (v[i + 1][4].y - v[i][4].y) * t;
      const ye = v[i][3].y + (v[i + 1][3].y - v[i][3].y) * t;
      const xe = v[i][3].x + (v[i + 1][3].x - v[i][3].x) * t;
      return yc + (ye - yc) * Math.min(1, Math.abs(x) / (xe || 1));
    }
  }
  return null;
}

/** Normal hacia fuera (lado derecho) del lateral de la carrocería en z, tramo j. */
export function sideNormal(car, z, j, u) {
  const a = sidePoint(car, z + 0.08, j, u), b = sidePoint(car, z - 0.08, j, u);
  const c = sidePoint(car, z, j, Math.min(1, u + 0.2)), d = sidePoint(car, z, j, Math.max(0, u - 0.2));
  if (!a || !b || !c || !d) return new V3(1, 0, 0);
  const n = new V3().subVectors(a, b).cross(new V3().subVectors(c, d)).normalize();
  return n.x < 0 ? n.negate() : n;
}
