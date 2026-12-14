// Guardado del diseño.
//
// El diseño completo (ajustes de apariencia, deformación y piezas) se convierte en un objeto JSON. Ahora se autoguarda en el navegador;
// en el paso 4 este mismo formato servirá para exportar, importar y compartir.

const KEY = 'cookyecatcars:diseño';
export const FORMAT_VERSION = 1;

// Ajustes de la interfaz que no forman parte del diseño.
const UI_ONLY = ['verPuntos', 'verMalla'];

export function serialize(app) {
  const ajustes = { ...app.design };
  for (const k of UI_ONLY) delete ajustes[k];
  return {
    version: FORMAT_VERSION,
    ajustes, // base, colores, pintura, proporciones, llantas, entorno…
    deformacion: app.car.deformer.handles.map((h) => h.offset.toArray()),
    piezas: app.parts.toJSON(),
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
  Object.assign(app.design, ajustes);
  app.loadBase(app.design.base, { keepParts: false });
  const handles = app.car.deformer.handles;
  (data.deformacion ?? []).forEach((o, i) => handles[i]?.offset.fromArray(o));
  app.parts.fromJSON(data.piezas);
  app.updateCar();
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
