import { DIBUJOS } from './patterns.js';
import { BASES } from '../bases/index.js';
import { SLOTS, GROUPS, conflictsWith } from '../parts/index.js';
import { LLANTAS, NEUMATICOS } from './wheels.js';
import { ACABADOS, LUNAS } from './materials.js';
import { PALETTE } from './paints.js';

// Diseño al azar sobre la base elegida. randomDesign(base) da los ajustes
// (colores, ruedas…);
// randomParts(coche) elige piezas que encajen en esa base sin chocar.
// Las probabilidades están aquí arriba para afinarlas sin tocar nada más.

const PROB = {
  pieza: 0.35, // cada ranura normal
  fantasia: 0.12, // ranuras del grupo Fantasía
  techoBicolor: 0.2,
  llantasDeSerie: 0.3,
  dibujo: 0.15, // pintura con dibujo (car/patterns.js)
};

const pick = (list) => list[Math.floor(Math.random() * list.length)];
const colors = () => Object.values(PALETTE).filter(Boolean);

/** Ajustes al azar para la base indicada (la base no cambia). */
export function randomDesign(base) {
  const b = BASES[base];
  const color = pick(colors());
  const serie = Math.random() < PROB.llantasDeSerie;
  return {
    base,
    color,
    acabado: pick(Object.keys(ACABADOS)),
    techoBicolor: Math.random() < PROB.techoBicolor,
    colorTecho: pick(colors().filter((c) => c !== color)),
    colorVinilo: pick(['#f4f4f0', '#111317', '#ffd21a', '#d21f26', pick(colors())]),
    colorLlantas: pick(['#e9ebef', '#e9ebef', '#2b2e35', '#c9a227', '#b8bcc2']),
    lunas: pick(Object.keys(LUNAS)),
    llantas: serie ? (b.llantas ?? 'disco') : pick(Object.keys(LLANTAS)),
    neumaticos: serie ? (b.neumaticos ?? 'calle') : pick(Object.keys(NEUMATICOS)),
    suspension: Math.round((Math.random() * 0.16 - 0.04) * 100) / 100,
    numero: 1 + Math.floor(Math.random() * 99),
    dibujo: Math.random() < PROB.dibujo ? pick(Object.keys(DIBUJOS).filter((k) => k !== 'ninguno')) : 'ninguno',
    colorDibujo: pick(colors().filter((c) => c !== color)),
  };
}

/** Piezas al azar para el coche ya construido (respeta disponible y zonas). */
export function randomParts(car) {
  const piezas = {};
  const puestas = { ...car.stockParts };
  const fantasia = new Set(GROUPS['Fantasía']);
  const slots = Object.keys(SLOTS).sort(() => Math.random() - 0.5);
  for (const slot of slots) {
    const def = SLOTS[slot];
    if (def.disponible && !def.disponible(car)) continue;
    if (Math.random() > (fantasia.has(slot) ? PROB.fantasia : PROB.pieza)) continue;
    const v = pick(Object.keys(def.variantes));
    if (conflictsWith(puestas, slot, v).length) continue;
    piezas[slot] = v;
    puestas[slot] = v;
  }
  return piezas;
}

const NOMBRES = ['Bólido', 'Gato', 'Rayo', 'Trueno', 'Cometa', 'Tigre', 'Bicho', 'Garra', 'Zarpa', 'Turbo', 'Bigotes', 'Ronroneo'];
const APELLIDOS = ['Veloz', 'Loco', 'Dorado', 'Salvaje', 'Nocturno', 'Feliz', 'Callejero', 'Supremo', 'Atómico', 'Mimoso'];
export const randomName = () => `${pick(NOMBRES)} ${pick(APELLIDOS)}`;
