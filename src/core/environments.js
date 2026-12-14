// Entornos de iluminación del visor.
//
// Para añadir uno: una entrada más. `luz` es la luz direccional (sol) y
// `entorno` la intensidad de los reflejos del estudio.

export const ENVIRONMENTS = {
  estudioClaro: {
    nombre: 'Estudio claro',
    fondo: '#e9ecf0',
    entorno: 1.0,
    exposicion: 1.0,
    luz: { color: '#ffffff', intensidad: 1.5, posicion: [4, 8, 3] },
    sombra: 0.25,
    rejilla: ['#b8bec7', '#d3d8de'],
  },
  estudioOscuro: {
    nombre: 'Estudio oscuro',
    fondo: '#16181c',
    entorno: 0.7,
    exposicion: 1.1,
    luz: { color: '#ffffff', intensidad: 2.6, posicion: [3, 9, 2] },
    sombra: 0.5,
    rejilla: ['#2c3036', '#22252a'],
  },
  atardecer: {
    nombre: 'Atardecer',
    fondo: '#f1c9a5',
    entorno: 0.8,
    exposicion: 1.05,
    luz: { color: '#ffb070', intensidad: 3.0, posicion: [-6, 4.5, 4] },
    sombra: 0.35,
    rejilla: ['#d9a988', '#e7bc9b'],
  },
  nublado: {
    nombre: 'Nublado',
    fondo: '#c9ced4',
    entorno: 1.25,
    exposicion: 0.95,
    luz: { color: '#e8eef5', intensidad: 0.9, posicion: [2, 10, 2] },
    sombra: 0.15,
    rejilla: ['#a9b0b8', '#bcc2c9'],
  },
};
