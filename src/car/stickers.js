import * as THREE from 'three';
import { DecalGeometry } from 'three/addons/geometries/DecalGeometry.js';

// Pegatinas libres: se colocan tocando la carrocería y se proyectan sobre
// ella (DecalGeometry). Se guardan como punto y normal en coordenadas del
// coche; cada vez que el coche cambia se vuelven a proyectar sobre la forma
// actual, así que siguen la deformación.
//
// Formato de una pegatina (design.pegatinas[]):
//   { tipo, texto, color, p: [x, y, z], n: [nx, ny, nz], tam, giro, espejo }
// La de imagen propia lleva además img (data URL, pequeña) y asp (ancho / alto).
//
// Para un tipo nuevo: una entrada en PEGATINAS con su dibujo en un canvas.
// `aspecto` es ancho / alto (un número o una función de la pegatina).

const TAU = Math.PI * 2;

function poly(g, pts) {
  g.beginPath();
  pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
}

function paw(g, color) {
  g.fillStyle = color;
  g.beginPath(); g.ellipse(128, 160, 62, 52, 0, 0, TAU); g.fill();
  for (const [x, y, r] of [[52, 96, 24], [96, 58, 26], [160, 58, 26], [204, 96, 24]]) {
    g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}

export const PEGATINAS = {
  texto: {
    nombre: 'Texto',
    // El ancho de la pegatina se ajusta al largo del texto.
    aspecto: (s) => Math.min(6, Math.max(1.2, String(s.texto || 'CookyeCat').slice(0, 24).length * 0.62 + 0.3)),
    dibujar: (g, s, w, h) => {
      const t = (s.texto || 'CookyeCat').slice(0, 24);
      let size = h * 0.8;
      g.font = `900 ${size}px system-ui, sans-serif`;
      size = Math.min(size, (size * (w * 0.94)) / Math.max(1, g.measureText(t).width));
      g.font = `900 ${size}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.lineWidth = size * 0.12; g.strokeStyle = 'rgba(0,0,0,0.35)';
      g.strokeText(t, w / 2, h / 2 + size * 0.04);
      g.fillStyle = s.color;
      g.fillText(t, w / 2, h / 2 + size * 0.04);
    },
  },
  numero: {
    nombre: 'Número', aspecto: 1,
    dibujar: (g, s) => {
      g.fillStyle = '#f7f7f2'; g.beginPath(); g.arc(128, 128, 122, 0, TAU); g.fill();
      g.lineWidth = 12; g.strokeStyle = s.color; g.beginPath(); g.arc(128, 128, 108, 0, TAU); g.stroke();
      const t = String(s.texto || '7').slice(0, 3);
      g.fillStyle = s.color; g.font = `900 ${t.length > 2 ? 100 : t.length > 1 ? 130 : 160}px system-ui, sans-serif`;
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 128, 140);
    },
  },
  huella: { nombre: 'Huella', aspecto: 1, dibujar: (g, s) => paw(g, s.color) },
  gato: {
    nombre: 'Cara de gato', aspecto: 1,
    dibujar: (g, s) => {
      g.fillStyle = s.color;
      poly(g, [[40, 120], [52, 20], [110, 70]]);
      poly(g, [[216, 120], [204, 20], [146, 70]]);
      g.beginPath(); g.ellipse(128, 142, 100, 86, 0, 0, TAU); g.fill();
      g.globalCompositeOperation = 'destination-out';
      for (const x of [88, 168]) { g.beginPath(); g.ellipse(x, 128, 16, 24, 0, 0, TAU); g.fill(); }
      poly(g, [[116, 168], [140, 168], [128, 182]]);
      g.globalCompositeOperation = 'source-over';
    },
  },
  estrella: {
    nombre: 'Estrella', aspecto: 1,
    dibujar: (g, s) => {
      g.fillStyle = s.color;
      poly(g, Array.from({ length: 10 }, (_, i) => {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 50 : 120;
        return [128 + Math.cos(a) * r, 136 + Math.sin(a) * r];
      }));
    },
  },
  rayo: {
    nombre: 'Rayo', aspecto: 1,
    dibujar: (g, s) => { g.fillStyle = s.color; poly(g, [[150, 8], [56, 140], [118, 140], [92, 248], [200, 104], [136, 104], [172, 8]]); },
  },
  corazon: {
    nombre: 'Corazón', aspecto: 1,
    dibujar: (g, s) => {
      g.fillStyle = s.color;
      g.beginPath(); g.moveTo(128, 230);
      g.bezierCurveTo(10, 150, 20, 30, 128, 80);
      g.bezierCurveTo(236, 30, 246, 150, 128, 230);
      g.fill();
    },
  },
  llama: {
    nombre: 'Llama', aspecto: 1,
    dibujar: (g, s) => {
      g.fillStyle = s.color;
      g.beginPath(); g.moveTo(128, 250);
      g.bezierCurveTo(30, 240, 40, 120, 100, 20);
      g.bezierCurveTo(110, 90, 150, 100, 160, 60);
      g.bezierCurveTo(230, 140, 230, 240, 128, 250);
      g.fill();
      g.fillStyle = '#ffd21a';
      g.beginPath(); g.moveTo(128, 236);
      g.bezierCurveTo(80, 230, 80, 170, 118, 120);
      g.bezierCurveTo(130, 170, 170, 170, 168, 190);
      g.bezierCurveTo(172, 225, 150, 236, 128, 236);
      g.fill();
    },
  },
  cuadros: {
    nombre: 'Bandera a cuadros', aspecto: 1.5,
    dibujar: (g, s, w, h) => {
      const n = 6, m = 4, cw = w / n, ch = h / m;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
        g.fillStyle = (i + j) % 2 ? '#15171c' : '#f7f7f2';
        g.fillRect(i * cw, j * ch, cw + 1, ch + 1);
      }
    },
  },
  imagen: {
    nombre: 'Imagen propia',
    imagen: true, // se dibuja la foto que sube la persona (ver readImage)
    aspecto: (s) => s.asp ?? 1,
    dibujar: (g, s, w, h) => { // sin imagen todavía: un hueco con un signo +
      g.strokeStyle = s.color; g.lineWidth = 10; g.setLineDash([18, 12]);
      g.strokeRect(8, 8, w - 16, h - 16);
      g.setLineDash([]); g.fillStyle = s.color; g.fillRect(w / 2 - 8, h / 2 - 50, 16, 100); g.fillRect(w / 2 - 50, h / 2 - 8, 100, 16);
    },
  },
};

/** Lado mayor de una imagen propia, en píxeles (se guarda dentro del diseño). */
const IMG_MAX = 256;

/**
 * Lee una imagen del dispositivo y la deja pequeña para guardarla en el
 * diseño: { img: data URL, asp }. Se queda con lo que pese menos (WebP o PNG).
 */
export async function readImage(file) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, IMG_MAX / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(bmp.width * k));
  c.height = Math.max(1, Math.round(bmp.height * k));
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close?.();
  const webp = c.toDataURL('image/webp', 0.82);
  const png = c.toDataURL('image/png');
  const img = webp.startsWith('data:image/webp') && webp.length < png.length ? webp : png;
  return { img, asp: Math.round((c.width / c.height) * 1000) / 1000 };
}

/** Huella corta de un texto largo (para la caché de materiales). */
const hash = (t) => {
  let h = 0;
  for (let i = 0; i < t.length; i += 7) h = (Math.imul(h, 31) + t.charCodeAt(i)) | 0;
  return `${t.length}:${h}`;
};

export const STICKER_DEFAULT = { tipo: 'huella', texto: 'CookyeCat', color: '#15171c', tam: 0.35, giro: 0, espejo: true };

// Un material por aspecto distinto (tipo, texto y color); se reutilizan.
const cache = new Map();
const aspectOf = (s) => {
  const a = (PEGATINAS[s.tipo] ?? PEGATINAS.huella).aspecto;
  return typeof a === 'function' ? a({ ...STICKER_DEFAULT, ...s }) : a;
};

function material(s) {
  const def = PEGATINAS[s.tipo] ?? PEGATINAS.huella;
  const asp = aspectOf(s);
  const foto = def.imagen && typeof s.img === 'string' && s.img.startsWith('data:image/');
  const key = foto ? `img|${hash(s.img)}` : `${s.tipo}|${s.texto}|${s.color}`;
  if (!cache.has(key)) {
    const c = document.createElement('canvas');
    c.width = Math.round(256 * Math.max(1, asp));
    c.height = 256;
    def.dibujar(c.getContext('2d'), { ...STICKER_DEFAULT, ...s }, c.width, c.height);
    const map = new THREE.CanvasTexture(c);
    if (foto) {
      // La foto llega un momento después: se pinta encima del hueco.
      const im = new Image();
      im.onload = () => {
        const g = c.getContext('2d');
        g.clearRect(0, 0, c.width, c.height);
        g.drawImage(im, 0, 0, c.width, c.height);
        map.needsUpdate = true;
      };
      im.src = s.img;
    }
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
    cache.set(key, new THREE.MeshStandardMaterial({
      map, transparent: true, depthWrite: false, roughness: 0.5,
      polygonOffset: true, polygonOffsetFactor: -4,
    }));
  }
  return cache.get(key);
}

const V3 = THREE.Vector3;
const ray = new THREE.Raycaster();
const dummy = new THREE.Object3D();

/** Proyecta una pegatina sobre la carrocería visible. Devuelve la malla (coords. del coche) o null. */
function project(car, s, p, n, targets) {
  const inv = car.body.matrixWorld.clone().invert();
  const P = new V3(...p).applyMatrix4(car.body.matrixWorld);
  const N = new V3(...n).transformDirection(car.body.matrixWorld);
  ray.set(P.clone().addScaledVector(N, 0.25), N.clone().negate());
  ray.far = 0.6;
  const hit = ray.intersectObjects(targets, false)[0];
  if (!hit) return null;
  const nrm = hit.face.normal.clone().transformDirection(hit.object.matrixWorld);
  if (nrm.dot(N) < 0) nrm.negate();
  dummy.position.copy(hit.point);
  dummy.lookAt(hit.point.clone().add(nrm));
  dummy.rotateZ(s.giro ?? 0);
  const asp = aspectOf(s);
  const tam = s.tam ?? 0.35;
  const geo = new DecalGeometry(hit.object, hit.point, dummy.rotation, new V3(tam, tam / asp, Math.max(0.12, tam * 0.6)));
  if (!geo.attributes.position.count) return null;
  geo.applyMatrix4(inv);
  const mesh = new THREE.Mesh(geo, material(s));
  mesh.userData.sinSombra = true;
  mesh.renderOrder = 2;
  return mesh;
}

/** Todas las pegatinas del coche (y su espejo si lo piden). */
export function buildStickers(car, list = []) {
  const g = new THREE.Group();
  if (!list.length) return g;
  car.group.updateMatrixWorld(true);
  const targets = car.blocks.filter((b) => !b.hidden).flatMap((b) => b.meshes);
  list.forEach((s, i) => {
    const sides = s.espejo ? [1, -1] : [1];
    for (const sx of sides) {
      const p = [s.p[0] * sx, s.p[1], s.p[2]], n = [s.n[0] * sx, s.n[1], s.n[2]];
      const giro = sx < 0 ? -(s.giro ?? 0) : s.giro;
      const m = project(car, { ...s, giro }, p, n, targets);
      if (m) {
        m.userData.pegatina = i;
        g.add(m);
      }
    }
  });
  return g;
}

/** Punto y normal (en coordenadas del coche) de un impacto del ratón sobre la carrocería. */
export function surfaceHit(car, raycaster) {
  const targets = car.blocks.filter((b) => !b.hidden).flatMap((b) => b.meshes);
  const hit = raycaster.intersectObjects(targets, false)[0];
  if (!hit) return null;
  const inv = car.body.matrixWorld.clone().invert();
  const p = hit.point.clone().applyMatrix4(inv);
  const n = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).transformDirection(inv);
  if (n.dot(raycaster.ray.direction.clone().transformDirection(inv)) > 0) n.negate();
  const r = (v) => Math.round(v * 1000) / 1000;
  return { p: p.toArray().map(r), n: n.toArray().map(r) };
}

/**
 * Punto y normal de un sitio con nombre (para las plantillas, que no se
 * colocan tocando): 'puerta' (lateral derecho, a media cabina), 'capo' y
 * 'techo'. Devuelve { p, n } en coordenadas del coche o null.
 */
export function stickerAt(car, lugar) {
  const r = (v) => Math.round(v * 1000) / 1000;
  car.group.updateMatrixWorld(true);
  const cab = car.byId.cabina.verts, body = car.byId.carroceria.verts;
  let from, dir;
  if (lugar === 'puerta') {
    const z = (cab[0][1].z + cab[cab.length - 1][1].z) / 2;
    const ring = body.reduce((a, b) => (Math.abs(b[2].z - z) < Math.abs(a[2].z - z) ? b : a));
    const y = (ring[1].y + ring[2].y) / 2 + 0.02;
    from = new V3(2.5, y, z); dir = new V3(-1, 0, 0);
  } else if (lugar === 'capo') {
    const z = (body[0][4].z + cab[0][1].z) / 2;
    from = new V3(0, 5, z); dir = new V3(0, -1, 0);
  } else {
    const z = (cab[1][2].z + cab[2][2].z) / 2;
    from = new V3(0, 5, z); dir = new V3(0, -1, 0);
  }
  const rc = new THREE.Raycaster(from.applyMatrix4(car.body.matrixWorld), dir.transformDirection(car.body.matrixWorld));
  const hit = surfaceHit(car, rc);
  return hit ? { p: hit.p.map(r), n: hit.n.map(r) } : null;
}
