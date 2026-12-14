import { BASES } from '../bases/index.js';
import { GROUPS } from '../parts/index.js';

// «Estadísticas» de juguete para la tarjeta de coleccionista. Salen de la
// base, las piezas, la pintura y las pegatinas; no miden nada real.
// Cada estadística va de 0 a 100. Para afinarlas, cambia los puntos aquí.

const BASE_STATS = {
  compacto: { velocidad: 45, todoterreno: 25, estilo: 40 },
  berlina: { velocidad: 55, todoterreno: 20, estilo: 45 },
  familiar: { velocidad: 45, todoterreno: 25, estilo: 35 },
  coupe: { velocidad: 70, todoterreno: 15, estilo: 60 },
  deportivo: { velocidad: 85, todoterreno: 10, estilo: 70 },
  monovolumen: { velocidad: 35, todoterreno: 25, estilo: 30 },
  suv: { velocidad: 50, todoterreno: 60, estilo: 45 },
  pickup: { velocidad: 45, todoterreno: 65, estilo: 45 },
  todoterreno: { velocidad: 40, todoterreno: 85, estilo: 50 },
  furgoneta: { velocidad: 35, todoterreno: 30, estilo: 30 },
  kart: { velocidad: 75, todoterreno: 15, estilo: 55 },
  autobus: { velocidad: 25, todoterreno: 20, estilo: 40 },
  camion: { velocidad: 30, todoterreno: 40, estilo: 35 },
  descapotable: { velocidad: 70, todoterreno: 10, estilo: 75 },
};

// Puntos extra por pieza puesta: 'ranura' o 'ranura:variante'.
const PART_BONUS = {
  aleron: { velocidad: 8, estilo: 5 },
  escape: { velocidad: 5 },
  capo: { velocidad: 6, estilo: 4 },
  'paragolpesDelantero:deportivo': { velocidad: 5 },
  'paragolpesDelantero:defensa': { todoterreno: 10 },
  'paragolpesDelantero:empujador': { todoterreno: 8 },
  'paragolpesDelantero:cabrestante': { todoterreno: 12 },
  snorkel: { todoterreno: 15 },
  techo: { todoterreno: 6 },
  laterales: { todoterreno: 5, estilo: 3 },
  vinilos: { estilo: 10 },
  neones: { estilo: 12 },
  bujes: { estilo: 8 },
  alas: { velocidad: 10, estilo: 10 },
  'adornoTrasero:cohete': { velocidad: 20 },
};

// Gatitud: lo más importante.
const GATO = {
  'adornoTecho:orejas': 30, 'adornoFrontal:bigotes': 25, 'adornoTrasero:cola': 25,
  'vinilos:huellas': 15, 'llantas:gato': 10,
};

export function cardStats(design) {
  const s = { ...(BASE_STATS[design.base] ?? { velocidad: 50, todoterreno: 30, estilo: 40 }), gatitud: 5 };
  const add = (bonus) => { for (const [k, v] of Object.entries(bonus ?? {})) s[k] += v; };
  for (const [slot, v] of Object.entries(design.piezas ?? {})) {
    if (!v) continue;
    add(PART_BONUS[slot]);
    add(PART_BONUS[`${slot}:${v}`]);
    s.gatitud += GATO[`${slot}:${v}`] ?? 0;
    if (GROUPS['Fantasía']?.includes(slot)) s.estilo += 4;
  }
  s.gatitud += GATO[`llantas:${design.llantas}`] ?? 0;
  s.velocidad -= Math.max(0, design.suspension ?? 0) * 60;
  s.todoterreno += (design.suspension ?? 0) * 120 + (design.neumaticos === 'tacos' ? 15 : 0);
  if (design.neumaticos === 'perfilBajo') s.velocidad += 6;
  for (const p of design.pegatinas ?? []) {
    s.estilo += 3;
    if (p.tipo === 'gato' || p.tipo === 'huella') s.gatitud += 10;
  }
  if (/gat|cat|mi(a|au)|zarpa|bigote/i.test(design.nombre ?? '')) s.gatitud += 15;
  s.estilo += Object.keys(design.colorPiezas ?? {}).length * 3 + (design.techoBicolor ? 5 : 0) + (design.acabado === 'metalizado' ? 4 : 0);
  for (const k of Object.keys(s)) s[k] = Math.round(Math.max(1, Math.min(99, s[k])));
  return s;
}

/** Rareza por la suma: común, rara, épica o legendaria (con sus colores). */
export function rarity(stats) {
  const t = Object.values(stats).reduce((a, b) => a + b, 0);
  if (t >= 280) return { nombre: 'Legendaria', colores: ['#ffcf3f', '#ff7a00'] };
  if (t >= 220) return { nombre: 'Épica', colores: ['#c77dff', '#5a189a'] };
  if (t >= 170) return { nombre: 'Rara', colores: ['#4cc9f0', '#1d5fd8'] };
  return { nombre: 'Común', colores: ['#b8bcc2', '#5b6069'] };
}

export const baseName = (id) => BASES[id]?.nombre ?? id;
