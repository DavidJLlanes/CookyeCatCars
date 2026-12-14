// Carga bajo demanda: el código de una parte (galería, conducir, exportar…)
// se descarga la primera vez que se usa, no al abrir la app. La primera
// llamada lo importa; las siguientes devuelven lo mismo.

/** Devuelve una función que hace load() una sola vez y recuerda su promesa. */
export function lazy(load) {
  let p = null;
  return () => (p ??= load().catch((e) => { p = null; throw e; }));
}
