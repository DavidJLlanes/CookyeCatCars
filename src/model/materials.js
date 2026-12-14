import * as THREE from 'three';
import { PAINT_FINISHES, GLASS_TINTS, TRIM_OPTIONS, LIGHT_TINTS } from './paints.js';

// Biblioteca de materiales compartida por la carrocería, las ruedas y las
// piezas. Cambiar un material aquí lo cambia en todo el coche.

function carbonTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < 8; x++) {
      const v = (x + y) % 2 ? 34 : 22;
      g.fillStyle = `rgb(${v},${v},${v + 4})`;
      g.fillRect(x * 8, y * 8, 8, 8);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMaterials() {
  const ds = THREE.DoubleSide;
  const m = {
    pintura: new THREE.MeshPhysicalMaterial({ metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, side: ds }),
    cristal: new THREE.MeshPhysicalMaterial({ color: '#0d1116', roughness: 0.04, clearcoat: 1, side: ds }),
    faro: new THREE.MeshPhysicalMaterial({ color: '#e8eef5', emissive: '#cfe2ff', emissiveIntensity: 0.35, metalness: 0.2, roughness: 0.05, clearcoat: 1, side: ds }),
    piloto: new THREE.MeshPhysicalMaterial({ color: '#7a0008', emissive: '#c8000f', emissiveIntensity: 0.45, roughness: 0.1, clearcoat: 1, side: ds }),
    plastico: new THREE.MeshStandardMaterial({ color: '#1c1d20', roughness: 0.65, side: ds }),
    junta: new THREE.MeshStandardMaterial({ roughness: 0.6, side: ds }),
    cromo: new THREE.MeshStandardMaterial({ color: '#d7dade', metalness: 1, roughness: 0.15 }),
    negroBrillo: new THREE.MeshPhysicalMaterial({ color: '#0b0b0c', roughness: 0.15, clearcoat: 1, side: ds }),
    carbono: new THREE.MeshPhysicalMaterial({ map: carbonTexture(), roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 0.5, side: ds }),
    neumatico: new THREE.MeshStandardMaterial({ color: '#18181a', roughness: 0.92 }),
    llanta: new THREE.MeshStandardMaterial({ color: '#c9ccd1', metalness: 1, roughness: 0.22 }),
    interior: new THREE.MeshStandardMaterial({ color: '#2a2b2e', metalness: 0.6, roughness: 0.5, side: ds }),
    freno: new THREE.MeshStandardMaterial({ color: '#55585e', metalness: 0.9, roughness: 0.4 }),
    pinza: new THREE.MeshStandardMaterial({ color: '#c41a1a', roughness: 0.4 }),
    techo: null,
    luzAux: new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff3c4', emissiveIntensity: 0.8 }),
  };

  m.techo = m.pintura.clone();

  return {
    ...m,
    /** Materiales de la carrocería, en el orden de MAT (bodyGenerator.js). */
    carroceria: [m.pintura, m.cristal, m.faro, m.piloto, m.plastico, m.junta, m.techo],
    /** Acabados que puede tener una pieza añadida. */
    acabados: {
      carroceria: { nombre: 'Color carrocería', material: m.pintura },
      negro: { nombre: 'Negro brillo', material: m.negroBrillo },
      carbono: { nombre: 'Carbono', material: m.carbono },
      plastico: { nombre: 'Plástico mate', material: m.plastico },
      cromo: { nombre: 'Cromo', material: m.cromo },
    },
    setBodyColor(c) {
      m.pintura.color.set(c);
      m.junta.color.set(c).multiplyScalar(0.4);
    },
    /** Aplica todos los ajustes de apariencia del diseño (ver App.DEFAULT_DESIGN). */
    applyLook(d) {
      const finish = PAINT_FINISHES[d.pintura] ?? PAINT_FINISHES.metalizado;
      for (const mat of [m.pintura, m.techo]) {
        Object.assign(mat, finish.params);
        mat.needsUpdate = true;
      }
      this.setBodyColor(d.color);
      m.techo.color.set(d.techoBicolor ? d.colorTecho : d.color);

      const g = GLASS_TINTS[d.lunas] ?? GLASS_TINTS.oscuro;
      m.cristal.color.set(g.color);
      m.cristal.metalness = g.metalness;

      const t = TRIM_OPTIONS[d.molduras] ?? TRIM_OPTIONS.negroMate;
      m.plastico.color.set(t.color);
      m.plastico.roughness = t.roughness;
      m.plastico.metalness = t.metalness;

      const l = LIGHT_TINTS[d.faros] ?? LIGHT_TINTS.blanco;
      m.faro.color.set(l.faro);
      m.faro.emissive.set(l.emisivo);

      m.llanta.color.set(d.colorLlantas);
      m.pinza.color.set(d.colorPinzas);
    },
  };
}
