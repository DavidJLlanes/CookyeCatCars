// Pinturas con dibujo (camuflaje, carbono, degradado…). La carrocería no
// tiene coordenadas de textura, así que el dibujo se calcula en el shader a
// partir de la posición en el coche: sigue la deformación sin estirarse y
// pasa igual por la carrocería, la cabina y las piezas pintadas.
//
// Para un dibujo nuevo: una entrada en DIBUJOS con su trozo de GLSL. Tiene
//   p   (vec3)  posición en el coche (m)
//   q   (vec2)  la misma, aplanada según hacia dónde mira la cara
//   s   (float) escala elegida en el panel
//   base, c2 (vec3) color de la pintura y segundo color
// y deja el resultado en `col`. Ayudas: ruido(vec3) de 0 a 1.

export const DIBUJOS = {
  ninguno: { nombre: 'Sin dibujo', glsl: null },
  camuflaje: {
    nombre: 'Camuflaje',
    glsl: `float n = ruido(p * 1.4 * s) * 0.65 + ruido(p * 3.1 * s + 7.0) * 0.35;
      vec3 medio = mix(base, c2, 0.5);
      col = n > 0.62 ? c2 : n > 0.47 ? medio : base;`,
  },
  carbono: {
    nombre: 'Fibra de carbono',
    glsl: `vec2 g = q * 16.0 * s; vec2 f = fract(g);
      float dir = mod(floor(g.x) + floor(g.y), 2.0);
      float hilo = dir < 1.0 ? f.x : f.y;
      col = mix(vec3(0.03), vec3(0.16), sin(hilo * 3.1416)) + base * 0.06;`,
  },
  degradado: {
    nombre: 'Degradado',
    glsl: `float t = smoothstep(-1.6 / s, 1.6 / s, p.z);
      col = mix(c2, base, t);`,
  },
  cuadros: {
    nombre: 'Cuadros',
    glsl: `vec2 g = floor(q * 3.0 * s);
      col = mod(g.x + g.y, 2.0) < 1.0 ? base : c2;`,
  },
  puntos: {
    nombre: 'Lunares',
    glsl: `vec2 g = q * 3.5 * s; vec2 f = fract(g) - 0.5;
      f.x += mod(floor(g.y), 2.0) * 0.5 - 0.25;
      col = length(fract(f + 0.5) - 0.5) < 0.22 ? c2 : base;`,
  },
  rayas: {
    nombre: 'Rayas',
    glsl: `col = fract((q.x + q.y) * 2.2 * s) < 0.5 ? base : c2;`,
  },
  tigre: {
    nombre: 'Tigre',
    glsl: `float w = sin(p.z * 9.0 * s + ruido(p * 2.0 * s) * 5.0);
      col = w > 0.55 ? c2 : base;`,
  },
};

const CABECERA = /* glsl */ `
uniform vec3 uDibujoColor;
uniform float uDibujoEscala;
varying vec3 vDibujoP;
varying vec3 vDibujoN;
float hashD(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float ruido(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(hashD(i), hashD(i + vec3(1, 0, 0)), f.x), mix(hashD(i + vec3(0, 1, 0)), hashD(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(hashD(i + vec3(0, 0, 1)), hashD(i + vec3(1, 0, 1)), f.x), mix(hashD(i + vec3(0, 1, 1)), hashD(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
`;

/**
 * Pone (o quita) el dibujo en un material. `opciones`: { dibujo, color, escala }.
 * Cambiar de dibujo recompila el material; color y escala solo cambian uniformes.
 */
// Estado por material (fuera de userData: material.copy() lo duplicaría).
const estado = new WeakMap();

export function applyPattern(mat, { dibujo = 'ninguno', color = '#15171c', escala = 1 } = {}) {
  const def = DIBUJOS[dibujo];
  const key = def?.glsl ? dibujo : 'ninguno';
  if (!estado.has(mat)) estado.set(mat, { key: null, u: { uDibujoColor: { value: mat.color.clone() }, uDibujoEscala: { value: 1 } } });
  const st = estado.get(mat);
  const { u } = st;
  u.uDibujoColor.value.set(color);
  u.uDibujoEscala.value = escala;
  // copy() de otro material se trae su onBeforeCompile: se comprueba que sea el nuestro.
  if (st.key === key && mat.onBeforeCompile === st.fn) return;
  st.key = key;
  if (key === 'ninguno') {
    mat.onBeforeCompile = st.fn = () => {};
    mat.customProgramCacheKey = () => '';
  } else {
    mat.onBeforeCompile = st.fn = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDibujoP;\nvarying vec3 vDibujoN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDibujoP = position;\nvDibujoN = normal;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>\n${CABECERA}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 p = vDibujoP, nD = abs(vDibujoN);
  vec2 q = nD.x > nD.y && nD.x > nD.z ? p.zy : nD.y > nD.z ? p.xz : p.xy;
  float s = uDibujoEscala;
  vec3 base = diffuseColor.rgb, c2 = uDibujoColor, col = base;
  ${def.glsl}
  diffuseColor.rgb = col;
}`);
    };
    mat.customProgramCacheKey = () => `dibujo-${key}`;
  }
  mat.needsUpdate = true;
}
