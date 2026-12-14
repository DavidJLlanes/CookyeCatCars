import * as THREE from 'three';

// Interpolación suave (coseno) entre los puntos de una curva [[t, v], ...].
export function sampleCurve(curve, t) {
  if (t <= curve[0][0]) return curve[0][1];
  for (let i = 1; i < curve.length; i++) {
    const [t1, v1] = curve[i];
    if (t <= t1) {
      const [t0, v0] = curve[i - 1];
      const u = (t - t0) / (t1 - t0);
      return v0 + (v1 - v0) * (1 - Math.cos(Math.PI * u)) / 2;
    }
  }
  return curve[curve.length - 1][1];
}

const smoothstep = (a, b, x) => {
  const u = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

// Superelipse: da una sección de "caja redondeada".
const se = (v, p) => Math.sign(v) * Math.pow(Math.abs(v), p);

/**
 * Genera la malla de la carrocería a partir de una base.
 * La malla es simétrica respecto al plano x = 0: el vértice j de cada anillo
 * tiene su gemelo en el índice (segments/2 - j) del mismo anillo.
 */
export function buildCarBody(base, { rings = 96, segments = 64 } = {}) {
  const L = base.largo;
  const positions = [];
  const wheelZ = base.ruedas.ejes.map((t) => L / 2 - t * L);
  const archR = base.ruedas.radio * 1.12;
  const archY = base.ruedas.radio;

  for (let i = 0; i < rings; i++) {
    const t = i / (rings - 1);
    const z = L / 2 - t * L;
    // Cerramos los extremos encogiendo un poco los primeros y últimos anillos.
    const endShrink = Math.sin(Math.min(1, Math.min(t, 1 - t) / 0.04) * Math.PI * 0.5) ** 0.35;
    const w = sampleCurve(base.semiAncho, t) * (0.35 + 0.65 * endShrink);
    const bottom = sampleCurve(base.bajos, t);
    const top = sampleCurve(base.techo, t);
    const belt = sampleCurve(base.cintura, t);
    const mid = (top + bottom) / 2;
    const hh = ((top - bottom) / 2) * (0.6 + 0.4 * endShrink);

    for (let j = 0; j < segments; j++) {
      // Ángulo empezando a la derecha (x+), en sentido antihorario visto desde el morro.
      const a = (j / segments) * Math.PI * 2;
      let x = w * se(Math.cos(a), 0.45);
      let y = mid + hh * se(Math.sin(a), 0.45);

      // Habitáculo: por encima de la cintura, el ancho se reduce hacia el techo.
      if (top > belt + 0.05) {
        const k = smoothstep(belt, top, y);
        x *= 1 - (1 - base.estrechamientoTecho) * k;
      }

      // Pasos de rueda: los vértices laterales se apartan del arco de la rueda.
      for (const wz of wheelZ) {
        const dz = z - wz;
        // Solo afecta a los laterales y los bajos, no a la parte superior del capó.
        if (Math.abs(x) > w * 0.5 && Math.abs(dz) < archR) {
          const arcTop = Math.min(archY + Math.sqrt(archR * archR - dz * dz), top - 0.05);
          const k = smoothstep(w * 0.5, w * 0.85, Math.abs(x)) * (1 - smoothstep(0, 0.5, Math.sin(a)));
          if (y < arcTop) y += (arcTop - y) * k;
        }
      }

      positions.push(x, y, z);
    }
  }

  // Tapas de los extremos (un vértice central en cada uno).
  const frontCenter = positions.length / 3;
  {
    let cy = 0;
    for (let j = 0; j < segments; j++) cy += positions[j * 3 + 1];
    positions.push(0, cy / segments, L / 2);
  }
  const rearCenter = positions.length / 3;
  {
    let cy = 0;
    const o = (rings - 1) * segments;
    for (let j = 0; j < segments; j++) cy += positions[(o + j) * 3 + 1];
    positions.push(0, cy / segments, -L / 2);
  }

  const indices = [];
  for (let i = 0; i < rings - 1; i++) {
    for (let j = 0; j < segments; j++) {
      const a = i * segments + j;
      const b = i * segments + ((j + 1) % segments);
      const c = (i + 1) * segments + j;
      const d = (i + 1) * segments + ((j + 1) % segments);
      indices.push(a, c, b, b, c, d);
    }
  }
  for (let j = 0; j < segments; j++) {
    const jn = (j + 1) % segments;
    indices.push(frontCenter, j, jn);
    const o = (rings - 1) * segments;
    indices.push(rearCenter, o + jn, o + j);
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

/** Centros de las ruedas en reposo (un objeto por rueda). */
export function wheelLayout(base) {
  const L = base.largo;
  const { radio, ancho, ejes } = base.ruedas;
  const out = [];
  for (const t of ejes) {
    const z = L / 2 - t * L;
    const x = sampleCurve(base.semiAncho, t) - ancho / 2 + 0.02;
    out.push({ pos: new THREE.Vector3(x, radio, z), lado: 1 });
    out.push({ pos: new THREE.Vector3(-x, radio, z), lado: -1 });
  }
  return out;
}

/**
 * Puntos de control predefinidos: los de la línea central (sin pareja) y los
 * laterales, que van por parejas simétricas.
 */
export function controlPointLayout(base) {
  const L = base.largo;
  const at = (t) => L / 2 - t * L;
  const top = (t) => sampleCurve(base.techo, t);
  const bot = (t) => sampleCurve(base.bajos, t);
  const w = (t) => sampleCurve(base.semiAncho, t);
  const belt = (t) => sampleCurve(base.cintura, t);

  const central = [
    { nombre: 'Paragolpes delantero', p: [0, (top(0) + bot(0)) / 2, L / 2] },
    { nombre: 'Capó', p: [0, top(0.18), at(0.18)] },
    { nombre: 'Parabrisas', p: [0, (top(0.3) + top(0.44)) / 2, at(0.37)] },
    { nombre: 'Techo', p: [0, top(0.56), at(0.56)] },
    { nombre: 'Luneta / zaga', p: [0, top(0.8), at(0.8)] },
    { nombre: 'Paragolpes trasero', p: [0, (top(1) + bot(1)) / 2, -L / 2] },
  ];
  const lateral = [
    { nombre: 'Aleta delantera', p: [w(0.12), belt(0.12) - 0.08, at(0.12)] },
    { nombre: 'Puerta', p: [w(0.48), (belt(0.48) + bot(0.48)) / 2 + 0.05, at(0.48)] },
    { nombre: 'Aleta trasera', p: [w(0.86), belt(0.86) - 0.08, at(0.86)] },
    { nombre: 'Pilar / techo lateral', p: [w(0.55) * base.estrechamientoTecho, (belt(0.55) + top(0.55)) / 2 + 0.1, at(0.55)] },
    { nombre: 'Taloneras', p: [w(0.5), bot(0.5) + 0.06, at(0.5)] },
  ];
  return { central, lateral };
}
