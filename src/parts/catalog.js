// Catálogo de piezas.
//
// Para añadir una pieza: añade un objeto a cualquier archivo de
// ./definitions/ (o crea uno nuevo e impórtalo aquí). Formato:
//
//   {
//     id: 'aleronGT',                 identificador único (se guarda en los diseños)
//     nombre: 'Alerón GT',            texto de la interfaz
//     categoria: 'Aerodinámica',      agrupa el selector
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
// techo(t), techoDesde, techoHasta, ejes, radioRueda, anchoRueda.

import aero from './definitions/aero.js';
import carroceria from './definitions/carroceria.js';
import techo from './definitions/techo.js';
import luces from './definitions/luces.js';

export const PARTS = [...aero, ...carroceria, ...techo, ...luces];
export const PART_BY_ID = Object.fromEntries(PARTS.map((p) => [p.id, p]));
