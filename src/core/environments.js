// Entornos de iluminación del visor.
//
// Para añadir uno: una entrada más. Campos:
// - fondo: color principal (lo usa también el render final).
// - degradado: [centro, borde] del fondo de pantalla.
// - estudio: el estudio que se refleja en la pintura (ver studio.js):
//   paredes [arriba, abajo], cajas (color de las cajas de luz), fuerza
//   (brillo de las cajas) y acentos opcionales (dos colores para las tiras
//   laterales).
// - entorno: intensidad de los reflejos. exposicion: exposición de la cámara.
// - luz: el sol (color, intensidad, posición). sombra: opacidad de la sombra.
// - suelo: color del suelo y reflejo (0 = mate, 1 = espejo).
// - rejilla: colores de la rejilla de medida.

export const ENVIRONMENTS = {
  estudioOscuro: {
    nombre: 'Sala de exposición',
    fondo: '#121418',
    degradado: ['#30353e', '#060709'],
    estudio: { paredes: ['#0d0e11', '#040405'], cajas: '#ffffff', fuerza: 9 },
    entorno: 1.0,
    exposicion: 1.05,
    luz: { color: '#ffffff', intensidad: 1.8, posicion: [3, 9, 2] },
    sombra: 0.55,
    suelo: { color: '#0e1013', reflejo: 0.4 },
    rejilla: ['#2c3036', '#1b1e22'],
  },
  estudioClaro: {
    nombre: 'Estudio claro',
    fondo: '#e9ecf0',
    degradado: ['#ffffff', '#c3c9d2'],
    estudio: { paredes: ['#c9ced6', '#6c727c'], cajas: '#ffffff', fuerza: 6 },
    entorno: 1.0,
    exposicion: 1.0,
    luz: { color: '#ffffff', intensidad: 1.3, posicion: [4, 8, 3] },
    sombra: 0.28,
    suelo: { color: '#dfe3e8', reflejo: 0.18 },
    rejilla: ['#b8bec7', '#d3d8de'],
  },
  neon: {
    nombre: 'Neón',
    fondo: '#0d0714',
    degradado: ['#2a1640', '#040207'],
    estudio: { paredes: ['#0a0610', '#020103'], cajas: '#d8d0ff', fuerza: 5, acentos: ['#ff2fb3', '#25d9ff'] },
    entorno: 1.1,
    exposicion: 1.1,
    luz: { color: '#c9b8ff', intensidad: 1.0, posicion: [-3, 9, 2] },
    sombra: 0.6,
    suelo: { color: '#07050b', reflejo: 0.5 },
    rejilla: ['#3a2350', '#22152f'],
  },
  atardecer: {
    nombre: 'Atardecer',
    fondo: '#f1c9a5',
    degradado: ['#ffd9b0', '#8a5a5f'],
    estudio: { paredes: ['#ffcf9e', '#4a3038'], cajas: '#ffb46b', fuerza: 6 },
    entorno: 0.9,
    exposicion: 1.05,
    luz: { color: '#ffb070', intensidad: 3.0, posicion: [-6, 4.5, 4] },
    sombra: 0.4,
    suelo: { color: '#a77d6e', reflejo: 0.22 },
    rejilla: ['#d9a988', '#e7bc9b'],
  },
  nublado: {
    nombre: 'Nublado',
    fondo: '#c9ced4',
    degradado: ['#e3e7eb', '#9ea6af'],
    estudio: { paredes: ['#e9edf1', '#8d949c'], cajas: '#f4f8ff', fuerza: 2.5 },
    entorno: 1.2,
    exposicion: 0.95,
    luz: { color: '#e8eef5', intensidad: 0.8, posicion: [2, 10, 2] },
    sombra: 0.18,
    suelo: { color: '#b7bdc4', reflejo: 0.12 },
    rejilla: ['#a9b0b8', '#bcc2c9'],
  },
};

export const DEFAULT_ENVIRONMENT = 'estudioOscuro';
