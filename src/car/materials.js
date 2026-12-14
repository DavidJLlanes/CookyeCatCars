import * as THREE from 'three';
import { applyPattern } from './patterns.js';

// Materiales del coche modular. Los bloques, detalles y piezas eligen uno por
// su clave. Para añadir un material: una entrada en createMaterials() y, si
// depende del diseño (colores, acabado…), su línea en applyDesign().

export const ACABADOS = {
  brillo: { nombre: 'Brillo', roughness: 0.38, metalness: 0 },
  mate: { nombre: 'Mate', roughness: 0.85, metalness: 0 },
  metalizado: { nombre: 'Metalizado', roughness: 0.3, metalness: 0.55 },
  satinado: { nombre: 'Satinado', roughness: 0.6, metalness: 0.15 },
};

export const LUNAS = {
  oscuro: { nombre: 'Oscuras', color: '#1d2a3a' },
  claro: { nombre: 'Claras', color: '#5f84a6' },
  negro: { nombre: 'Negras', color: '#0c0e12' },
};

export function createMaterials() {
  const std = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0, flatShading: true, side: THREE.DoubleSide, ...extra });
  return {
    pintura: std('#ff7b2e', { roughness: 0.38 }),
    techo: std('#ff7b2e', { roughness: 0.38 }), // la cabina: igual que la pintura salvo con techo bicolor
    plastico: std('#2b2e35', { roughness: 0.8 }),
    // Aletas y paragolpes: copian el material de serie de la base (pintura,
    // plástico o metal) salvo que el diseño les dé su propio color.
    aleta: std('#ff7b2e'),
    paragolpes: std('#2b2e35'),
    metal: std('#3a3d44', { roughness: 0.45, metalness: 0.6 }),
    cristal: std('#1d2a3a', { roughness: 0.12, metalness: 0.3 }),
    faro: std('#fff6d8', { emissive: '#fff1c2', emissiveIntensity: 0.9 }),
    piloto: std('#d0142a', { emissive: '#ff1030', emissiveIntensity: 0.8 }),
    intermitente: std('#ff9a1a', { emissive: '#ff8a00', emissiveIntensity: 0.6 }),
    rejilla: std('#16181c', { roughness: 0.9 }),
    matricula: std('#f4f4f0', { roughness: 0.6 }),
    neumatico: std('#1b1c20', { roughness: 0.92 }),
    llanta: std('#e9ebef', { roughness: 0.35, metalness: 0.2 }),
    cromo: std('#cfd3da', { roughness: 0.25, metalness: 0.8 }),
    franja: std('#f4f4f0', { roughness: 0.38 }), // vinilos
    tela: std('#3c4a3a', { roughness: 0.95 }), // lonas y tiendas
    rojo: std('#d21f26', { roughness: 0.5 }),
    accesorio: std('#ffb020', { roughness: 0.5 }), // kayak, tablas…
    amarillo: std('#ffd21a', { roughness: 0.5, emissive: '#ffcc00', emissiveIntensity: 0.25 }),
    sirenaRoja: std('#ff2030', { emissive: '#ff1020', emissiveIntensity: 1.1 }),
    sirenaAzul: std('#2a6bff', { emissive: '#1f5cff', emissiveIntensity: 1.1 }),
  };
}

/** Aplica al material los colores y el acabado del diseño (y de la base). */
export function applyDesign(m, d, base = {}) {
  const a = ACABADOS[d.acabado] ?? ACABADOS.brillo;
  for (const k of ['pintura', 'techo']) {
    m[k].roughness = a.roughness;
    m[k].metalness = a.metalness;
  }
  m.pintura.color.set(d.color);
  m.techo.color.set(d.techoBicolor ? d.colorTecho : d.color);
  m.plastico.color.set(d.colorDetalles);
  m.franja.color.set(d.colorVinilo ?? '#f4f4f0');
  m.franja.roughness = a.roughness;
  m.llanta.color.set(d.colorLlantas);
  for (const [k, src, own, color] of [
    ['aleta', base.aletas?.material ?? 'pintura', d.aletasPropias, d.colorAletas],
    ['paragolpes', base.paragolpes?.material ?? 'plastico', d.paragolpesPropios, d.colorParagolpes],
  ]) {
    m[k].copy(m[src]);
    if (own) m[k].color.set(color);
  }
  // Dibujo de la pintura (car/patterns.js): en la carrocería, el techo si no
  // es bicolor, y aletas y paragolpes cuando copian la pintura.
  const dibujo = { dibujo: d.dibujo, color: d.colorDibujo, escala: d.escalaDibujo };
  const sinDibujo = { dibujo: 'ninguno' };
  applyPattern(m.pintura, dibujo);
  applyPattern(m.techo, d.techoBicolor ? sinDibujo : dibujo);
  applyPattern(m.aleta, (base.aletas?.material ?? 'pintura') === 'pintura' && !d.aletasPropias ? dibujo : sinDibujo);
  applyPattern(m.paragolpes, base.paragolpes?.material === 'pintura' && !d.paragolpesPropios ? dibujo : sinDibujo);
  m.cristal.color.set((LUNAS[d.lunas] ?? LUNAS.oscuro).color);
  for (const mat of Object.values(m)) {
    if (mat.flatShading !== !d.suavizado) {
      mat.flatShading = !d.suavizado;
      mat.needsUpdate = true;
    }
  }
}
