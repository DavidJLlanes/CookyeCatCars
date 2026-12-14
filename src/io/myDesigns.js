import { library } from './library.js';
import { serialize } from './design.js';
import { download } from './files.js';

// Mis diseños (guardados en el navegador) y su copia de seguridad: todos en
// un solo archivo, para guardarlos aparte o pasarlos a otro dispositivo.

export const misDisenos = library('cookyecatcars:garaje');

const FORMATO = 'cookyecatcars-copia';

/** Descarga un archivo con todos los diseños guardados y el que está abierto. */
export function exportBackup(app) {
  const disenos = misDisenos.entries();
  const fecha = new Date().toISOString().slice(0, 10);
  const copia = { formato: FORMATO, version: 1, fecha: Date.now(), disenos, actual: serialize(app) };
  download(JSON.stringify(copia), `cookyecat-copia-${fecha}.json`, 'application/json');
  return Object.keys(disenos).length;
}

/**
 * Lee una copia (texto JSON) y añade sus diseños a Mis diseños sin borrar
 * nada. Devuelve cuántos se añadieron, o -1 si no es una copia.
 */
export function importBackup(text) {
  const copia = JSON.parse(text);
  if (copia?.formato !== FORMATO || typeof copia.disenos !== 'object') return -1;
  const entradas = { ...copia.disenos };
  if (copia.actual?.ajustes) entradas[`${copia.actual.ajustes.nombre || 'Sin nombre'} (copia)`] = { fecha: copia.fecha, data: copia.actual };
  return misDisenos.merge(entradas);
}
