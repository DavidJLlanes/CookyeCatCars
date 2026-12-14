// Base «deportivo». El formato de los perfiles está explicado en ./index.js.

export default {
  id: 'deportivo',
  nombre: 'Deportivo',
  largo: 4.5,
  color: '#e8a200',
  semiAncho: [[0, 0.72], [0.02, 0.88], [0.15, 0.99], [0.45, 0.93], [0.76, 1.01], [0.95, 0.96], [1, 0.8]],
  bajos: [[0, 0.16], [0.04, 0.12], [0.12, 0.11], [0.88, 0.11], [0.96, 0.15], [1, 0.24]],
  cubierta: [[0, 0.5], [0.015, 0.57], [0.14, 0.7], [0.3, 0.72], [0.6, 0.79], [0.9, 0.85], [0.975, 0.855], [1, 0.78]],
  habitaculo: [[0, 0], [0.3, 0], [0.33, 0.04], [0.45, 0.34], [0.52, 0.4], [0.6, 0.38], [0.75, 0.19], [0.9, 0.02], [0.92, 0], [1, 0]],
  anchoTecho: 0.66,
  aletas: 0.1,
  puertas: 2,
  radioPlanta: 0.45,
  frontal: { faros: 'afilado', parrilla: [0.2, 0.5], parrillaAncho: 0.62, toma: [0.05, 0.16] },
  trasera: { pilotos: 'barra' },
  ruedas: { radio: 0.35, ancho: 0.3, ejes: [0.19, 0.8] },
};
