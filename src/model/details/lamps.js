// Estilos de faros y pilotos.
//
// Cada estilo dibuja su faro o piloto en dos lienzos: `base` (la carcasa, con
// transparencia fuera de la forma) y `luz` (lo que se ilumina, sobre negro).
// Coordenadas normalizadas: u de 0 (lado interior, hacia el centro del
// coche) a 1 (exterior, la esquina); v de 0 (arriba) a 1 (abajo).
//
// Para añadir un estilo: una entrada en HEADLIGHTS o TAILLIGHTS con su tamaño
// (ancho y alto en metros, relativos al coche en index.js) y su función
// draw. Una base lo elige con frontal.faros o trasera.pilotos. Opcional:
// montaje { dentro, envolver, subir } para colocarlo (ver lampMount).

// --- Ayudas de dibujo ------------------------------------------------------

function roundedPoly(g, W, H, pts, r) {
  const P = pts.map(([u, v]) => [u * W, v * H]);
  const n = P.length;
  g.beginPath();
  for (let i = 0; i < n; i++) {
    const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n];
    const da = Math.hypot(a[0] - p[0], a[1] - p[1]), db = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const ra = Math.min(r, da / 2), rb = Math.min(r, db / 2);
    const p1 = [p[0] + ((a[0] - p[0]) * ra) / da, p[1] + ((a[1] - p[1]) * ra) / da];
    const p2 = [p[0] + ((b[0] - p[0]) * rb) / db, p[1] + ((b[1] - p[1]) * rb) / db];
    if (i === 0) g.moveTo(...p1); else g.lineTo(...p1);
    g.quadraticCurveTo(p[0], p[1], p2[0], p2[1]);
  }
  g.closePath();
}

/** Carcasa: forma con fondo oscuro, reflejos y un borde fino. */
function housing(g, W, H, pts, r, [c0, c1, c2]) {
  roundedPoly(g, W, H, pts, r);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, c0);
  grd.addColorStop(0.55, c1);
  grd.addColorStop(1, c2);
  g.fillStyle = grd;
  g.fill();
  g.save();
  g.clip();
  // Reflejos verticales suaves del cromado interior.
  for (let i = 0; i < 9; i++) {
    const x = (0.06 + i * 0.11) * W;
    const s = g.createLinearGradient(x, 0, x + W * 0.05, 0);
    s.addColorStop(0, 'rgba(255,255,255,0)');
    s.addColorStop(0.5, 'rgba(210,220,235,0.07)');
    s.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = s;
    g.fillRect(x, 0, W * 0.05, H);
  }
  g.restore();
  g.lineWidth = Math.max(2, H * 0.025);
  g.strokeStyle = 'rgba(0,0,0,0.9)';
  roundedPoly(g, W, H, pts, r);
  g.stroke();
}

/** Línea de LED: tubo claro en la carcasa y luz con halo en el mapa de luz. */
function led(base, luz, W, H, pts, width, unlit, lit, glow = 1) {
  const draw = (g, color, w, blur) => {
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.strokeStyle = color;
    g.lineWidth = w * H;
    if (blur) { g.shadowColor = color; g.shadowBlur = blur * H; }
    g.beginPath();
    pts.forEach(([u, v], i) => (i ? g.lineTo(u * W, v * H) : g.moveTo(u * W, v * H)));
    g.stroke();
    g.restore();
  };
  draw(base.getContext('2d'), unlit, width, 0);
  draw(luz.getContext('2d'), lit, width, 0.08 * glow);
  draw(luz.getContext('2d'), lit, width * 0.6, 0);
}

