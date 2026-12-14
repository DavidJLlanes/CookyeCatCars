import { sampleCurve } from './curves.js';

// Estilos visuales de los coches.
//
// Las bases (./bases/) describen coches con proporciones normales. Un estilo
// las transforma al cargarlas y decide cómo se pintan. Cada estilo tiene:
// - nombre: texto del selector del panel.
// - forma: cómo cambian las proporciones (null = las de la base tal cual).
//   Significado de cada valor en FORMA_JUGUETE.
// - colores / faros / pilotos: color y luces de serie de cada base.
// - aspecto: cómo se pinta (lo aplica core/Look.js): toon (sombreado por
//   tonos planos), contorno (grosor del contorno negro, m), facetado (caras
//   planas, low-poly), pintura, llantas y entorno por defecto.
//
// Para añadir un estilo: una entrada en STYLES; aparece sola en el panel.

/** Proporciones de juguete: corto, ruedas grandes, formas redondas. */
export const FORMA_JUGUETE = {
  largo: 0.9, // el coche entero, más corto
  voladizo: 0.85, // morro y zaga respecto a las ruedas
  rueda: 1.16, // radio de rueda
  anchoRueda: 1.28,
  ancho: 1.05,
  habitaculo: 1.14, // alto del habitáculo
  anchoTecho: 0.93,
  aletas: 0.07, // se suma a las aletas de la base
  holguraRueda: 0.07, // la cubierta pasa al menos esto por encima de la rueda
  radioPlanta: 0.5, // esquinas de morro y zaga, vistas desde arriba
  inclinacion: 0.06, // se suma a la inclinación del frontal y la zaga
  seccion: {
    fondo: 0.74,
    esquinaBaja: [0.94, 0.26], esquinaBajaMax: 0.15,
    hombro: [0.95, 0.24], hombroMax: 0.15,
    borde: 0.88,
    baseHabitaculo: 0.76,
    bombeo: 0.075,
  },
};

const CARAMELO = {
  compacto: '#ff7b2e', berlina: '#ef3054', familiar: '#1fb5a8', coupe: '#ffc21a',
  deportivo: '#ff3b8d', monovolumen: '#7c5cff', suv: '#2f80ff', pickup: '#66c22e',
};
const PASTEL = {
  compacto: '#ffb38a', berlina: '#ff8fa3', familiar: '#7fd8cf', coupe: '#ffe08a',
  deportivo: '#ff9ccc', monovolumen: '#b8a6ff', suv: '#8fbaff', pickup: '#b5e48c',
};
const OJOS_GATO = { compacto: 'gato', berlina: 'gato', coupe: 'gato', deportivo: 'gato', familiar: 'redondeado', monovolumen: 'gato' };
const HUELLAS = { compacto: 'huella', monovolumen: 'huella', familiar: 'huella', suv: 'huella' };

export const STYLES = {
  juguete: {
    nombre: 'Juguete CookyeCat',
    forma: FORMA_JUGUETE,
    colores: CARAMELO, faros: OJOS_GATO, pilotos: HUELLAS,
    aspecto: { pintura: 'brillo', llantas: 'juguete' },
  },
  comic: {
    nombre: 'Cómic (cel-shading)',
    forma: FORMA_JUGUETE,
    colores: CARAMELO, faros: OJOS_GATO, pilotos: HUELLAS,
    aspecto: { toon: true, contorno: 0.018, pintura: 'brillo', llantas: 'juguete', entorno: 'estudioClaro' },
  },
  lowpoly: {
    nombre: 'Low-poly facetado',
    forma: { ...FORMA_JUGUETE, rueda: 1.1, aletas: 0.04 },
    colores: PASTEL, faros: OJOS_GATO, pilotos: HUELLAS,
    aspecto: { facetado: true, pintura: 'satinado', llantas: 'juguete' },
  },
  realista: {
    nombre: 'Realista',
    forma: null,
    colores: {}, faros: {}, pilotos: {},
    aspecto: { pintura: 'metalizado', llantas: 'cincoRadios' },
  },
};

export const DEFAULT_STYLE = 'comic';

/** Remapa t para acortar los voladizos sin mover el centro del coche. */
function remap(ejes, k) {
  const [e0, e1] = ejes;
  const n0 = e0 * k, n1 = 1 - (1 - e1) * k;
  return (t) => (t <= e0 ? (t / e0) * n0 : t >= e1 ? n1 + ((t - e1) / (1 - e1)) * (1 - n1) : n0 + ((t - e0) / (e1 - e0)) * (n1 - n0));
}

const mapCurve = (curve, f, g = (v) => v) => curve.map(([t, v]) => [f(t), g(v)]);

/** Devuelve una copia de la base con el estilo aplicado. */
export function stylize(base, estilo = STYLES[DEFAULT_STYLE]) {
  const S = estilo.forma;
  const colorOnly = {
    ...base,
    color: estilo.colores[base.id] ?? base.color,
    frontal: { ...base.frontal, ...(estilo.faros[base.id] ? { faros: estilo.faros[base.id] } : {}) },
    trasera: { ...base.trasera, ...(estilo.pilotos[base.id] ? { pilotos: estilo.pilotos[base.id] } : {}) },
  };
  if (!S) return colorOnly;
  const f = remap(base.ruedas.ejes, S.voladizo);
  const largo = base.largo * S.largo;
  const radio = base.ruedas.radio * S.rueda;
  const ejes = base.ruedas.ejes.map(f);
  const b = {
    ...base,
    largo,
    color: colorOnly.color,
    semiAncho: mapCurve(base.semiAncho, f, (v) => v * S.ancho),
    bajos: mapCurve(base.bajos, f),
    habitaculo: mapCurve(base.habitaculo, f, (v) => v * S.habitaculo),
    anchoTecho: base.anchoTecho * S.anchoTecho,
    aletas: (base.aletas ?? 0.05) + S.aletas,
    radioPlanta: S.radioPlanta,
    seccion: { ...S.seccion, ...base.seccion },
    ruedas: { ...base.ruedas, radio, ancho: base.ruedas.ancho * S.anchoRueda, ejes },
    frontal: {
      ...base.frontal,
      inclinacion: (base.frontal?.inclinacion ?? 0.16) + S.inclinacion,
      ...(colorOnly.frontal.faros ? { faros: colorOnly.frontal.faros } : {}),
    },
    trasera: {
      ...base.trasera,
      inclinacion: (base.trasera?.inclinacion ?? 0.12) + S.inclinacion,
      ...(colorOnly.trasera.pilotos ? { pilotos: colorOnly.trasera.pilotos } : {}),
    },
    ...(base.lona ? { lona: base.lona.map(f) } : {}),
  };
  // La cubierta sube sobre las ruedas grandes: aletas redondas de juguete.
  const cub = mapCurve(base.cubierta, f);
  const need = 2 * radio + S.holguraRueda;
  const ts = [...new Set([...cub.map(([t]) => t), ...Array.from({ length: 61 }, (_, i) => i / 60)])].sort((a, c) => a - c);
  const pts = [];
  for (const t of ts) {
    let v = sampleCurve(cub, t);
    for (const te of ejes) {
      const d = ((t - te) * largo) / (radio * 1.9);
      if (Math.abs(d) < 1) v += Math.max(0, need - v) * (1 - d * d) ** 2;
    }
    pts.push([t, v]);
  }
  b.cubierta = pts;
  return b;
}
