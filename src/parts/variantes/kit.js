import * as THREE from 'three';
import { capPoint } from '../util.js';
import { LUCES } from '../../bases/generator.js';

// Ayudas comunes de las variantes extra (ver variantes/index.js).

export { box, cyl, tube, pair, segBox, capPoint, sidePoint, sideNormal, topSurface, topAt, mirrored } from '../util.js';
export { THREE };

const mats = new Map();
/** Material plano propio de un color (se reutiliza). */
export function color(hex, extra = {}) {
  const k = `${hex}|${JSON.stringify(extra)}`;
  if (!mats.has(k)) mats.set(k, new THREE.MeshStandardMaterial({ color: hex, roughness: 0.5, flatShading: true, side: THREE.DoubleSide, ...extra }));
  return mats.get(k);
}
/** Material que brilla (luces). */
export const luz = (hex, fuerza = 1) => color(hex, { emissive: hex, emissiveIntensity: fuerza });
/** Metal de un color (dorado, cobre…). */
export const metal = (hex) => color(hex, { metalness: 0.75, roughness: 0.3 });

/** Malla con posición, giro y escala. */
export function mesh(geo, mat, [x, y, z] = [0, 0, 0], rot, scale) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  return m;
}

export const group = (...hijos) => {
  const g = new THREE.Group();
  if (hijos.length) g.add(...hijos);
  return g;
};

/** Zona (u, v) de una luz de la base: faro, rejilla, piloto o matricula. */
export const zona = (car, k) => ({ ...LUCES[k], ...car.base.luces?.[k] });

/**
 * Rectángulo de una zona en una tapa ('delante' o 'detras'), del lado
 * derecho o, con flip, del izquierdo: centro, ancho, alto y P(u, v) de 0 a 1
 * dentro de la zona (sale `fuera` metros de la tapa).
 */
export function rect(car, k, extremo = 'delante', flip = false, fuera = 0.03) {
  const { u: [u0, u1], v: [v0, v1] } = zona(car, k);
  const U = (u) => (flip ? 1 - u : u);
  const sz = extremo === 'delante' ? 1 : -1;
  const P = (a, b) => {
    const p = capPoint(car, extremo, U(u0 + (u1 - u0) * a), v0 + (v1 - v0) * b);
    p[2] += fuera * sz;
    return p;
  };
  const w = Math.abs(P(1, 0)[0] - P(0, 0)[0]);
  const h = Math.abs(P(0, 1)[1] - P(0, 0)[1]);
  return { c: P(0.5, 0.5), w, h, P, sz };
}

/** Lo mismo en los dos lados (faros, pilotos). */
export function ambos(car, k, extremo, hacer, fuera) {
  const g = new THREE.Group();
  for (const flip of [false, true]) g.add(hacer(rect(car, k, extremo, flip, fuera), flip ? -1 : 1));
  return g;
}

/** Variante con nombre a partir de una función de construir. */
export const v = (nombre, construir, extra = {}) => ({ nombre, construir, ...extra });
