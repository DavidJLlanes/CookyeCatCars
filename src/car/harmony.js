// Colores que combinan: a partir del color de la carrocería propone techo,
// plásticos, llantas, vinilos y dibujo. Cada vez que se pulsa usa el
// siguiente esquema de ESQUEMAS.
//
// Para un esquema nuevo: una entrada en ESQUEMAS que, con el tono, la
// saturación y la luz de la carrocería (h 0-360, s y l 0-1), devuelve los
// colores con hsl(h, s, l).

const hex = (n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0');

export function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.min(1, Math.max(0, s));
  l = Math.min(1, Math.max(0, l));
  const k = (n) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return `#${hex(f(0) * 255)}${hex(f(8) * 255)}${hex(f(4) * 255)}`;
}

export function toHsl(color) {
  const n = parseInt(color.replace('#', ''), 16);
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export const ESQUEMAS = [
  {
    nombre: 'Contraste (complementario)',
    colores: ({ h, s, l }) => ({ techoBicolor: false, colorDetalles: hsl(h, 0.1, 0.16), colorLlantas: hsl(h + 180, 0.15, 0.85), colorVinilo: hsl(h + 180, Math.max(0.6, s), 0.55), colorDibujo: hsl(h + 180, 0.7, 0.5), colorTecho: hsl(h, s, l) }),
  },
  {
    nombre: 'Tonos vecinos (análogo)',
    colores: ({ h, s, l }) => ({ techoBicolor: true, colorTecho: hsl(h + 30, s, Math.min(0.75, l + 0.12)), colorDetalles: hsl(h - 20, 0.25, 0.2), colorLlantas: hsl(h + 30, 0.3, 0.7), colorVinilo: hsl(h - 30, s, Math.max(0.3, l - 0.15)), colorDibujo: hsl(h + 40, s, Math.max(0.25, l - 0.2)) }),
  },
  {
    nombre: 'Tres colores (tríada)',
    colores: ({ h, s, l }) => ({ techoBicolor: true, colorTecho: hsl(h + 120, s * 0.8, Math.min(0.8, l + 0.1)), colorDetalles: hsl(h, 0.12, 0.15), colorLlantas: hsl(h + 240, 0.6, 0.6), colorVinilo: hsl(h + 240, Math.max(0.6, s), 0.55), colorDibujo: hsl(h + 120, 0.6, 0.45) }),
  },
  {
    nombre: 'Un solo tono (monocromo)',
    colores: ({ h, s, l }) => ({ techoBicolor: true, colorTecho: hsl(h, s * 0.8, Math.max(0.12, l - 0.25)), colorDetalles: hsl(h, s * 0.5, 0.14), colorLlantas: hsl(h, s * 0.4, Math.min(0.9, l + 0.3)), colorVinilo: hsl(h, s, Math.min(0.92, l + 0.3)), colorDibujo: hsl(h, s, Math.max(0.12, l - 0.3)) }),
  },
  {
    nombre: 'Clásico (blanco y negro)',
    colores: ({ h, s, l }) => ({ techoBicolor: true, colorTecho: l > 0.6 ? '#15171c' : '#f4f4f0', colorDetalles: '#15171c', colorLlantas: '#d9dce1', colorVinilo: l > 0.6 ? '#15171c' : '#f4f4f0', colorDibujo: hsl(h, s * 0.3, l > 0.6 ? 0.15 : 0.9) }),
  },
];

/** Colores del esquema n para esta carrocería: { nombre, ...ajustes }. */
export function harmonize(color, n = 0) {
  const e = ESQUEMAS[((n % ESQUEMAS.length) + ESQUEMAS.length) % ESQUEMAS.length];
  return { nombre: e.nombre, ...e.colores(toHsl(color)) };
}