/** Módulo de proyector: anillo cromado y lente oscura con brillo. */
function projector(base, luz, W, H, u, v, r, lit = 0.6) {
  const g = base.getContext('2d');
  const cx = u * W, cy = v * H, R = r * H;
  const ring = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  ring.addColorStop(0, '#f4f6fa');
  ring.addColorStop(0.5, '#59606b');
  ring.addColorStop(1, '#d9dde4');
  g.fillStyle = ring;
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fill();
  const lens = g.createRadialGradient(cx - R * 0.3, cy - R * 0.35, R * 0.05, cx, cy, R * 0.82);
  lens.addColorStop(0, '#dfe9f7');
  lens.addColorStop(0.25, '#43546b');
  lens.addColorStop(0.8, '#0a0d12');
  lens.addColorStop(1, '#1b2028');
  g.fillStyle = lens;
  g.beginPath();
  g.arc(cx, cy, R * 0.8, 0, Math.PI * 2);
  g.fill();
  const l = luz.getContext('2d');
  const gl = l.createRadialGradient(cx, cy, 0, cx, cy, R * 0.8);
  gl.addColorStop(0, `rgba(255,255,255,${lit})`);
  gl.addColorStop(1, 'rgba(255,255,255,0)');
  l.fillStyle = gl;
  l.beginPath();
  l.arc(cx, cy, R * 0.8, 0, Math.PI * 2);
  l.fill();
}

/** Cubo LED de faro matricial. */
function cube(base, luz, W, H, u, v, s) {
  const g = base.getContext('2d');
  const x = u * W, y = v * H, S = s * H;
  g.fillStyle = '#c9d0da';
  g.beginPath();
  g.roundRect(x - S / 2, y - S / 2, S, S, S * 0.2);
  g.fill();
  g.fillStyle = '#20262f';
  g.beginPath();
  g.roundRect(x - S * 0.38, y - S * 0.38, S * 0.76, S * 0.76, S * 0.15);
  g.fill();
  const l = luz.getContext('2d');
  l.fillStyle = 'rgba(255,255,255,0.55)';
  l.beginPath();
  l.roundRect(x - S * 0.3, y - S * 0.3, S * 0.6, S * 0.6, S * 0.12);
  l.fill();
}

const HEAD = ['#2b3038', '#0b0d11', '#1a1e25'];
const TAIL = ['#3d0309', '#160104', '#2a0206'];
const DRL = ['#d6dce5', '#ffffff'];
const RED = ['#6e0a12', '#ff2433'];

/** Ojo almendrado (forma de ojo de gato): inner/outer en [u, v]. */
function almond(g, W, H, [u0, v0], [u1, v1], up, down) {
  g.beginPath();
  g.moveTo(u0 * W, v0 * H);
  g.bezierCurveTo((u0 + 0.25) * W, (v0 - up) * H, (u1 - 0.3) * W, (v1 - up * 0.6) * H, u1 * W, v1 * H);
  g.bezierCurveTo((u1 - 0.15) * W, (v1 + down) * H, (u0 + 0.3) * W, (v0 + down * 0.9) * H, u0 * W, v0 * H);
  g.closePath();
}

