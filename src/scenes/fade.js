import * as THREE from 'three';

// Que el escenario no tape el coche: lo que queda entre la cámara y el
// coche (paredes, edificios, árboles…) se vuelve casi transparente con una
// trama de puntos. Va en el shader, así funciona aunque el escenario esté
// unido en pocas mallas y no hay que ordenar transparencias.
//
// Se mira un cono que va de la cámara al coche: lo de dentro, más cerca de
// la cámara que el coche y más alto que el suelo, se aclara. Lo que esté
// muy cerca de la cámara se aclara siempre (llena media pantalla).
//   RADIO: medio ancho del cono a la altura del coche (m).
//   CERCA: distancia a la cámara por debajo de la cual todo se aclara (m).
//   MARGEN: lo que esté a menos de esto del centro del coche no se toca.
//   SUELO: por debajo de esta altura no se toca (calles, aceras, césped).

const RADIO = 5.5, CERCA = 4, MARGEN = 3, SUELO = 0.25;

/** Se actualizan cada fotograma (ver Viewport → updateFade). */
export const fadeUniforms = {
  uFadeCam: { value: new THREE.Vector3() },
  uFadeTarget: { value: new THREE.Vector3() },
  uFadeOn: { value: 1 },
};

const hechos = new WeakSet();

/** Añade el aclarado a un material (una vez; respeta otro onBeforeCompile). */
export function addFade(material) {
  if (hechos.has(material)) return;
  hechos.add(material);
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    prev?.call(material, shader, renderer);
    Object.assign(shader.uniforms, fadeUniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vFadePos;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvFadePos = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uFadeCam;
uniform vec3 uFadeTarget;
uniform float uFadeOn;
varying vec3 vFadePos;`)
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uFadeOn > 0.5 && vFadePos.y > ${SUELO.toFixed(2)}) {
  vec3 eje = uFadeTarget - uFadeCam;
  float largo = length(eje);
  vec3 dir = eje / max(largo, 1e-4);
  float t = dot(vFadePos - uFadeCam, dir);
  if (t > 0.0 && t < largo - ${MARGEN.toFixed(2)}) {
    float radio = ${RADIO.toFixed(2)} * t / largo + 1.0;
    float d = length(vFadePos - (uFadeCam + dir * t));
    float k = max(1.0 - smoothstep(radio * 0.6, radio, d), 1.0 - smoothstep(${CERCA.toFixed(2)} * 0.75, ${CERCA.toFixed(2)}, t));
    // Trama 2×2: con k = 1 se quitan 3 de cada 4 puntos.
    float trama = mod(floor(gl_FragCoord.x) + floor(gl_FragCoord.y) * 2.0, 4.0) / 4.0;
    if (k * 0.8 > trama + 0.05) discard;
  }
}`);
  };
  material.customProgramCacheKey = () => 'fade';
  material.needsUpdate = true;
}
