// Mis diseños: diseños guardados con nombre en el navegador.

const KEY = 'cookyecatcars:biblioteca';

function readAll() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? {};
  } catch {
    return {};
  }
}

function writeAll(all) {
  localStorage.setItem(KEY, JSON.stringify(all));
}

export function listDesigns() {
  return Object.entries(readAll())
    .sort((a, b) => b[1].fecha - a[1].fecha)
    .map(([nombre]) => nombre);
}

export function saveDesign(nombre, data) {
  const all = readAll();
  all[nombre] = { fecha: Date.now(), data };
  writeAll(all);
}

export function getDesign(nombre) {
  return readAll()[nombre]?.data ?? null;
}

export function deleteDesign(nombre) {
  const all = readAll();
  delete all[nombre];
  writeAll(all);
}
