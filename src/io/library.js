// Mis diseños: diseños guardados con nombre en el navegador.
// library(clave) crea una biblioteca propia (el editor modular usa otra).

export function library(KEY) {
  const readAll = () => {
    try {
      return JSON.parse(localStorage.getItem(KEY)) ?? {};
    } catch {
      return {};
    }
  };
  const writeAll = (all) => localStorage.setItem(KEY, JSON.stringify(all));
  return {
    list: () => Object.entries(readAll()).sort((a, b) => b[1].fecha - a[1].fecha).map(([nombre]) => nombre),
    save: (nombre, data) => { const all = readAll(); all[nombre] = { fecha: Date.now(), data }; writeAll(all); },
    get: (nombre) => readAll()[nombre]?.data ?? null,
    remove: (nombre) => { const all = readAll(); delete all[nombre]; writeAll(all); },
  };
}

const clasico = library('cookyecatcars:biblioteca');
export const listDesigns = clasico.list;
export const saveDesign = clasico.save;
export const getDesign = clasico.get;
export const deleteDesign = clasico.remove;
