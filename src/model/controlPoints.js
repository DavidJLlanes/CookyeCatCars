// Puntos de control de la carrocería (las esferas que se arrastran).
//
// Para añadir uno: añade una entrada AL FINAL de la lista. El orden importa:
// los diseños guardados recuerdan el desplazamiento de cada punto por su
// posición en esta lista, así que nunca se reordena ni se borra nada.
//
// Cada entrada:
// - nombre: texto de la interfaz.
// - central: true si está en el plano de simetría (un solo punto). Si no, se
//   crea una pareja derecha / izquierda.
// - t(g): posición a lo largo del coche, de 0 (morro) a 1 (trasera). g trae
//   medidas del habitáculo y las ruedas: tWs (parabrisas), tCab (centro del
//   techo), tFlat0 / tFlat1 (inicio y fin del techo), ejes.
// - linea: altura en la sección, por nombre (ver LINEAS en bodyGenerator.js):
//   'suelo', 'bajo', 'talonera', 'costado', 'caracter', 'hombro', 'cintura',
//   'techo' (borde del techo) o 'arriba' (centro superior). `ajuste` mueve el
//   punto unas muestras arriba (+) o abajo (-).
// - punta: 'morro' o 'trasera' para los centros de los extremos.

export const CONTROL_POINTS = [
  // Puntos originales (no cambiar de orden).
  { nombre: 'Morro', central: true, punta: 'morro' },
  { nombre: 'Capó', central: true, t: () => 0.14, linea: 'arriba' },
  { nombre: 'Parabrisas', central: true, t: (g) => g.tWs, linea: 'arriba' },
  { nombre: 'Techo', central: true, t: (g) => g.tCab, linea: 'arriba' },
  { nombre: 'Luneta / zaga', central: true, t: (g) => Math.min(0.9, g.tFlat1 + 0.12), linea: 'arriba' },
  { nombre: 'Trasera', central: true, punta: 'trasera' },
  { nombre: 'Aleta delantera', t: () => 0.12, linea: 'hombro' },
  { nombre: 'Faro', t: () => 0.03, linea: 'caracter', ajuste: -1 },
  { nombre: 'Puerta', t: () => 0.48, linea: 'costado' },
  { nombre: 'Talonera', t: () => 0.48, linea: 'talonera' },
  { nombre: 'Aleta trasera', t: () => 0.88, linea: 'hombro' },
  { nombre: 'Piloto', t: () => 0.97, linea: 'caracter', ajuste: -1 },
  { nombre: 'Techo lateral', t: (g) => g.tCab, linea: 'techo' },

  // Ampliación: más zonas deformables.
  { nombre: 'Borde del capó', central: true, t: () => 0.015, linea: 'arriba' },
  { nombre: 'Paragolpes delantero (bajo)', central: true, t: () => 0.0, linea: 'suelo' },
  { nombre: 'Techo delantero', central: true, t: (g) => g.tFlat0, linea: 'arriba' },
  { nombre: 'Techo trasero', central: true, t: (g) => g.tFlat1, linea: 'arriba' },
  { nombre: 'Maletero / portón', central: true, t: () => 0.975, linea: 'arriba' },
  { nombre: 'Paragolpes trasero (bajo)', central: true, t: () => 1.0, linea: 'suelo' },
  { nombre: 'Bajos centrales', central: true, t: () => 0.5, linea: 'suelo' },
  { nombre: 'Esquina delantera', t: () => 0.012, linea: 'costado', ajuste: 2 },
  { nombre: 'Esquina trasera', t: () => 0.988, linea: 'costado', ajuste: 2 },
  { nombre: 'Paso de rueda delantero', t: (g) => g.ejes[0], linea: 'caracter', ajuste: -2 },
  { nombre: 'Paso de rueda trasero', t: (g) => g.ejes[1], linea: 'caracter', ajuste: -2 },
  { nombre: 'Pilar A', t: (g) => g.tWs, linea: 'techo' },
  { nombre: 'Pilar C', t: (g) => Math.min(0.95, g.tFlat1 + 0.06), linea: 'techo' },
  { nombre: 'Cintura', t: () => 0.5, linea: 'cintura' },
  { nombre: 'Puerta trasera', t: () => 0.66, linea: 'costado' },
  { nombre: 'Faldón delantero', t: () => 0.02, linea: 'bajo' },
  { nombre: 'Faldón trasero', t: () => 0.98, linea: 'bajo' },
  { nombre: 'Capó lateral', t: () => 0.2, linea: 'cintura', ajuste: 3 },
];
