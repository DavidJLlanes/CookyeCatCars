// Bases predefinidas de coche.
//
// Para añadir una base nueva: crea un archivo en esta carpeta con el mismo
// formato que berlina.js e impórtalo aquí. Nada más tiene que cambiar.
//
// Cada base se describe con perfiles a lo largo del coche. La coordenada t va
// de 0 (morro) a 1 (trasera). Cada perfil es una lista de pares [t, valor] en
// metros, interpolados con una curva suave (cúbica monótona).
//
// Ejes: X = ancho (el plano de simetría es x = 0), Y = alto, Z = largo
// (el morro está en z positivo).
//
// - semiAncho: mitad del ancho máximo de la carrocería (vista en planta).
// - bajos: altura de los bajos sobre el suelo.
// - cubierta: altura de la línea superior de la carrocería: capó, línea de
//   cintura y maletero.
// - habitaculo: altura del habitáculo (cristales y techo) por encima de la
//   cubierta. Es 0 donde no hay habitáculo (capó y maletero).
// - anchoTecho: ancho del techo respecto al de la base del habitáculo.
// - aletas: cuánto sobresalen las aletas sobre las ruedas (opcional).
// - puertas: 2 o 4 (por defecto 4), para las juntas laterales.
// - radioPlanta: radio de las esquinas de morro y zaga vistas desde arriba.

import berlina from './berlina.js';
import deportivo from './deportivo.js';
import suv from './suv.js';

export const BASES = Object.fromEntries([berlina, deportivo, suv].map((b) => [b.id, b]));
