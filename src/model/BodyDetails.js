import * as THREE from 'three';
import { MeshBVH } from 'three-mesh-bvh';
import { DETAILS } from './details/index.js';
import { detailTextures } from './details/textures.js';

// Parches de detalle pegados a la carrocería.
//
// Cada parche es una rejilla fina que se proyecta sobre la carrocería en
// reposo. Cada vértice guarda el triángulo que ha tocado y sus coordenadas
// baricéntricas, así que al deformar la carrocería el parche se recoloca
// solo, sin volver a proyectar. La forma nítida la da la textura (con
// transparencia), no la rejilla.

const GRID = [56, 28];
const GRID_RELIEVE = [110, 56];
const GRID_CRISTAL = [72, 40];
const LIFT = 0.0025; // separación sobre la pintura

// Relieve (m) de cada dibujo: el parche se abomba hacia fuera siguiendo la
// forma de su textura, con los bordes a ras de la chapa. Así faros, pilotos,
// parrilla y tomas tienen volumen y no parecen pegatinas. Un spec puede
// fijar su propio valor con `relieve`.
const RELIEVE = { faro: 0.06, piloto: 0.05, barraLuz: 0.03, parrilla: 0.035, toma: 0.025, difusor: 0.035 };

/** Altura 0..1 de cada vértice a partir de la transparencia de la textura. */
function reliefField(canvas, uv, n) {
  const W = 128, H = Math.max(16, Math.round((128 * canvas.height) / canvas.width));
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const ctx = c.getContext('2d');
  ctx.filter = 'blur(2.5px)';
  ctx.drawImage(canvas, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data;
  const out = new Float32Array(n);
  const ss = (a, b, x) => { const q = Math.min(1, Math.max(0, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  for (let k = 0; k < n; k++) {
    const x = Math.min(W - 1, Math.max(0, Math.round(uv[k * 2] * (W - 1))));
    const y = Math.min(H - 1, Math.max(0, Math.round((1 - uv[k * 2 + 1]) * (H - 1))));
    out[k] = ss(0.3, 0.92, data[(y * W + x) * 4 + 3] / 255);
  }
  return out;
}

export class BodyDetails {
  /** opts: { faros, pilotos } estilos elegidos (vacío = los de la base). */
  constructor(car, materials, opts = {}) {
    this.car = car;
    this.materials = materials;
    this.group = new THREE.Group();
    this.patches = [];
    // Copia con índice propio: el BVH reordena los triángulos de su geometría.
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', car.restMesh.geometry.attributes.position);
    geo.setIndex(new THREE.BufferAttribute(car.restMesh.geometry.index.array.slice(), 1));
    const bvh = new MeshBVH(geo);
    for (const fn of Object.values(DETAILS)) {
      for (const spec of fn(car.base, car.frame, opts)) {
        const patch = this.buildPatch(spec, bvh, geo);
        if (patch) this.patches.push(patch);
      }
    }
    this.update();
  }

  buildPatch(spec, bvh, geo) {
    const relieve = spec.material === 'cristal' ? 0 : spec.relieve ?? RELIEVE[spec.dibujo] ?? 0;
    const [nu, nv] = spec.material === 'cristal' ? GRID_CRISTAL : relieve > 0 ? GRID_RELIEVE : GRID;
    const dir = spec.direccion.clone().normalize();
    const up = spec.arriba.clone().addScaledVector(dir, -spec.arriba.dot(dir)).normalize();
    const right = new THREE.Vector3().crossVectors(dir, up).negate(); // derecha vista desde el proyector
    const idx = geo.index.array;
    const pos = geo.attributes.position;
    const ray = new THREE.Ray();
    const tri = new THREE.Triangle();
    const bary = new THREE.Vector3();
    const nrm = new THREE.Vector3();
    const n = (nu + 1) * (nv + 1);
    const verts = new Int32Array(n * 3).fill(-1); // vértices del triángulo tocado
    const coords = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    for (let j = 0; j <= nv; j++) {
      for (let i = 0; i <= nu; i++) {
        const k = j * (nu + 1) + i;
        const u = i / nu, v = j / nv;
        const o = spec.centro.clone()
          .addScaledVector(right, (u - 0.5) * spec.tamano[0])
          .addScaledVector(up, (v - 0.5) * spec.tamano[1]);
        ray.set(o, dir);
        const hit = bvh.raycastFirst(ray, THREE.DoubleSide);
        uv[k * 2] = spec.espejo ? 1 - u : u;
        uv[k * 2 + 1] = v;
        if (!hit || hit.distance > 1.5) continue;
        const f = hit.faceIndex;
        const a = idx[f * 3], b = idx[f * 3 + 1], c = idx[f * 3 + 2];
        tri.setFromAttributeAndIndices(pos, a, b, c);
        // Superficies muy de canto al proyector estirarían el dibujo: fuera.
        if (Math.abs(tri.getNormal(nrm).dot(dir)) < (spec.material === 'cristal' ? 0.42 : 0.15)) continue;
        tri.getBarycoord(hit.point, bary);
        verts.set([a, b, c], k * 3);
        coords.set([bary.x, bary.y, bary.z], k * 3);
      }
    }
    // Triángulos con sus tres vértices sobre la carrocería. El orden depende
    // de si el dibujo va reflejado, para que las caras miren hacia fuera.
    const index = [];
    for (let j = 0; j < nv; j++) {
      for (let i = 0; i < nu; i++) {
        const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1;
        if (verts[a * 3] < 0 || verts[b * 3] < 0 || verts[c * 3] < 0 || verts[d * 3] < 0) continue;
        index.push(a, c, b, b, c, d);
      }
    }
    if (!index.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(index);
    const glass = spec.material === 'cristal';
    const [tw, th] = spec.lienzo ?? (glass ? [1024, 512] : [512, 256]);
    const tex = detailTextures(spec.dibujo, tw, th, spec.pintar);
    const mat = new THREE.MeshPhysicalMaterial({
      map: tex.map,
      emissiveMap: tex.emissiveMap,
      emissive: '#ffffff',
      emissiveIntensity: spec.luz ?? 0,
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      side: THREE.DoubleSide,
    });
    if (glass) {
      // Cristal: muy brillante para reflejar el estudio, con el tintado del panel.
      Object.assign(mat, { emissiveMap: null, emissiveIntensity: 0, roughness: 0.03, metalness: 0.1, envMapIntensity: 1.6 });
      mat.color = this.materials.lunaTinte;
    }
    if (spec.dibujo === 'faro') {
      // Comparte el color con el material de faros: el tono elegido en el
      // panel (paints.js, LIGHT_TINTS) se aplica también aquí.
      mat.color = this.materials.faro.color;
      mat.emissive = this.materials.faro.emissive;
    }
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 1;
    mesh.userData.detalle = spec.dibujo;
    this.group.add(mesh);
    // Desplazamiento de cada vértice a lo largo de la normal de la chapa.
    const lift = new Float32Array(n).fill(LIFT);
    if (relieve > 0) {
      const h = reliefField(tex.map.image, uv, n);
      for (let k = 0; k < n; k++) lift[k] += relieve * h[k];
    }
    return { mesh, verts, coords, n, lift, dibujo: spec.dibujo, ranura: spec.ranura };
  }

  /** Oculta los parches cuya ranura ocupa una pieza añadida. */
  setHidden(ranuras) {
    for (const p of this.patches) {
      const own = [p.ranura ?? []].flat();
      p.mesh.visible = !own.some((r) => ranuras.has(r));
    }
  }

  /** Recoloca los parches sobre la carrocería deformada. */
  update() {
    const body = this.car.body.geometry;
    const bp = body.attributes.position.array;
    const bn = body.attributes.normal.array;
    for (const p of this.patches) {
      const out = p.mesh.geometry.attributes.position.array;
      for (let k = 0; k < p.n; k++) {
        if (p.verts[k * 3] < 0) continue;
        const wa = p.coords[k * 3], wb = p.coords[k * 3 + 1], wc = p.coords[k * 3 + 2];
        const a = p.verts[k * 3] * 3, b = p.verts[k * 3 + 1] * 3, c = p.verts[k * 3 + 2] * 3;
        const lift = p.lift[k];
        for (let e = 0; e < 3; e++) {
          const nrm = bn[a + e] * wa + bn[b + e] * wb + bn[c + e] * wc;
          out[k * 3 + e] = bp[a + e] * wa + bp[b + e] * wb + bp[c + e] * wc + nrm * lift;
        }
      }
      p.mesh.geometry.attributes.position.needsUpdate = true;
      p.mesh.geometry.computeVertexNormals();
      p.mesh.geometry.computeBoundingSphere();
    }
  }

  dispose() {
    for (const p of this.patches) {
      p.mesh.geometry.dispose();
      p.mesh.material.map.dispose();
      p.mesh.material.emissiveMap?.dispose();
      p.mesh.material.dispose();
    }
  }
}
