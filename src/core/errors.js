// Avisos de fallos: si la app falla en el dispositivo de alguien, se envía
// el mensaje (sin datos personales) al servidor de la galería, y sale en
// Moderar → Fallos de la app. Sin servidor no pasa nada.

const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const MAXIMO = 5; // por sesión

/** Navegador y sistema, en corto (sin la cadena completa del navegador). */
function navegador() {
  const ua = navigator.userAgent;
  const nav = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Otro';
  const so = /Android/.test(ua) ? 'Android' : /iPhone|iPad|iPod/.test(ua) ? 'iOS' : /Windows/.test(ua) ? 'Windows' : /Mac OS/.test(ua) ? 'macOS' : /Linux/.test(ua) ? 'Linux' : 'Otro';
  return `${nav} · ${so}`;
}

export function startErrorReports() {
  if (import.meta.env.DEV) return;
  const enviados = new Set();
  const enviar = (mensaje, donde = '') => {
    const k = `${mensaje}|${donde}`;
    if (!mensaje || enviados.has(k) || enviados.size >= MAXIMO) return;
    enviados.add(k);
    fetch(new URL('api/error', document.baseURI).href, {
      method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mensaje: String(mensaje).slice(0, 300), donde: String(donde).slice(0, 200), version: VERSION, navegador: navegador() }),
    }).catch(() => {});
  };
  // Solo el nombre del archivo y la línea (sin la dirección completa).
  const sitio = (archivo, linea, col) => (archivo ? `${String(archivo).split('/').pop().split('?')[0]}:${linea ?? 0}:${col ?? 0}` : '');
  window.addEventListener('error', (e) => {
    if (!e.message) return; // fallo al cargar una imagen o un script externo
    enviar(e.message, sitio(e.filename, e.lineno, e.colno));
  });
  window.addEventListener('unhandledrejection', (e) => {
    const r = e.reason;
    const linea = String(r?.stack ?? '').split('\n').find((l) => /\.js/.test(l)) ?? '';
    const m = linea.match(/([^/\s(]+\.js)[^:]*:(\d+):(\d+)/);
    enviar(r?.message ?? String(r), m ? `${m[1]}:${m[2]}:${m[3]}` : '');
  });
}
