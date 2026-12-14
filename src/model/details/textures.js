import * as THREE from 'three';

// Dibujos de los detalles de la carrocería (faros, pilotos, parrillas…).
//
// Cada dibujo recibe dos lienzos del mismo tamaño: `base` (color, con
// transparencia fuera de la forma) y `luz` (lo que brilla, sobre negro).
// Las coordenadas van en píxeles; u = 0 es el lado interior (hacia el centro
// del coche) y u = W el exterior.

const path = (g, W, H, pts) => {
  g.beginPath();
  pts.forEach(([u, v], i) => (i ? g.lineTo(u * W, v * H) : g.moveTo(u * W, v * H)));
  g.closePath();
};

/** Contorno suavizado: une los puntos con curvas por sus puntos medios. */
const smoothPath = (g, W, H, pts) => {
  const P = pts.map(([u, v]) => [u * W, v * H]);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  g.beginPath();
  let m = mid(P[P.length - 1], P[0]);
  g.moveTo(...m);
  for (let i = 0; i < P.length; i++) {
    const n = mid(P[i], P[(i + 1) % P.length]);
    g.quadraticCurveTo(P[i][0], P[i][1], n[0], n[1]);
  }
  g.closePath();
};

const hexMesh = (g, W, H, size, stroke) => {
  g.strokeStyle = stroke;
  g.lineWidth = Math.max(1.5, size * 0.28);
  const dx = size * Math.sqrt(3);
  for (let row = -1, y = 0; y < H + size * 2; row++, y = row * size * 1.5) {
    for (let x = (row % 2) * dx * 0.5 - dx; x < W + dx; x += dx) {
      g.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = Math.PI / 6 + (i * Math.PI) / 3;
        g.lineTo(x + size * Math.cos(a), y + size * Math.sin(a));
      }
      g.closePath();
      g.stroke();
    }
  }
};

export const DRAW = {
  /** Tira de luz de lado a lado de la zaga. */
  barraLuz(base, luz, W, H) {
    const g = base.getContext('2d');
    g.fillStyle = '#1c0205';
    g.beginPath();
    g.roundRect(0, H * 0.2, W, H * 0.6, H * 0.3);
    g.fill();
    g.fillStyle = '#6e0a12';
    g.fillRect(0, H * 0.36, W, H * 0.28);
    const l = luz.getContext('2d');
    l.shadowColor = '#ff2433';
    l.shadowBlur = H * 0.2;
    l.fillStyle = '#ff2433';
    l.fillRect(0, H * 0.4, W, H * 0.2);
  },

  /** Parrilla: panal hexagonal con marco y el emblema del gato. */
  parrilla(base, luz, W, H) {
    const g = base.getContext('2d');
    const shape = [[0.06, 0.08], [0.94, 0.08], [1, 0.5], [0.9, 0.95], [0.1, 0.95], [0, 0.5]];
    smoothPath(g, W, H, shape);
    g.fillStyle = '#060607';
    g.fill();
    g.save();
    g.clip();
    hexMesh(g, W, H, H * 0.07, '#2f3238');
    g.restore();
    g.lineWidth = H * 0.05;
    g.strokeStyle = '#0d0d0f';
    smoothPath(g, W, H, shape);
    g.stroke();
    drawEmblem(g, W / 2, H * 0.47, H * 0.2);
  },

  /** Toma de aire inferior. */
  toma(base, luz, W, H) {
    const g = base.getContext('2d');
    const shape = [[0.02, 0.15], [0.3, 0.3], [0.7, 0.3], [0.98, 0.15], [0.94, 0.85], [0.06, 0.85]];
    smoothPath(g, W, H, shape);
    g.fillStyle = '#060607';
    g.fill();
    g.save();
    g.clip();
    hexMesh(g, W, H, H * 0.11, '#26282d');
    g.restore();
    g.lineWidth = H * 0.06;
    g.strokeStyle = '#121215';
    g.stroke();
  },

  /** Difusor trasero con aletas verticales. */
  difusor(base, luz, W, H) {
    const g = base.getContext('2d');
    const shape = [[0, 0.1], [1, 0.1], [0.92, 0.95], [0.08, 0.95]];
    path(g, W, H, shape);
    g.fillStyle = '#0c0c0e';
    g.fill();
    g.strokeStyle = '#2b2d33';
    g.lineWidth = W * 0.012;
    for (let i = 1; i < 8; i++) {
      g.beginPath();
      g.moveTo(W * (0.08 + i * 0.105), H * 0.12);
      g.lineTo(W * (0.08 + i * 0.105), H * 0.93);
      g.stroke();
    }
    // Antiniebla trasero.
    const l = luz.getContext('2d');
    l.fillStyle = '#ff1a28';
    l.fillRect(W * 0.47, H * 0.3, W * 0.06, H * 0.14);
  },
};

/** Emblema CookyeCat: cabeza de gato cromada en un óvalo. */
function drawEmblem(g, cx, cy, r) {
  g.save();
  const chrome = g.createLinearGradient(cx, cy - r, cx, cy + r);
  chrome.addColorStop(0, '#ffffff');
  chrome.addColorStop(0.5, '#8c95a1');
  chrome.addColorStop(1, '#e4e8ee');
  g.fillStyle = chrome;
  g.beginPath();
  g.ellipse(cx, cy, r * 1.25, r, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#121418';
  g.beginPath();
  g.ellipse(cx, cy, r * 1.08, r * 0.84, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = chrome;
  // Cabeza y orejas.
  g.beginPath();
  g.moveTo(cx - r * 0.62, cy - r * 0.05);
  g.lineTo(cx - r * 0.55, cy - r * 0.68);
  g.lineTo(cx - r * 0.22, cy - r * 0.38);
  g.lineTo(cx + r * 0.22, cy - r * 0.38);
  g.lineTo(cx + r * 0.55, cy - r * 0.68);
  g.lineTo(cx + r * 0.62, cy - r * 0.05);
  g.quadraticCurveTo(cx + r * 0.6, cy + r * 0.55, cx, cy + r * 0.58);
  g.quadraticCurveTo(cx - r * 0.6, cy + r * 0.55, cx - r * 0.62, cy - r * 0.05);
  g.fill();
  g.fillStyle = '#121418';
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(cx + s * r * 0.25, cy + r * 0.05, r * 0.09, r * 0.13, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** Texturas de un detalle: { map, emissiveMap }. */
export function detailTextures(dibujo, w = 512, h = 256, pintar = null) {
  const base = document.createElement('canvas');
  const luz = document.createElement('canvas');
  base.width = luz.width = w;
  base.height = luz.height = h;
  const lc = luz.getContext('2d');
  lc.fillStyle = '#000';
  lc.fillRect(0, 0, w, h);
  if (pintar) pintar(base, w, h, luz);
  else DRAW[dibujo](base, luz, w, h);
  const tex = (c) => {
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  };
  return { map: tex(base), emissiveMap: tex(luz) };
}
