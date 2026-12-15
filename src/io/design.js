import { BASES } from '../bases/index.js';

// Guardado del diseño: ajustes (base, colores, ruedas, piezas…) y forma
// (desplazamiento de cada vértice respecto a la base, en milímetros).
// El mismo formato sirve para autoguardado, Mis diseños, archivo y enlace.

const KEY = 'cookyecatcars:modular';
export const FORMAT = { version: 2, tipo: 'modular' };

// Ajustes de la interfaz que no forman parte del diseño.
export const UI_ONLY = ['verPuntos', 'verRejilla', 'simetria', 'plataforma', 'girar', 'lucesColor'];

export function serialize(app) {
  const ajustes = structuredClone(app.design);
  for (const k of UI_ONLY) delete ajustes[k];
  return { ...FORMAT, ajustes, forma: app.car.getShape() };
}

export function deserialize(app, data) {
  data = cleanDesign(data, app.defaults);
  if (!data) return false;
  const keepUI = Object.fromEntries(UI_ONLY.map((k) => [k, app.design[k]]));
  // Lo que el diseño no trae (opciones añadidas después) vuelve a su valor por defecto.
  app.design = { ...structuredClone(app.defaults), ...data.ajustes, ...keepUI };
  app.loadBase(app.design.base, { forma: data.forma });
  return true;
}

// ---- Limpieza de diseños que vienen de fuera ----
// Enlaces, archivos, copias y la galería pueden traer cualquier cosa: aquí se
// queda solo lo que tiene la forma esperada (tipos, tamaños, colores, sin
// claves peligrosas). Lo que no encaja se descarta y vuelve al valor por defecto.
// Para una opción nueva del diseño no hace falta tocar nada si su valor por
// defecto (DEFAULT_DESIGN en App.js) ya dice su tipo.

const MAX = { texto: 200, claves: 80, pegatinas: 40, imagen: 400 * 1024, forma: 20000 };
const PROHIBIDAS = new Set(['__proto__', 'constructor', 'prototype']);
const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const esColor = (v) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v);
const clave = (k) => !PROHIBIDAS.has(k) && /^[A-Za-z0-9_|:-]{1,40}$/.test(k);
const IMAGEN = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

/** Valor simple limpio (texto corto, número finito o sí/no), o undefined. */
function simple(v) {
  if (typeof v === 'string') return v.slice(0, MAX.texto);
  if (typeof v === 'number') return Number.isFinite(v) ? Math.max(-1e6, Math.min(1e6, v)) : undefined;
  if (typeof v === 'boolean') return v;
  return undefined;
}

/** Objeto plano { clave: valor } con valores limpiados por `valor`. */
function mapa(v, valor) {
  if (!esObjeto(v)) return undefined;
  const out = {};
  for (const [k, x] of Object.entries(v).slice(0, MAX.claves)) {
    if (!clave(k)) continue;
    const y = valor(x);
    if (y !== undefined) out[k] = y;
  }
  return out;
}

function pegatina(p) {
  if (!esObjeto(p)) return undefined;
  const out = {};
  for (const [k, v] of Object.entries(p)) {
    if (!clave(k)) continue;
    if (k === 'img') {
      if (typeof v === 'string' && v.length <= MAX.imagen && IMAGEN.test(v)) out.img = v;
    } else if (Array.isArray(v)) {
      // Posición y dirección en el coche: listas cortas de números.
      if (v.length <= 16 && v.every((n) => typeof n === 'number' && Number.isFinite(n))) out[k] = v;
    } else {
      const y = simple(v);
      if (y !== undefined) out[k] = y;
    }
  }
  return out;
}

/**
 * Diseño limpio ({ tipo, version, ajustes, forma }) o null si no es un
 * diseño. `defaults` dice el tipo de cada ajuste conocido.
 */
export function cleanDesign(data, defaults) {
  if (!esObjeto(data) || data.tipo !== FORMAT.tipo || !esObjeto(data.ajustes) || !BASES[data.ajustes.base]) return null;
  const ajustes = {};
  for (const [k, v] of Object.entries(data.ajustes)) {
    if (!clave(k) || UI_ONLY.includes(k)) continue;
    const def = defaults[k];
    let y;
    if (k === 'piezas') y = mapa(v, (x) => (x === null ? null : typeof x === 'string' ? x.slice(0, 40) : undefined));
    else if (k === 'colorPiezas') y = mapa(v, (x) => (esColor(x) ? x : undefined));
    else if (k === 'posPiezas') y = mapa(v, (x) => mapa(x, (n) => (typeof n === 'number' ? simple(n) : undefined)));
    else if (k === 'pegatinas') {
      // Cada pegatina necesita su punto (p) y su dirección (n) en el coche.
      const enSitio = (x) => x && [x.p, x.n].every((q) => Array.isArray(q) && q.length === 3);
      y = Array.isArray(v) ? v.slice(0, MAX.pegatinas).map(pegatina).filter(enSitio) : undefined;
    }
    else if (k === 'origen') y = v === null ? null : mapa(v, (x) => (typeof x === 'string' ? x.slice(0, 60) : undefined));
    else if (k.startsWith('color')) y = esColor(v) ? v : undefined;
    else {
      y = simple(v);
      // Si la opción es conocida, tiene que ser del mismo tipo que su valor por defecto.
      if (k in defaults && def !== null && typeof y !== typeof def) y = undefined;
    }
    if (y !== undefined) ajustes[k] = y;
  }
  // Forma: desvíos en milímetros por bloque, listas de enteros.
  const forma = {};
  let total = 0;
  for (const [k, v] of Object.entries(esObjeto(data.forma) ? data.forma : {}).slice(0, MAX.claves)) {
    if (!clave(k) || !Array.isArray(v) || (total += v.length) > MAX.forma) continue;
    if (v.every((n) => Number.isInteger(n) && Math.abs(n) <= 100000)) forma[k] = v;
  }
  return { ...FORMAT, ajustes, forma };
}

export function saveLocal(app) {
  try {
    localStorage.setItem(KEY, JSON.stringify(serialize(app)));
  } catch { /* almacenamiento lleno o desactivado */ }
}

export function loadLocal() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/** Autoguardado con un pequeño retardo tras cada cambio. */
export function enableAutosave(app) {
  let timer = null;
  app.events.on('design:changed', () => {
    clearTimeout(timer);
    timer = setTimeout(() => saveLocal(app), 400);
  });
}
