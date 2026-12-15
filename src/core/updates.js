import { toast } from '../ui/Toast.js';

// Aviso de versión nueva: al desplegar, la app abierta (o instalada) sigue
// con la versión vieja hasta que se recarga. Cada cierto tiempo y al volver
// a la app se mira version.json (lo escribe la compilación, vite.config.js);
// si es otra, sale un aviso para actualizar.

const VERSION = typeof __APP_VERSION__ === 'string' ? __APP_VERSION__ : 'dev';
const CADA_MS = 30 * 60 * 1000;

export function startUpdateCheck() {
  if (import.meta.env.DEV) return;
  let avisado = false;
  const mirar = async () => {
    if (avisado || document.hidden) return;
    try {
      const r = await fetch(new URL('version.json', document.baseURI).href, { cache: 'no-store' });
      const { version } = await r.json();
      if (version && version !== VERSION) {
        avisado = true;
        showBanner();
      }
    } catch { /* sin conexión */ }
  };
  setInterval(mirar, CADA_MS);
  document.addEventListener('visibilitychange', mirar);
  setTimeout(mirar, 15000);
}

function showBanner() {
  const b = document.createElement('div');
  b.className = 'update-banner';
  b.innerHTML = '✨ Hay una versión nueva de CookyeCat Cars <button type="button">Actualizar</button><button type="button" class="x" aria-label="Más tarde">✕</button>';
  b.querySelector('button').onclick = () => location.reload();
  b.querySelector('.x').onclick = () => b.remove();
  document.body.appendChild(b);
  toast('Hay una versión nueva: tu diseño está guardado', 3000);
}
