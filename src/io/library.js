// Mis diseños: diseños guardados con nombre en el navegador.
// library(clave) crea una biblioteca guardada con esa clave.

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
    /** Todo junto, { nombre: { fecha, data } } (para las copias de seguridad). */
    entries: () => readAll(),
    /** Añade varios a la vez sin pisar los que ya hay (mismo nombre → «nombre (2)»). */
    merge: (entradas) => {
      const all = readAll();
      let n = 0;
      for (const [nombre, e] of Object.entries(entradas ?? {})) {
        if (!e?.data) continue;
        if (all[nombre] && JSON.stringify(all[nombre].data) === JSON.stringify(e.data)) continue;
        let k = nombre, i = 2;
        while (all[k]) k = `${nombre} (${i++})`;
        all[k] = { fecha: e.fecha ?? Date.now(), data: e.data };
        n++;
      }
      writeAll(all);
      return n;
    },
  };
}
