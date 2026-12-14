// Bases predefinidas de coche.
//
// Para añadir una base nueva: crea un archivo en esta carpeta con el mismo
// formato que berlina.js e impórtalo aquí. Nada más tiene que cambiar.
// Al cargarlas se les aplica el estilo elegido (../style.js, baseFor).
//
// Cada base se describe con perfiles a lo largo del coche. La coordenada t va
// de 0 (morro) a 1 (trasera). Cada perfil es una lista de pares [t, valor] en
// metros, interpolados con una curva suave (cúbica monótona).
//
// Ejes: X = ancho (el plano de simetría es x = 0), Y = alto, Z = largo
// (el morro está en z positivo).
//
// - semiAncho: mitad del ancho máximo de la carrocería (vista en planta).
// - bajos: altura de los bajos sobre el suelo.
// - cubierta: altura de la línea superior de la carrocería: capó, línea de
//   cintura y maletero.
// - habitaculo: altura del habitáculo (cristales y techo) por encima de la
//   cubierta. Es 0 donde no hay habitáculo (capó y maletero).
// - anchoTecho: ancho del techo respecto al de la base del habitáculo.
// - aletas: cuánto sobresalen las aletas sobre las ruedas (opcional).
// - puertas: 2 o 4 (por defecto 4), para las juntas laterales.
// - radioPlanta: radio de las esquinas de morro y zaga vistas desde arriba.
// - lona: [t0, t1] opcional, tramo de caja de carga cubierto (pickups).
// - frontal / trasera: opcionales, cambian faros, parrilla, toma de aire,
//   pilotos, barra de luz e inclinación del frontal. Los valores por defecto
//   y su significado están en FRONTAL y TRASERA (model/bodyGenerator.js).

import berlina from './berlina.js';
import deportivo from './deportivo.js';
import suv from './suv.js';
import compacto from './compacto.js';
import familiar from './familiar.js';
import coupe from './coupe.js';
import monovolumen from './monovolumen.js';
import pickup from './pickup.js';
import { stylize, STYLES, DEFAULT_STYLE } from '../style.js';

/** Bases tal como están definidas (proporciones normales). */
export const BASES = Object.fromEntries([compacto, berlina, familiar, coupe, deportivo, monovolumen, suv, pickup].map((b) => [b.id, b]));

const cache = new Map();
/** Base con un estilo aplicado (ver ../style.js). Se calcula una vez. */
export function baseFor(id, estilo = DEFAULT_STYLE) {
  const key = `${id}|${estilo}`;
  if (!cache.has(key)) cache.set(key, stylize(BASES[id], STYLES[estilo] ?? STYLES[DEFAULT_STYLE]));
  return cache.get(key);
}
