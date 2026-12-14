import * as THREE from 'three';
import { greenhouseOf } from '../bodyGenerator.js';

// Lunas: parabrisas, ventanillas laterales y luneta.
//
// Cada luna es un parche (ver BodyDetails.js) cuya forma se dibuja aquí a
// partir de las medidas del habitáculo, en metros: el cristal con su marco
// negro y, en las ventanillas, el pilar B. Así los contornos son limpios y
// no dependen de la resolución de la malla.

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const circ = (q) => Math.sqrt(1 - (1 - Math.min(1, q)) ** 2);

/** Ancho relativo en planta cerca de morro y zaga (igual que el generador). */
const plan = (base, t) => 0.72 + 0.28 * circ((Math.min(t, 1 - t) * base.largo) / (base.radioPlanta ?? 0.38));

/** Rasteriza una máscara: fn(px, py) → 0 fuera, 1 marco, 2 cristal. */
function rasterize(canvas, W, H, fn) {
  const g = canvas.getContext('2d');
  const img = g.createImageData(W, H);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      const m = fn(px + 0.5, py + 0.5);
      if (!m) continue;
      const o = (py * W + px) * 4;
      // Cristal: degradado vertical (más claro arriba, como el techo interior).
      const c = m === 2 ? 110 + 110 * (1 - py / H) : 0;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = c;
      img.data[o + 3] = 255;
    }
  }
  // Suavizado del borde: se dibuja con un desenfoque mínimo.
  const tmp = document.createElement('canvas');
  tmp.width = W;
  tmp.height = H;
  tmp.getContext('2d').putImageData(img, 0, 0);
  g.filter = 'blur(0.8px)';
  g.drawImage(tmp, 0, 0);
  g.filter = 'none';
}

/** Camino con esquinas redondeadas por un polígono (en píxeles). */
function roundedPoly(g, pts, r) {
  const n = pts.length;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const p = pts[i], a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, da / 2), rb = Math.min(r, db / 2);
    const p1 = [p[0] + (a[0] - p[0]) * ra / da, p[1] + (a[1] - p[1]) * ra / da];
    const p2 = [p[0] + (b[0] - p[0]) * rb / db, p[1] + (b[1] - p[1]) * rb / db];
    if (i === 0) g.moveTo(...p1); else g.lineTo(...p1);
    g.quadraticCurveTo(p[0], p[1], p2[0], p2[1]);
  }
  g.closePath();
}

/**
 * Luna plana entre dos puntos del perfil central (parabrisas o luneta).
 * a: borde inferior, b: borde superior, cada uno { z, y, semi } (semiancho
 * útil del cristal en ese borde).
 */
function screenPatch(a, b, outward) {
  const dz = b.z - a.z, dy = b.y - a.y;
  const len = Math.hypot(dz, dy);
  const up = V(0, dy / len, dz / len);
  // Normal hacia fuera en el plano central (hacia delante o hacia atrás).
  const n = V(0, -dz / len, dy / len).multiplyScalar(outward);
  if (n.y < 0) n.negate();
  const mid = V(0, (a.y + b.y) / 2, (a.z + b.z) / 2);
  const Wm = Math.max(a.semi, b.semi) * 2 + 0.2;
  const Hm = len + 0.12;
  return {
    dibujo: 'luna',
    material: 'cristal',
    centro: mid.clone().addScaledVector(n, 1.2),
    direccion: n.clone().negate(),
    arriba: up,
    tamano: [Wm, Hm],
    pintar(canvas, W, H) {
      const g = canvas.getContext('2d');
      const X = (x) => (0.5 + x / Wm) * W;
      const Y = (v) => (0.5 - v / Hm) * H; // v desde el centro, hacia arriba
      const shape = (inset) => {
        const vb = -len / 2 + inset, vt = len / 2 - inset;
        const sb = a.semi - inset, st = b.semi - inset;
        // Borde superior algo curvado, como los parabrisas reales.
        return [[X(-sb), Y(vb)], [X(sb), Y(vb)], [X(st), Y(vt)], [X(st * 0.5), Y(vt + 0.012)], [X(-st * 0.5), Y(vt + 0.012)], [X(-st), Y(vt)]];
      };
      const r = (0.07 / Wm) * W;
      roundedPoly(g, shape(0), r);
      g.fillStyle = '#000000';
      g.fill();
      // Cristal con la serigrafía negra en degradado de puntos junto al marco.
      roundedPoly(g, shape(0.045), r * 0.7);
      const grd = g.createLinearGradient(0, Y(len / 2), 0, Y(-len / 2));
      grd.addColorStop(0, '#ffffff');
      grd.addColorStop(1, '#707070');
      g.fillStyle = grd;
      g.fill();
      g.save();
      g.clip();
      g.fillStyle = '#000000';
      const step = (0.012 / Wm) * W;
      const [x0, y0] = [X(-a.semi), Y(len / 2)];
      for (let y = y0; y < Y(-len / 2); y += step) {
        for (let x = x0; x < X(a.semi); x += step) {
          // Puntos más grandes cerca del borde superior y de los lados.
          const dTop = (y - Y(len / 2 - 0.045)) / H;
          const k = Math.max(0, 1 - dTop * 9);
          if (k > 0.05) {
            g.beginPath();
            g.arc(x, y, step * 0.45 * k, 0, Math.PI * 2);
            g.fill();
          }
        }
      }
      g.restore();
    },
  };
}

