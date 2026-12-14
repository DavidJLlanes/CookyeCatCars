import { SLOTS, conflictsWith } from '../parts/index.js';
import { stickerAt } from './stickers.js';

// Plantillas de estilo: con un toque visten el coche elegido (sin cambiar
// la base ni la forma). Cada una da ajustes del diseño, piezas y pegatinas
// en sitios con nombre ('puerta', 'capo', 'techo'; ver stickers.js →
// stickerAt). Las piezas que la base no admite se saltan solas.
//
// Para una plantilla nueva: una entrada más; el panel la muestra sola.

export const PLANTILLAS = {
  policia: {
    nombre: 'Policía',
    ajustes: { color: '#f4f4f0', acabado: 'brillo', colorVinilo: '#1d5fd8', colorDetalles: '#15171c', lunas: 'oscuro', llantas: 'disco', colorLlantas: '#2b2e35' },
    piezas: { luces: 'sirena', vinilos: 'lateral', paragolpesDelantero: 'empujador', antena: 'larga' },
    pegatinas: [{ lugar: 'puerta', tipo: 'texto', texto: 'POLICÍA', color: '#1d5fd8', tam: 1.1, espejo: true }],
  },
  rally: {
    nombre: 'Rally',
    ajustes: { color: '#1d5fd8', acabado: 'brillo', colorVinilo: '#f4f4f0', suspension: 0.06, llantas: 'radios', colorLlantas: '#f4f4f0', neumaticos: 'tacos' },
    piezas: { luces: 'rally', vinilos: 'dobles', paragolpesDelantero: 'rally', faldillas: 'faldillas', aleron: 'labio', techo: 'baca' },
    pegatinas: [
      { lugar: 'puerta', tipo: 'numero', texto: '7', color: '#d21f26', tam: 0.45, espejo: true },
      { lugar: 'capo', tipo: 'cuadros', tam: 0.35, espejo: false },
    ],
  },
  taxi: {
    nombre: 'Taxi',
    ajustes: { color: '#f2b705', acabado: 'brillo', colorVinilo: '#15171c', lunas: 'oscuro', llantas: 'tapacubos', colorLlantas: '#b8bcc2' },
    piezas: { luces: 'taxi', vinilos: 'lateral' },
    pegatinas: [{ lugar: 'puerta', tipo: 'texto', texto: 'TAXI', color: '#15171c', tam: 0.75, espejo: true }],
  },
  bomberos: {
    nombre: 'Bomberos',
    ajustes: { color: '#d21f26', acabado: 'brillo', colorVinilo: '#ffd21a', colorDetalles: '#2b2e35', llantas: 'acero', colorLlantas: '#e9ebef', suspension: 0.04 },
    piezas: { techo: 'escaleraBomberos', luces: 'auxiliares', vinilos: 'lateral', paragolpesDelantero: 'defensa', ganchos: 'rojos' },
    pegatinas: [{ lugar: 'puerta', tipo: 'texto', texto: 'BOMBEROS', color: '#f4f4f0', tam: 1.3, espejo: true }],
  },
  gato: {
    nombre: 'Gato callejero',
    ajustes: { color: '#e2560f', acabado: 'satinado', colorVinilo: '#f4f4f0', techoBicolor: true, colorTecho: '#15171c', llantas: 'gato', colorLlantas: '#15171c' },
    piezas: { adornoTecho: 'orejas', adornoFrontal: 'bigotes', adornoTrasero: 'cola', vinilos: 'huellas' },
    pegatinas: [
      { lugar: 'puerta', tipo: 'gato', color: '#15171c', tam: 0.45, espejo: true },
      { lugar: 'capo', tipo: 'huella', color: '#15171c', tam: 0.3, espejo: false },
    ],
  },
};

/** Piezas de la plantilla que encajan en el coche, sin chocar entre sí. */
export function templateParts(car, piezas) {
  const out = {};
  const puestas = { ...car.stockParts };
  for (const [slot, v] of Object.entries(piezas)) {
    const def = SLOTS[slot];
    if (!def?.variantes[v] || (def.disponible && !def.disponible(car))) continue;
    for (const other of conflictsWith(puestas, slot, v)) {
      if (car.stockParts[other]) out[other] = null;
      delete puestas[other];
    }
    out[slot] = v;
    puestas[slot] = v;
  }
  return out;
}

/** Pegatinas de la plantilla con su sitio ya calculado en este coche. */
export function templateStickers(car, list = []) {
  return list
    .map(({ lugar, ...s }) => {
      const at = stickerAt(car, lugar);
      return at ? { giro: 0, ...s, ...at } : null;
    })
    .filter(Boolean);
}
