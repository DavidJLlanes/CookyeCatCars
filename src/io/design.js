import { BASES } from '../bases/index.js';

// Guardado del diseño: ajustes (base, colores, ruedas, piezas…) y forma
// (desplazamiento de cada vértice respecto a la base, en milímetros).
// El mismo formato sirve para autoguardado, Mis diseños, archivo y enlace.

const KEY = 'cookyecatcars:modular';
export const FORMAT = { version: 2, tipo: 'modular' };

// Ajustes de la interfaz que no forman parte del diseño.
export const UI_ONLY = ['verPuntos', 'verRejilla', 'simetria', 'plataforma', 'girar', 'lucesColor'];

export function serialize(app) {
  const ajustes = structuredClone(app.design);
  for (const k of UI_ONLY) delete ajustes[k];
  return { ...FORMAT, ajustes, forma: app.car.getShape() };
}

export function deserialize(app, data) {
  if (!data || data.tipo !== FORMAT.tipo || !BASES[data.ajustes?.base]) return false;
  const keepUI = Object.fromEntries(UI_ONLY.map((k) => [k, app.design[k]]));
  // Lo que el diseño no trae (opciones añadidas después) vuelve a su valor por defecto.
  app.design = { ...structuredClone(app.defaults), ...data.ajustes, ...keepUI };
  app.loadBase(app.design.base, { forma: data.forma });
  return true;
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