export function glassPatches(base, frame) {
  const G = greenhouseOf(base);
  const L = base.largo;
  const zAt = frame.zAt;
  const out = [];

  // Parabrisas: de la base (capó) al borde del techo.
  {
    const t0 = G.tCowl + 0.006;
    const t1 = G.tWs + (G.tFlat0 - G.tWs) * 0.75;
    const a = { z: zAt(t0), y: G.techoCentro(t0)[1] + 0.01, semi: G.cintura(t0)[0] * 0.98 - 0.09 };
    const b = { z: zAt(t1), y: G.techoCentro(t1)[1], semi: G.techoLado(t1)[0] - 0.07 };
    out.push(screenPatch(a, b, 1));
  }

  // Luneta: del techo hacia el maletero o, en portones, hasta media altura.
  {
    const t1 = G.tFlat1 + 0.012;
    let a;
    if (G.hatch) {
      const t0 = 0.995;
      const y0 = G.cintura(t0)[1] + G.gh(t0) * 0.3;
      a = { z: zAt(t0) - 0.03, y: y0, semi: G.techoLado(t0)[0] * plan(base, t0) - 0.08 };
    } else {
      // Con caída muy vertical (cabina de pickup) el borde baja hasta la cintura.
      const t0 = G.tTail - 0.008;
      a = { z: zAt(t0), y: Math.min(G.techoCentro(t0)[1] + 0.01, G.cintura(t0)[1] + 0.1 + G.gh(t0) * 0.2), semi: G.cintura(t0)[0] * plan(base, t0) * 0.95 - 0.1 };
    }
    const b = { z: zAt(t1), y: G.techoCentro(t1)[1] - 0.01, semi: (G.techoLado(t1)[0] - 0.08) * plan(base, t1) };
    if (b.y - a.y > 0.12) out.push(screenPatch(a, b, -1));
  }

  // Ventanillas laterales: máscara en vista lateral (z, y).
  {
    const N = 800;
    const belt = new Float32Array(N + 1), roof = new Float32Array(N + 1);
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      belt[i] = G.cintura(t)[1];
      roof[i] = G.gh(t) > 0.02 ? G.techoLado(t)[1] : -1;
    }
    // Erosión del borde del techo a lo largo de t: deja los pilares A y C.
    // Hacia delante (pilar A) y hacia atrás (pilar C) con distancias distintas.
    const erode = (front, back) => {
      const rf = Math.round((front / L) * N), rb = Math.round((back / L) * N);
      const e = new Float32Array(N + 1);
      for (let i = 0; i <= N; i++) {
        let m = Infinity;
        for (let j = Math.max(0, i - rf); j <= Math.min(N, i + rb); j++) m = Math.min(m, roof[j]);
        e[i] = m;
      }
      return e;
    };
    const pillarC = G.hatch ? 0.14 : 0.3;
    const roofGlass = erode(0.24, pillarC), roofFrame = erode(0.18, pillarC - 0.06);
    const tEnd = G.hatch ? 1 - 0.34 / L : G.tTail;
    const z0 = zAt(G.tCowl), z1 = zAt(G.hatch ? 1 : G.tTail);
    const zc = (z0 + z1) / 2, wz = Math.abs(z0 - z1) + 0.1;
    let yMin = Infinity, yMax = -Infinity;
    for (let i = 0; i <= N; i++) if (roof[i] > 0) { yMin = Math.min(yMin, belt[i]); yMax = Math.max(yMax, roof[i]); }
    const yc = (yMin + yMax) / 2, hy = yMax - yMin + 0.08;
    const twoDoor = base.puertas === 2;
    for (const s of [1, -1]) {
      out.push({
        dibujo: 'luna',
        material: 'cristal',
        centro: V(s * 1.9, yc, zc),
        direccion: V(-s, 0, 0),
        arriba: V(0, 1, 0),
        tamano: [wz, hy],
        espejo: s < 0,
        pintar(canvas, W, H) {
          rasterize(canvas, W, H, (px, py) => {
            const z = zc + (px / W - 0.5) * wz;
            const y = yc + (0.5 - py / H) * hy;
            const t = (L / 2 - z) / L;
            if (t <= G.tCowl || t >= (G.hatch ? 1 - 0.25 / L : G.tTail)) return 0;
            const i = Math.round(t * N);
            if (roofFrame[i] < 0) return 0;
            const inFrame = y > belt[i] + 0.012 && y < roofFrame[i] - 0.012;
            if (!inFrame) return 0;
            const pillarB = !twoDoor && Math.abs(t - G.tB) * L < 0.045;
            const inGlass = !pillarB && t < tEnd && y > belt[i] + 0.03 && y < roofGlass[i] - 0.03;
            return inGlass ? 2 : 1;
          });
        },
      });
    }
  }
  return out;
}
