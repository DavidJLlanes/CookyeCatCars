// Catálogos de apariencia: tipos de pintura, colores, lunas, molduras y faros.
//
// Para añadir una opción basta con una entrada nueva: el panel la muestra
// sola. Los parámetros son los de THREE.MeshPhysicalMaterial.

export const PAINT_FINISHES = {
  brillo: { nombre: 'Brillo', params: { envMapIntensity: 1, metalness: 0.0, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 0, sheen: 0 } },
  metalizado: { nombre: 'Metalizado', params: { envMapIntensity: 1, metalness: 0.6, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0, sheen: 0 } },
  perlado: { nombre: 'Perlado', params: { envMapIntensity: 1, metalness: 0.35, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.04, iridescence: 1, iridescenceIOR: 1.35, iridescenceThicknessRange: [200, 600], sheen: 0 } },
  candy: { nombre: 'Candy', params: { envMapIntensity: 1, metalness: 0.9, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.0, iridescence: 0, sheen: 0 } },
  satinado: { nombre: 'Satinado', params: { envMapIntensity: 0.65, metalness: 0.3, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4, iridescence: 0, sheen: 0 } },
  mate: { nombre: 'Mate', params: { envMapIntensity: 0.3, metalness: 0.0, roughness: 0.72, clearcoat: 0, clearcoatRoughness: 0.5, iridescence: 0, sheen: 0 } },
  cromo: { nombre: 'Cromado', params: { envMapIntensity: 1, metalness: 1, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.0, iridescence: 0, sheen: 0 } },
};

export const PALETTE = {
  'Personalizado': null,
  'Rojo Racing': '#b3121f',
  'Naranja Lava': '#e2560f',
  'Amarillo Solar': '#f2b705',
  'Verde Lima': '#7fbf1e',
  'Verde Británico': '#1f3d2b',
  'Azul Medianoche': '#14244a',
  'Azul Eléctrico': '#1d5fd8',
  'Turquesa': '#14a6a6',
  'Morado Twilight': '#4b2a6b',
  'Rosa Chicle': '#e0528c',
  'Blanco Perla': '#eeeeea',
  'Plata': '#b8bcc2',
  'Gris Nardo': '#8a8d8f',
  'Grafito': '#3b3e42',
  'Negro Profundo': '#0c0c0e',
  'Bronce': '#8c6239',
  'Arena': '#c8b48a',
};

export const GLASS_TINTS = {
  claro: { nombre: 'Claro', color: '#2a3a44', opacity: 1, metalness: 0 },
  oscuro: { nombre: 'Oscuro', color: '#0b0e12', opacity: 1, metalness: 0 },
  espejo: { nombre: 'Espejo', color: '#9aa4ad', opacity: 1, metalness: 1 },
  ambar: { nombre: 'Ámbar', color: '#3b2508', opacity: 1, metalness: 0.2 },
};

export const TRIM_OPTIONS = {
  negroMate: { nombre: 'Negro mate', color: '#1c1d20', roughness: 0.65, metalness: 0 },
  negroBrillo: { nombre: 'Negro brillo', color: '#0b0b0c', roughness: 0.15, metalness: 0 },
  grafito: { nombre: 'Grafito', color: '#3a3d42', roughness: 0.5, metalness: 0.3 },
  cromo: { nombre: 'Cromo', color: '#d7dade', roughness: 0.12, metalness: 1 },
};

export const LIGHT_TINTS = {
  blanco: { nombre: 'Blanco', faro: '#e8eef5', emisivo: '#cfe2ff' },
  xenon: { nombre: 'Xenón azulado', faro: '#d9e6ff', emisivo: '#7fa8ff' },
  halogeno: { nombre: 'Halógeno amarillo', faro: '#fff1c9', emisivo: '#ffc94d' },
  ahumado: { nombre: 'Ahumado', faro: '#3a3d42', emisivo: '#6d7787' },
};
