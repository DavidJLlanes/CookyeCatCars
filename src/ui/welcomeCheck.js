// ¿Hay que enseñar el primer coche guiado (ui/Welcome.js)? Va aparte para
// no descargar la guía entera cuando no hace falta.

export const GUIA_CLAVE = 'cookyecatcars:guia';
const CLAVE = GUIA_CLAVE;

/** ¿Hay que enseñar la guía? (primera visita, sin diseño guardado ni enlace). */
export function shouldWelcome(hayDiseno) {
  try {
    if (localStorage.getItem(CLAVE) === '1') return false;
  } catch { return false; }
  return !hayDiseno && !/^#(d|g)=/.test(location.hash);
}

