import { device } from './device.js';

// Calidad de imagen. «auto» mide lo fluido que va al empezar y baja la
// calidad si el dispositivo no llega (nunca la sube). Se guarda en este
// navegador, no en el diseño.
//
// Para otro nivel: una entrada en CALIDADES.
//   resolucion: tope del pixelRatio · sombras: tamaño del mapa (0 = sin sombras)
//   reflejo: suelo espejo del estudio

export const CALIDADES = {
  auto: { nombre: 'Automática' },
  alta: { nombre: 'Alta', resolucion: 2, sombras: 2048, reflejo: true },
  media: { nombre: 'Media', resolucion: 1.25, sombras: 1024, reflejo: false },
  baja: { nombre: 'Baja (móviles lentos)', resolucion: 0.85, sombras: 0, reflejo: false },
};

const CLAVE = 'cookyecatcars:calidad';
const MEDIR_MS = 4000;

export function savedQuality() {
  try { return CALIDADES[localStorage.getItem(CLAVE)] ? localStorage.getItem(CLAVE) : 'auto'; } catch { return 'auto'; }
}

export function saveQuality(q) {
  try { localStorage.setItem(CLAVE, q); } catch { /* sin almacenamiento */ }
}

/** Nivel de partida de «auto»: alta en ordenador, media en móvil. */
const inicial = () => (device.mobile ? 'media' : 'alta');

/**
 * Aplica la calidad guardada y, si es «auto», mide los fotogramas de los
 * primeros segundos y baja un nivel si va a tirones. onChange(nivel) avisa.
 */
export function startQuality(viewport, onChange = () => {}) {
  const q = savedQuality();
  viewport.setQuality(q === 'auto' ? inicial() : q);
  if (q !== 'auto') return;
  let frames = 0;
  const t0 = performance.now();
  const contar = () => {
    frames++;
    const t = performance.now() - t0;
    if (t < MEDIR_MS) return requestAnimationFrame(contar);
    const fps = (frames * 1000) / t;
    const actual = viewport.quality;
    const nuevo = fps < 22 ? 'baja' : fps < 40 && actual === 'alta' ? 'media' : actual;
    if (nuevo !== actual && savedQuality() === 'auto') {
      viewport.setQuality(nuevo);
      onChange(nuevo, fps);
    }
  };
  requestAnimationFrame(contar);
}
