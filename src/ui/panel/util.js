/** { nombre visible: clave } a partir de un catálogo { clave: { nombre } }. */
export const options = (catalog) => Object.fromEntries(Object.entries(catalog).map(([k, v]) => [v.nombre, k]));
