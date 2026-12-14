import * as THREE from 'three';
import { frontalOf, traseraOf } from '../bodyGenerator.js';
import { glassPatches } from './glass.js';
import { HEADLIGHTS, TAILLIGHTS } from './lamps.js';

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
  return { bot, deck, h: deck - bot, w, z: frame.zAt(t), zFront: frame.zAt(t < 0.5 ? 0 : 1) };
}

/** Tamaño del lienzo de un faro o piloto, con su misma proporción. */
const lienzo = (ancho, alto) => [1024, Math.max(192, Math.round((1024 * alto) / ancho))];

export const DETAILS = {
  lunas: glassPatches,

  faros(base, frame) {
    const f = frontalOf(base);
    const style = HEADLIGHTS[f.faros] ?? HEADLIGHTS.matriz;
    const F = face(base, frame, 0.01);
    const k = F.w / 0.75; // los tamaños del catálogo son para un coche medio
    const [ancho, alto] = [style.tamano[0] * k, style.tamano[1]];
    // En la esquina superior del frontal, justo bajo el borde del capó, y
    // proyectado en diagonal para que envuelva hacia la aleta.
    const y = F.deck - alto * 0.5 - 0.015 + f.farosAltura;
    const z = F.zFront - f.inclinacion * Math.max(0, y - F.bot);
    const out = [];
    for (const s of [1, -1]) {
      const n = V(s * 0.5, 0.3, 1).normalize();
      const target = V(s * (F.w * 0.98 - ancho * 0.42), y, z);
      out.push({
        dibujo: 'faro',
        pintar: (base, W, H, luz) => style.draw(base, luz, W, H),
        lienzo: lienzo(ancho, alto),
        centro: target.clone().addScaledVector(n, 1),
        direccion: n.clone().negate(),
        arriba: V(0, 1, 0),
        tamano: [ancho, alto],
        espejo: s > 0, // u = 0 hacia el centro del coche
        luz: 2.2,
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
    const style = TAILLIGHTS[r.pilotos] ?? TAILLIGHTS.barra;
    const R = face(base, frame, 0.99);
    const k = R.w / 0.75;
    const [ancho, alto] = [style.tamano[0] * k, style.tamano[1]];
    const y = R.deck - alto * 0.5 - 0.04 + r.pilotosAltura;
    const z = R.zFront + r.inclinacion * Math.max(0, y - R.bot);
    const out = [];
    for (const s of [1, -1]) {
      const n = V(s * 0.5, 0.25, -1).normalize();
      const target = V(s * (R.w * 0.98 - ancho * 0.42), y, z);
      out.push({
        dibujo: 'piloto',
        pintar: (base, W, H, luz) => style.draw(base, luz, W, H),
        lienzo: lienzo(ancho, alto),
        centro: target.clone().addScaledVector(n, 1),
        direccion: n.clone().negate(),
        arriba: V(0, 1, 0),
        tamano: [ancho, alto],
        espejo: s < 0,
        luz: 1.8,
      });
    }
    if (style.barraLuz && r.barraLuz) {
      const xIn = R.w * 0.98 - ancho * 0.85; // donde empiezan los pilotos
      out.push({
        dibujo: 'barraLuz',
        centro: V(0, y - alto * 0.02, z - 0.8),
        direccion: V(0, 0, 1),
        arriba: V(0, 1, 0),
        tamano: [2 * xIn + 0.04, alto * 0.4],
        luz: 1.8,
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
