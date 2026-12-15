import frontal from './frontal.js';
import trasera from './trasera.js';
import techo from './techo.js';
import laterales from './laterales.js';
import fantasia from './fantasia.js';

// Cada archivo exporta { ranura: { id: variante } }. Para añadir piezas
// nuevas basta con crear un archivo aquí y sumarlo a la lista.
export const EXTRA = [frontal, trasera, techo, laterales, fantasia];
