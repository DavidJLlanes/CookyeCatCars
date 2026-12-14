// Utilidades de curvas compartidas por el generador de carrocerías.

// ---------------------------------------------------------------------------
// Curvas
// ---------------------------------------------------------------------------

/**
 * Interpolación cúbica monótona (Fritsch–Carlson) de una curva [[t, v], ...].
 * Pasa por todos los puntos, no hace "rebotes" entre ellos y mantiene la
 * pendiente continua, así que la superficie sale lisa.
 */
export function sampleCurve(curve, t) {
  const n = curve.length;
  if (t <= curve[0][0]) return curve[0][1];
  if (t >= curve[n - 1][0]) return curve[n - 1][1];
  let i = 1;
  while (t > curve[i][0]) i++;
  const slope = (a) => (curve[a + 1][1] - curve[a][1]) / (curve[a + 1][0] - curve[a][0]);
  const tangent = (k) => {
    if (k === 0) return slope(0);
    if (k === n - 1) return slope(n - 2);
    const s0 = slope(k - 1), s1 = slope(k);
    if (s0 * s1 <= 0) return 0;
    return (2 * s0 * s1) / (s0 + s1);
  };
  const [t0, v0] = curve[i - 1];
  const [t1, v1] = curve[i];
  const h = t1 - t0;
  const u = (t - t0) / h;
  const m0 = tangent(i - 1) * h;
  const m1 = tangent(i) * h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * v0 + (u3 - 2 * u2 + u) * m0 + (-2 * u3 + 3 * u2) * v1 + (u3 - u2) * m1;
}

export const smoothstep = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// Catmull-Rom uniforme entre p1 y p2.
export function catmull(p0, p1, p2, p3, u, out) {
  const u2 = u * u, u3 = u2 * u;
  for (let c = 0; c < 2; c++) {
    out[c] = 0.5 * (2 * p1[c] + (-p0[c] + p2[c]) * u + (2 * p0[c] - 5 * p1[c] + 4 * p2[c] - p3[c]) * u2
      + (-p0[c] + 3 * p1[c] - 3 * p2[c] + p3[c]) * u3);
  }
  return out;
}
