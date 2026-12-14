// Detección del tipo de dispositivo, para adaptar interfaz y rendimiento.

const mq = (q) => typeof window !== 'undefined' && window.matchMedia?.(q).matches;

export const device = {
  /** Pantalla táctil como puntero principal (móvil o tableta). */
  touch: mq('(pointer: coarse)'),
  /** Pantalla estrecha: el panel pasa a ser una hoja inferior. */
  compact: mq('(max-width: 760px)'),
};
device.mobile = device.touch || device.compact;

if (typeof document !== 'undefined') {
  document.documentElement.classList.toggle('is-touch', device.touch);
  document.documentElement.classList.toggle('is-compact', device.compact);
}
