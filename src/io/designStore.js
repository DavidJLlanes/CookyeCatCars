// Guardado del diseño.
//
// El diseño completo (ajustes de apariencia, deformación y piezas) se convierte en un objeto JSON. Ahora se autoguarda en el navegador;
// en el paso 4 este mismo formato servirá para exportar, importar y compartir.

import { MESH_VERSION } from '../model/bodyGenerator.js';
import { DEFAULT_ENVIRONMENT } from '../core/environments.js';

const KEY = 'cookyecatcars:diseño';
export const FORMAT_VERSION = 1;

// Ajustes de la interfaz que no forman parte del diseño.
const UI_ONLY = ['verPuntos', 'verMalla', 'verRejilla'];

export function serialize(app) {
  const ajustes = { ...app.design };
  for (const k of UI_ONLY) delete ajustes[k];
  return {
    version: FORMAT_VERSION,
    ajustes, // base, colores, pintura, proporciones, llantas, entorno…
    deformacion: app.car.deformer.handles.map((h) => h.offset.toArray()),
    malla: MESH_VERSION, // la escultura va por índice de vértice de esta malla
    escultura: packSculpt(app.car.deformer.sculpt),
    piezas: app.parts.toJSON(),
    vinilos: app.decals.toJSON(),
  };
}

export function deserialize(app, data, bases) {
  if (!data || data.version !== FORMAT_VERSION) return false;
  // Formato inicial del paso 2 (campos sueltos), todavía admitido.
  const legacy = data.ajustes ? {} : {
    base: data.base, color: data.color, simetria: data.simetria, radio: data.radio,
    ...data.proporciones, llantas: data.llantas, colorLlantas: data.colorLlantas,
  };
  const ajustes = Object.fromEntries(Object.entries({ ...legacy, ...data.ajustes }).filter(([, v]) => v !== undefined));
  if (!bases[ajustes.base]) return false;
  // Diseños anteriores al estudio nuevo: el entorno por defecto era el claro.
  if (!data.malla && ajustes.entorno === 'estudioClaro') ajustes.entorno = DEFAULT_ENVIRONMENT;
  // Lo que el diseño no trae (opciones añadidas después) vuelve a su valor
  // por defecto; los ajustes de la interfaz se conservan.
  const keepUI = Object.fromEntries(UI_ONLY.map((k) => [k, app.design[k]]));
  Object.assign(app.design, app.defaults ?? {}, keepUI, ajustes);
  app.loadBase(app.design.base, { keepParts: false });
  const handles = app.car.deformer.handles;
  (data.deformacion ?? []).forEach((o, i) => handles[i]?.offset.fromArray(o));
  // Si la malla de las bases ha cambiado, la escultura guardada ya no encaja.
  unpackSculpt((data.malla ?? 1) === MESH_VERSION ? data.escultura : null, app.car.deformer.sculpt);
  app.parts.fromJSON(data.piezas);
  app.decals.fromJSON(data.vinilos);
  app.updateCar();
  return true;
}

/**
 * Escultura en formato compacto: solo los vértices movidos, en milímetros.
 * [índice, x, y, z, índice, x, y, z, …]
 */
function packSculpt(arr) {
  const out = [];
  for (let i = 0; i < arr.length; i += 3) {
    const x = Math.round(arr[i] * 1000), y = Math.round(arr[i + 1] * 1000), z = Math.round(arr[i + 2] * 1000);
    if (x || y || z) out.push(i / 3, x, y, z);
  }
  return out.length ? out : undefined;
}

function unpackSculpt(list, arr) {
  arr.fill(0);
  if (!Array.isArray(list)) return;
  for (let k = 0; k + 3 < list.length + 1; k += 4) {
    const o = list[k] * 3;
    if (o + 2 >= arr.length) continue;
    arr[o] = list[k + 1] / 1000; arr[o + 1] = list[k + 2] / 1000; arr[o + 2] = list[k + 3] / 1000;
  }
}

export function saveLocal(app) {
  try {
    localStorage.setItem(KEY, JSON.stringify(serialize(app)));
  } catch { /* almacenamiento lleno o desactivado */ }
}

export function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Autoguardado con un pequeño retardo tras cada cambio. */
export function enableAutosave(app) {
  let timer = null;
  app.events.on('design:changed', () => {
    clearTimeout(timer);
    timer = setTimeout(() => saveLocal(app), 400);
  });
}
