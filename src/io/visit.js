// Cuenta la visita en la galería (una por sesión; sin datos personales).
// Va aparte de ui/Gallery.js para no descargar la galería al abrir la app.
// Si no hay servidor de galería, no pasa nada.

export function countVisit() {
  try {
    if (sessionStorage.getItem('cookyecatcars:visita')) return;
    sessionStorage.setItem('cookyecatcars:visita', '1');
  } catch { return; }
  fetch(new URL('api/visita', document.baseURI).href, { method: 'POST' }).catch(() => {});
}