/** Almohadilla redondeada (para la huella). */
function bean(g, x, y, rx, ry, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

// --- Faros -------------------------------------------------------------------

export const HEADLIGHTS = {
  gato: {
    nombre: 'Ojos de gato',
    tamano: [0.44, 0.27],
    montaje: { dentro: 0.32, envolver: 0.18, subir: -0.03 },
    draw(base, luz, W, H) {
      const g = base.getContext('2d');
      const A = [0.04, 0.7], B = [0.97, 0.24];
      // Párpado: carcasa oscura con borde grueso.
      almond(g, W, H, A, B, 0.62, 0.5);
      g.fillStyle = '#101317';
      g.fill();
      g.lineWidth = H * 0.07;
      g.strokeStyle = '#05060a';
      g.stroke();
      g.save();
      almond(g, W, H, A, B, 0.62, 0.5);
      g.clip();
      // Iris: degradado verde amarillento, centrado hacia el exterior.
      const cx = 0.56 * W, cy = 0.48 * H, R = 0.46 * H;
      const iris = g.createRadialGradient(cx, cy, R * 0.1, cx, cy, R * 1.6);
      iris.addColorStop(0, '#fffbd0');
      iris.addColorStop(0.45, '#e8f36a');
      iris.addColorStop(1, '#5d8a1c');
      g.fillStyle = iris;
      g.fillRect(0, 0, W, H);
      // Pupila rasgada vertical.
      g.fillStyle = '#07080b';
      bean(g, cx, cy, H * 0.09, H * 0.4);
      g.fill();
      // Brillo.
      g.fillStyle = 'rgba(255,255,255,0.95)';
      bean(g, cx + H * 0.16, cy - H * 0.18, H * 0.07, H * 0.06);
      g.fill();
      g.restore();
      // Luz: el iris brilla, la pupila no.
      const l = luz.getContext('2d');
      l.save();
      almond(l, W, H, A, B, 0.62, 0.5);
      l.clip();
      const gl = l.createRadialGradient(cx, cy, 0, cx, cy, R * 1.5);
      gl.addColorStop(0, 'rgba(255,255,230,0.95)');
      gl.addColorStop(1, 'rgba(200,230,120,0.25)');
      l.fillStyle = gl;
      l.fillRect(0, 0, W, H);
      l.fillStyle = '#000';
      bean(l, cx, cy, H * 0.09, H * 0.4);
      l.fill();
      l.restore();
    },
  },
  afilado: {
    nombre: 'Afilado',
    tamano: [0.68, 0.22],
    draw(base, luz, W, H) {
      const shape = [[0.02, 0.66], [0.3, 0.46], [0.7, 0.28], [1, 0.14], [0.99, 0.52], [0.72, 0.64], [0.36, 0.76], [0.06, 0.84]];
      housing(base.getContext('2d'), W, H, shape, H * 0.08, HEAD);
      led(base, luz, W, H, [[0.07, 0.68], [0.32, 0.51], [0.7, 0.34], [0.95, 0.23]], 0.06, ...DRL);
      for (const [u, v] of [[0.5, 0.58], [0.65, 0.51], [0.8, 0.44]]) projector(base, luz, W, H, u, v, 0.09, 0.4);
    },
  },
  matriz: {
    nombre: 'Matricial',
    tamano: [0.64, 0.21],
    draw(base, luz, W, H) {
      const shape = [[0.03, 0.3], [0.97, 0.16], [0.99, 0.72], [0.05, 0.8]];
      housing(base.getContext('2d'), W, H, shape, H * 0.1, HEAD);
      led(base, luz, W, H, [[0.08, 0.66], [0.08, 0.36], [0.93, 0.24]], 0.06, ...DRL);
      for (let i = 0; i < 6; i++) cube(base, luz, W, H, 0.24 + i * 0.12, 0.53 - i * 0.012, 0.2);
    },
  },
  redondeado: {
    nombre: 'Redondeado',
    tamano: [0.52, 0.24],
    draw(base, luz, W, H) {
      const shape = [[0.05, 0.28], [0.8, 0.1], [1, 0.32], [0.97, 0.78], [0.8, 0.9], [0.12, 0.84], [0.02, 0.56]];
      housing(base.getContext('2d'), W, H, shape, H * 0.16, HEAD);
      // C de luz alrededor del proyector principal, abierta hacia fuera.
      const pts = [];
      for (let a = -0.25; a <= 1.25; a += 0.05) pts.push([0.5 - 0.17 * Math.sin(a * Math.PI) * 1.1, 0.5 - 0.32 * Math.cos(a * Math.PI)]);
      led(base, luz, W, H, pts, 0.055, ...DRL);
      projector(base, luz, W, H, 0.52, 0.5, 0.22, 0.5);
      projector(base, luz, W, H, 0.82, 0.48, 0.13, 0.35);
    },
  },
  robusto: {
    nombre: 'Robusto',
    tamano: [0.6, 0.3],
    draw(base, luz, W, H) {
      const shape = [[0.03, 0.12], [0.97, 0.08], [0.98, 0.9], [0.04, 0.92]];
      housing(base.getContext('2d'), W, H, shape, H * 0.08, HEAD);
      led(base, luz, W, H, [[0.9, 0.2], [0.11, 0.22], [0.11, 0.8], [0.9, 0.79]], 0.06, ...DRL);
      projector(base, luz, W, H, 0.38, 0.51, 0.2, 0.45);
      projector(base, luz, W, H, 0.68, 0.5, 0.2, 0.45);
    },
  },
};

// --- Pilotos ---------------------------------------------------------------

export const TAILLIGHTS = {
  huella: {
    nombre: 'Huella de gato',
    tamano: [0.3, 0.28],
    montaje: { dentro: 0.3, envolver: 0.2 },
    draw(base, luz, W, H) {
      const g = base.getContext('2d');
      // Carcasa redonda oscura y almohadillas rojas que se iluminan.
      g.fillStyle = '#1a0205';
      g.beginPath();
      g.roundRect(W * 0.03, H * 0.03, W * 0.94, H * 0.94, H * 0.3);
      g.fill();
      g.lineWidth = H * 0.05;
      g.strokeStyle = '#050102';
      g.stroke();
      const pads = [[0.5, 0.66, 0.24, 0.2, 0], [0.2, 0.38, 0.09, 0.12, -0.3], [0.4, 0.22, 0.09, 0.12, -0.1], [0.6, 0.22, 0.09, 0.12, 0.1], [0.8, 0.38, 0.09, 0.12, 0.3]];
      const l = luz.getContext('2d');
      for (const [u, v, rx, ry, rot] of pads) {
        g.fillStyle = '#8a0a14';
        bean(g, u * W, v * H, rx * W, ry * H * 1.1, rot);
        g.fill();
        l.save();
        l.shadowColor = '#ff2433';
        l.shadowBlur = H * 0.08;
        l.fillStyle = '#ff2433';
        bean(l, u * W, v * H, rx * W * 0.92, ry * H, rot);
        l.fill();
        l.restore();
      }
    },
  },
  barra: {
    nombre: 'Barra fina',
    tamano: [0.58, 0.16],
    barraLuz: true,
    draw(base, luz, W, H) {
      const shape = [[0, 0.36], [0.6, 0.3], [1, 0.16], [1, 0.74], [0.62, 0.66], [0, 0.62]];
      housing(base.getContext('2d'), W, H, shape, H * 0.1, TAIL);
      led(base, luz, W, H, [[0.02, 0.44], [0.6, 0.39], [0.95, 0.27], [0.95, 0.62], [0.62, 0.57], [0.02, 0.54]], 0.06, ...RED);
      for (const u of [0.7, 0.78, 0.86]) led(base, luz, W, H, [[u, 0.36], [u, 0.58]], 0.035, ...RED, 0.5);
    },
  },
  bumeran: {
    nombre: 'Bumerán',
    tamano: [0.56, 0.26],
    draw(base, luz, W, H) {
      const shape = [[0.0, 0.34], [0.72, 0.18], [1, 0.14], [1, 0.9], [0.82, 0.9], [0.7, 0.52], [0.0, 0.56]];
      housing(base.getContext('2d'), W, H, shape, H * 0.1, TAIL);
      led(base, luz, W, H, [[0.04, 0.45], [0.7, 0.32], [0.88, 0.3], [0.92, 0.82]], 0.07, ...RED);
      led(base, luz, W, H, [[0.3, 0.5], [0.66, 0.43], [0.8, 0.42], [0.83, 0.7]], 0.035, ...RED, 0.5);
    },
  },
  vertical: {
    nombre: 'Vertical',
    tamano: [0.42, 0.42],
    draw(base, luz, W, H) {
      const shape = [[0.48, 0.04], [1, 0.04], [1, 0.96], [0.56, 0.96], [0.5, 0.5]];
      housing(base.getContext('2d'), W, H, shape, H * 0.08, TAIL);
      led(base, luz, W, H, [[0.62, 0.1], [0.56, 0.5], [0.64, 0.9]], 0.05, ...RED);
      for (const v of [0.26, 0.42, 0.58, 0.74]) led(base, luz, W, H, [[0.68, v], [0.92, v]], 0.045, ...RED, 0.6);
    },
  },
};
