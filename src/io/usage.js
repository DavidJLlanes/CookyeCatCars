import { DEFAULT_ESCENARIO } from '../scenes/index.js';

// Estadísticas de uso (anónimas): al salir de la app se envía una vez por
// sesión qué base, piezas, escenario y dibujo tenía el coche. Sirve para
// saber qué ampliar. Sale en Moderar → Lo más usado.

export function startUsageStats(app) {
  if (import.meta.env.DEV) return;
  let enviado = false;
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden || enviado) return;
    enviado = true;
    const d = app.design;
    const piezas = Object.entries(d.piezas ?? {}).filter(([, v]) => v).map(([slot, v]) => `${slot}:${v}`);
    const datos = { base: d.base, piezas, escenario: d.escenario ?? DEFAULT_ESCENARIO, dibujo: d.dibujo ?? 'ninguno' };
    const url = new URL('api/uso', document.baseURI).href;
    const blob = new Blob([JSON.stringify(datos)], { type: 'application/json' });
    if (!navigator.sendBeacon?.(url, blob)) fetch(url, { method: 'POST', body: blob, keepalive: true }).catch(() => {});
  });
}
