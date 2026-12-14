// Catálogo de piezas.
//
// Para añadir una pieza: añade un objeto a cualquier archivo de
// ./definitions/ (o crea uno nuevo e impórtalo aquí). Formato:
//
//   {
//     id: 'aleronGT',                 identificador único (se guarda en los diseños)
//     nombre: 'Alerón GT',            texto de la interfaz
//     categoria: 'Aerodinámica',      agrupa el selector (Faros, Pilotos, Paragolpes, Escapes,
//                                     Aerodinámica, Faldones, Carrocería, Techo,
//                                     Luces, Exterior…)
//     ranura: 'aleron',               opcional: piezas de la misma ranura se
//                                     sustituyen entre sí (por defecto, el id: la
//                                     misma pieza no se pone dos veces). Si la base
//                                     trae algo de serie en esa ranura ('faros',
//                                     'pilotos', 'escape', 'faldonTrasero',
//                                     'paragolpesDelantero', 'paragolpesTrasero'), se oculta.
//     simetrica: true,                opcional: crea una pareja derecha/izquierda
//     acabado: 'carbono',             acabado inicial (ver materials.js → acabados)
//     anclaje: (frame) => ...,        dónde se pega a la carrocería (lado derecho):
//        { origen, direccion }        lanza un rayo contra la carrocería, o
//        { punto }                    un punto fijo
//     construir: (frame, mats) => Object3D
//                                     geometría en coordenadas del coche, con
//                                     origen en el punto de anclaje. mats.base es
//                                     el material del acabado: úsalo en las mallas
//                                     marcadas con pintable().
//   }
//
// frame (ver carFrame en model/bodyGenerator.js) da medidas de la base:
// largo, zAt(t), semiAncho(t), semiAnchoTecho(t), bajos(t), cubierta(t),
// techo(t), techoDesde, techoHasta, ejes, radioRueda, anchoRueda, planta(t),
// contorno(t, y) (semiancho real a una altura), superficie(t, y) ([x, z]
// de la chapa con la inclinación del frontal) y montajeLuz(cual, tamano)
// (dónde van faros y pilotos de serie).

import aero from './definitions/aero.js';
import carroceria from './definitions/carroceria.js';
import techo from './definitions/techo.js';
import luces from './definitions/luces.js';
import faldones from './definitions/faldones.js';
import tuning from './definitions/tuning.js';
import faros from './definitions/faros.js';
import escapes from './definitions/escapes.js';
import paragolpes from './definitions/paragolpes.js';

export const PARTS = [...faros, ...paragolpes, ...escapes, ...aero, ...faldones, ...carroceria, ...techo, ...luces, ...tuning];
export const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p]));
