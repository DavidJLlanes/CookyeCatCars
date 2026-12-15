// Evita el zoom de la página entera en el móvil (pellizco y doble toque).
// El zoom del coche (OrbitControls, con eventos «pointer») sigue funcionando:
// aquí solo se cancela lo que haría el navegador con la página.
//
// - viewport con maximum-scale=1 y user-scalable=no (Android, iPad).
// - iOS Safari ignora eso: se cancelan sus gestos (gesturestart…) y los
//   toques de dos o más dedos.
// - touch-action: manipulation (main.css) quita el zoom por doble toque sin
//   retrasar los toques de los botones.
// - Campos de texto a 16px como mínimo: así iOS no amplía al escribir.

export function blockPageZoom(doc = document) {
  const no = (e) => e.preventDefault();
  for (const ev of ['gesturestart', 'gesturechange', 'gestureend']) doc.addEventListener(ev, no, { passive: false });
  doc.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}
