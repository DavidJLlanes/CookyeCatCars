import * as THREE from 'three';

// Catálogo de vinilos.
//
// Para añadir uno: una entrada nueva aquí y, si necesita un dibujo nuevo, una
// función en textures.js. Formato:
//
//   {
//     id, nombre,
//     dibujo: 'franjas',            función de textures.js (DRAW)
//     proyeccion: 'punto' | 'franjaTop' | 'franjaLado',
//        punto       pegatina en un punto de la carrocería, mirando hacia fuera
//        franjaTop   franja de morro a zaga por encima (capó, techo, maletero)
//        franjaLado  franja a lo largo del costado, a la altura elegida
//     tamano: [ancho, alto] en metros (en franjaTop solo cuenta el ancho,
//             en franjaLado solo el alto)
//     color, color2, texto: valores iniciales
//     simetrico: si se repite en espejo en el otro lado
//     anclaje: (frame) => { origen, direccion }   (solo «punto» y «franjaLado»)
//   }

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const lado = (t, alto = 0.5) => (f) => ({
  origen: V(5, f.bajos(t) + (f.cubierta(t) - f.bajos(t)) * alto, f.zAt(t)),
  direccion: V(-1, 0, 0),
});

export const DECALS = [
  { id: 'franjas', nombre: 'Franjas racing', dibujo: 'franjas', proyeccion: 'franjaTop', tamano: [0.55, 1], color: '#f2f2f2', color2: '#111111' },
  { id: 'franjaLateral', nombre: 'Franja lateral', dibujo: 'franjaLateral', proyeccion: 'franjaLado', tamano: [1, 0.12], color: '#111111', color2: '#f2b705', simetrico: true, anclaje: lado(0.5, 0.72) },
  { id: 'dorsal', nombre: 'Dorsal con número', dibujo: 'dorsal', proyeccion: 'punto', tamano: [0.5, 0.5], color: '#111111', color2: '#ffffff', texto: '7', simetrico: true, anclaje: lado(0.5, 0.5) },
  { id: 'texto', nombre: 'Texto', dibujo: 'texto', proyeccion: 'punto', tamano: [1.1, 0.2], color: '#ffffff', color2: '#111111', texto: 'CookyeCat', simetrico: true, anclaje: lado(0.62, 0.3) },
  { id: 'llamas', nombre: 'Llamas', dibujo: 'llamas', proyeccion: 'punto', tamano: [1.3, 0.35], color: '#ff6a00', color2: '#ffd400', simetrico: true, anclaje: lado(0.3, 0.55) },
  { id: 'cuadros', nombre: 'Bandera a cuadros', dibujo: 'cuadros', proyeccion: 'punto', tamano: [0.9, 0.45], color: '#111111', color2: '#ffffff', simetrico: true, anclaje: lado(0.82, 0.55) },
  { id: 'rayo', nombre: 'Rayo', dibujo: 'rayo', proyeccion: 'punto', tamano: [0.9, 0.45], color: '#f2b705', color2: '#111111', simetrico: true, anclaje: lado(0.35, 0.5) },
  { id: 'estrella', nombre: 'Estrella', dibujo: 'estrella', proyeccion: 'punto', tamano: [0.5, 0.5], color: '#ffffff', color2: '#1d5fd8', anclaje: (f) => ({ origen: V(0, 5, f.zAt(0.14)), direccion: V(0, -1, 0) }) },
  { id: 'logoGato', nombre: 'Logo CookyeCat', dibujo: 'logoGato', proyeccion: 'punto', tamano: [0.8, 0.4], color: '#111111', color2: '#ffffff', anclaje: (f) => ({ origen: V(0, 5, f.zAt(0.14)), direccion: V(0, -1, 0) }) },
  { id: 'imagen', nombre: 'Imagen propia', dibujo: 'imagen', proyeccion: 'punto', tamano: [0.6, 0.6], color: '#ffffff', color2: '#000000', simetrico: true, anclaje: lado(0.5, 0.5) },
];

export const DECAL_BY_ID = Object.fromEntries(DECALS.map((d) => [d.id, d]));
