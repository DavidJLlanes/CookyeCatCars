import { paragolpesDelantero, luces } from './frontal.js';
import { paragolpesTrasero, escape, portaRueda } from './trasera.js';
import { aleron, capo, techo, laterales, retrovisores, snorkel } from './carroceria.js';
import { antena, faldillas, caja, accesorioTrasero } from './extras.js';
import { vinilos } from './vinilos.js';
import { adornoTecho, adornoFrontal, adornoTrasero, alas, bujes, neones } from './fantasia.js';
import { parrilla, faros, aletines, tomasLaterales, deflectores, parasol, ganchos } from './detalles.js';

// Catálogo de piezas, ordenado por ranuras. Cada ranura admite una sola
// pieza: al elegir otra, sustituye a la anterior (y a la de serie).
//
// Formato de una ranura:
//   {
//     nombre, orden,                       cómo y dónde sale en el panel
//     reemplaza: ['idBloque'],             bloques de serie que se ocultan
//                                          cuando hay una pieza puesta
//     disponible: (coche) → bool,          opcional: solo en algunas bases
//     variantes: {
//       id: { nombre, construir(forma, materiales, coche) → Object3D },
//     },
//   }
// `forma` son las medidas vivas del coche (ver util.js → shape): las piezas
// se construyen sobre los vértices actuales, así que siguen la deformación.
//
// Para añadir una pieza: una variante más en su ranura. Para una ranura
// nueva: créala en el archivo que toque y añádela aquí.

import { EXTRA } from './variantes/index.js';

export const SLOTS = Object.fromEntries(
  Object.entries({ paragolpesDelantero, paragolpesTrasero, escape, aleron, techo, capo, laterales, luces, snorkel, portaRueda, retrovisores, vinilos, antena, faldillas, caja, accesorioTrasero,
    parrilla, faros, aletines, tomasLaterales, deflectores, parasol, ganchos,
    adornoTecho, adornoFrontal, adornoTrasero, alas, bujes, neones })
    .sort((a, b) => a[1].orden - b[1].orden),
);

/** Piezas que todas las bases llevan de serie (cada base puede añadir o cambiar). */
export const STOCK_PARTS = { retrovisores: 'normales' };

/** Grupos del panel (cada ranura sale en el suyo; las que falten, en «Otros»). */
export const GROUPS = {
  Frontal: ['paragolpesDelantero', 'parrilla', 'faros', 'capo', 'luces', 'ganchos'],
  Trasera: ['paragolpesTrasero', 'escape', 'aleron', 'portaRueda', 'accesorioTrasero', 'caja'],
  Techo: ['techo', 'antena', 'parasol', 'deflectores'],
  Laterales: ['laterales', 'aletines', 'tomasLaterales', 'faldillas', 'snorkel', 'retrovisores', 'vinilos', 'neones'],
  Fantasía: ['adornoTecho', 'adornoFrontal', 'adornoTrasero', 'alas', 'bujes'],
};

/**
 * Zonas del coche que solo admiten una pieza a la vez. Si al poner una pieza
 * ya hay otra en su misma zona (en otra ranura), la anterior se quita.
 * Formato: zona → { ranura: '*' (todas sus variantes) | [variantes] }.
 * Para una pieza nueva que choque con otras: añádela a la zona que ocupe.
 */
export const ZONAS = {
  techo: { techo: '*', adornoTecho: '*', luces: ['sirena', 'taxi', 'barraTecho', 'rotativo'] },
  colaAlta: { aleron: ['gt', 'biplano', 'cisne', 'ala'], adornoTrasero: ['ventilador', 'bandera'] },
  porton: { portaRueda: '*', adornoTrasero: ['cohete'], accesorioTrasero: ['portabicis', 'planchas', 'cofre'] },
  frenteBajo: { paragolpesDelantero: ['empujador', 'defensa'], adornoFrontal: ['quitanieves', 'dientes', 'colmillos'] },
};

// Variantes extra (parts/variantes/): se añaden a su ranura y, si lo dicen,
// a sus zonas de choque.
for (const area of EXTRA) {
  for (const [slot, variantes] of Object.entries(area)) {
    if (!SLOTS[slot]) throw new Error(`Variantes para una ranura que no existe: ${slot}`);
    for (const [id, def] of Object.entries(variantes)) {
      if (SLOTS[slot].variantes[id]) throw new Error(`Variante repetida: ${slot}/${id}`);
      SLOTS[slot].variantes[id] = def;
      for (const z of def.zonas ?? []) {
        ZONAS[z] ??= {};
        if (ZONAS[z][slot] !== '*') (ZONAS[z][slot] ??= []).push(id);
      }
    }
  }
}

/** Zonas que ocupa una variante de una ranura. */
export function zonesOf(slot, variant) {
  return Object.entries(ZONAS)
    .filter(([, z]) => z[slot] === '*' || z[slot]?.includes(variant))
    .map(([k]) => k);
}

/** Ranuras de `parts` ({ ranura: variante }) que chocan con poner `variant` en `slot`. */
export function conflictsWith(parts, slot, variant) {
  const mine = zonesOf(slot, variant);
  if (!mine.length) return [];
  return Object.entries(parts)
    .filter(([s, v]) => s !== slot && v && zonesOf(s, v).some((z) => mine.includes(z)))
    .map(([s]) => s);
}
