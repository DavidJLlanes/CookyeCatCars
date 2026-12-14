import * as THREE from 'three';
import { frontalOf, traseraOf } from '../bodyGenerator.js';
import { glassPatches } from './glass.js';

// Detalles de la carrocería: faros, pilotos, parrilla, toma de aire y
// difusor. Son parches que se pegan a la carrocería (ver BodyDetails.js) y la
// siguen cuando se deforma.
//
// Para añadir un detalle: añade una función a DETAILS que, a partir de la
// base y su marco (carFrame), devuelva una lista de parches:
//   { dibujo, centro, direccion, arriba, tamano: [ancho, alto], espejo, luz }
// - dibujo: nombre de una función de DRAW (./textures.js).
// - centro: punto delante de la carrocería donde está el proyector.
// - direccion: hacia dónde se proyecta (hacia la carrocería).
// - espejo: true si el dibujo se refleja (parche del lado izquierdo).
// - luz: brillo de lo que se ilumina (emissiveIntensity).
// - material: 'cristal' para lunas (toma el tintado elegido en el panel).
// - pintar(canvas, W, H): opcional, dibuja la forma en lugar de DRAW.

const V = (x, y, z) => new THREE.Vector3(x, y, z);

/** Medidas del frontal (t = 0) o de la zaga (t = 1). */
function face(base, frame, t) {
  const bot = frame.bajos(t);
  const deck = frame.cubierta(t);
  // El frontal es algo más estrecho que la carrocería (esquinas redondeadas).
  const w = frame.semiAncho(t < 0.5 ? 0.03 : 0.97) * 0.86;
  return { bot, deck, h: deck - bot, w, z: frame.zAt(t) };
}

export const DETAILS = {
  lunas: glassPatches,

  faros(base, frame) {
    const f = frontalOf(base);
    const F = face(base, frame, 0.01);
    const yc = F.bot + F.h * (f.faro[0] + f.faro[1]) / 2;
    const out = [];
    for (const s of [1, -1]) {
      out.push({
        dibujo: 'faro',
        centro: V(s * (F.w * 0.6 + 0.3), yc, F.z + 0.6), // desde fuera: envuelve la esquina
        direccion: V(-s * 0.5, -0.06, -1),
        arriba: V(0, 1, 0),
        tamano: [F.w * 0.78, F.h * (f.faro[1] - f.faro[0]) * 1.5],
        espejo: s < 0,
        luz: 2.4,
      });
    }
    return out;
  },

  parrilla(base, frame) {
    const f = frontalOf(base);
    const F = face(base, frame, 0.01);
    return [{
      dibujo: 'parrilla',
      centro: V(0, F.bot + F.h * (f.parrilla[0] + f.parrilla[1]) / 2, F.z + 0.6),
      direccion: V(0, -0.08, -1),
      arriba: V(0, 1, 0),
      tamano: [2 * F.w * f.parrillaAncho, F.h * (f.parrilla[1] - f.parrilla[0])],
    }];
  },

  toma(base, frame) {
    const f = frontalOf(base);
    const F = face(base, frame, 0.01);
    return [{
      dibujo: 'toma',
      centro: V(0, F.bot + F.h * (f.toma[0] + f.toma[1]) / 2, F.z + 0.6),
      direccion: V(0, -0.12, -1),
      arriba: V(0, 1, 0),
      tamano: [2 * F.w * f.tomaAncho, F.h * (f.toma[1] - f.toma[0]) * 1.2],
    }];
  },

  pilotos(base, frame) {
    const r = traseraOf(base);
    const R = face(base, frame, 0.99);
    const yc = R.bot + R.h * (r.piloto[0] + r.piloto[1]) / 2;
    const out = [];
    const ancho = R.w * (1 - r.pilotoDesde) * 2.1;
    for (const s of [1, -1]) {
      out.push({
        dibujo: 'piloto',
        centro: V(s * (R.w - ancho * 0.36 + 0.3), yc, R.z - 0.6),
        direccion: V(-s * 0.5, -0.04, 1),
        arriba: V(0, 1, 0),
        tamano: [ancho, R.h * (r.piloto[1] - r.piloto[0]) * 1.4],
        espejo: s > 0, // visto desde atrás, el lado derecho queda a la izquierda
        luz: 1.6,
      });
    }
    if (r.barraLuz) {
      out.push({
        dibujo: 'barraLuz',
        centro: V(0, yc, R.z - 0.6),
        direccion: V(0, -0.04, 1),
        arriba: V(0, 1, 0),
        tamano: [2 * R.w * r.pilotoDesde * 1.02, R.h * 0.06],
        luz: 1.6,
      });
    }
    return out;
  },

  difusor(base, frame) {
    const r = traseraOf(base);
    const R = face(base, frame, 0.99);
    return [{
      dibujo: 'difusor',
      centro: V(0, R.bot + R.h * r.difusor * 0.5, R.z - 0.6),
      direccion: V(0, 0.1, 1),
      arriba: V(0, 1, 0),
      tamano: [2 * R.w * 0.8, R.h * r.difusor * 1.2],
      luz: 1.2,
    }];
  },
};
