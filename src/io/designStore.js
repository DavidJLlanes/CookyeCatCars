// Guardado del diseño.
//
// El diseño completo (base, color, deformación, proporciones, llantas y
// piezas) se convierte en un objeto JSON. Ahora se autoguarda en el navegador;
// en el paso 4 este mismo formato servirá para exportar, importar y compartir.

const KEY = 'cookyecatcars:diseño';
export const FORMAT_VERSION = 1;

export function serialize(app) {
  const d = app.design;
  return {
    version: FORMAT_VERSION,
    base: d.base,
    color: d.color,
    simetria: d.simetria,
    radio: d.radio,
    proporciones: { largo: d.largo, ancho: d.ancho, alto: d.alto },
    llantas: d.llantas,
    colorLlantas: d.colorLlantas,
    deformacion: app.car.deformer.handles.map((h) => h.offset.toArray()),
    piezas: app.parts.toJSON(),
  };
}

export function deserialize(app, data) {
  if (!data || data.version !== FORMAT_VERSION) return false;
  const d = app.design;
  Object.assign(d, {
    base: data.base, color: data.color, simetria: data.simetria, radio: data.radio,
    ...data.proporciones, llantas: data.llantas, colorLlantas: data.colorLlantas ?? d.colorLlantas,
  });
  app.loadBase(d.base, { keepParts: false });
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
