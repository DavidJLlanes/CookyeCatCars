#!/usr/bin/env node
// Galería online de CookyeCat Cars: servidor pequeño, sin dependencias
// (solo Node 18 o superior). Guarda los coches publicados en archivos JSON.
//
//   GET    /api/galeria?orden=recientes|votos&pagina=0   lista (24 por página)
//          &q=texto &base=suv &perfil=abc123              buscar y filtrar
//   POST   /api/visita                                   cuenta una visita (sin datos personales)
//   GET    /api/galeria/:id                              diseño completo
//   GET    /api/galeria/:id/foto                         miniatura (JPEG)
//   POST   /api/galeria                                  publicar { nombre, autor, diseno, foto }
//   POST   /api/galeria/:id/voto                         votar (uno por persona y coche)
//   POST   /api/galeria/:id/denuncia                     denunciar (con 3 se oculta)
//   GET    /api/semana                                   coche de la semana
//   GET    /api/reto                                     reto de la semana (tema, participantes y
//                                                        ganador del anterior). Publicar con
//                                                        { reto: true } participa; ?reto=N filtra
//   POST   /api/galeria/:id/reaccion                     { emoji } pone o quita una reacción
//   POST   /api/error                                    fallo de la app en un dispositivo
//   POST   /api/uso                                      bases, piezas y escenarios usados (anónimo)
//          ?perfil=a,b,c                                 coches de varios autores (los que sigues)
//   GET    /api/coche/:id                                página para compartir
//                                                        (vista previa en redes) que
//                                                        abre el coche en la app
// Moderación (cabecera X-Clave):
//   GET    /api/admin                                    todos, con denuncias, estadísticas,
//                                                        fallos de la app y uso de piezas
//   POST   /api/galeria/:id/restaurar                    vuelve a mostrarlo
//   DELETE /api/galeria/:id                              borrar
//
// Variables de entorno:
//   GALERIA_PUERTO (8787), GALERIA_DATOS (./datos-galeria),
//   GALERIA_CLAVE (clave de moderación; sin ella no se puede moderar),
//   GALERIA_URL (dirección pública de la app, p. ej. https://tu-dominio/cars,
//                para la vista previa de los enlaces).
//
// Pensado para ir detrás de un proxy (nginx) que pase X-Real-IP.

import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const PUERTO = Number(process.env.GALERIA_PUERTO ?? 8787);
const DATOS = path.resolve(process.env.GALERIA_DATOS ?? './datos-galeria');
const CLAVE = process.env.GALERIA_CLAVE ?? '';
const URL_APP = (process.env.GALERIA_URL ?? '').replace(/\/+$/, '');

const LIMITES = {
  cuerpo: 600 * 1024, // bytes de una petición
  foto: 400 * 1024, // bytes de la miniatura en base64
  diseno: 120 * 1024, // bytes del diseño en JSON
  porPagina: 24,
  publicarPorHora: 6, // por persona
  votosPorHora: 120,
  denunciasParaOcultar: 3,
  errores: 200, // fallos distintos que se guardan
  clavesUso: 400, // nombres distintos por tipo en las estadísticas de uso
  intentosClave: 20, // claves de moderación equivocadas por persona y hora
  pegatinas: 40,
  reacciones: ['😻', '🔥', '😂', '🤩'],
  semana: 7 * 24 * 3600 * 1000,
};

// ---- Retos semanales ----
// Un tema por semana, en orden. Para cambiarlos sin tocar el código, escribe
// en la carpeta de datos un retos.json con la misma forma ([{ tema, texto }]);
// se lee al arrancar.

const RETOS_POR_DEFECTO = [
  { tema: 'El coche más gatuno', texto: 'Orejas, bigotes, huellas… ¡que maúlle!' },
  { tema: 'Bomberos al rescate', texto: 'Un coche de emergencias para apagar fuegos.' },
  { tema: 'Todo rosa', texto: 'Cuanto más rosa, mejor.' },
  { tema: 'Rally en el barro', texto: 'Listo para saltar, ensuciarse y ganar.' },
  { tema: 'Coche del futuro', texto: 'Neones, alerones y formas que aún no existen.' },
  { tema: 'Furgo de vacaciones', texto: 'Tablas, bacas y todo lo necesario para el viaje.' },
  { tema: 'El más pequeño', texto: 'Encoge la base todo lo que puedas.' },
  { tema: 'Clásico de abuelo', texto: 'Cromados, colores suaves y mucho estilo.' },
  { tema: 'Monstruo de la montaña', texto: 'Ruedas enormes y suspensión por las nubes.' },
  { tema: 'Coche de carreras', texto: 'Dorsal, franjas y aerodinámica.' },
];
// ---- Palabras no permitidas en nombres y autores ----
// Se comparan palabras enteras, sin tildes y deshaciendo trucos como 4 → a.
// Para añadir más sin tocar el código: un palabras.json en la carpeta de
// datos con una lista (["palabra", …]); se suma a esta.

const PALABRAS_POR_DEFECTO = [
  'puta', 'puto', 'putas', 'putos', 'mierda', 'cabron', 'cabrona', 'gilipollas', 'subnormal', 'imbecil',
  'idiota', 'polla', 'pollas', 'coño', 'joder', 'follar', 'maricon', 'marica', 'zorra',
  'nazi', 'nazis', 'hitler', 'pene', 'culo', 'tetas', 'porno', 'retrasado', 'mongolo',
  'fuck', 'fucking', 'shit', 'bitch', 'cunt', 'dick', 'pussy', 'nigger', 'nigga', 'faggot', 'whore', 'slut', 'porn', 'sex',
];

// Lunes 1 de enero de 2024 (UTC): la semana 0 de los retos.
const LUNES0 = Date.UTC(2024, 0, 1);

// ---- Almacenamiento: indice.json (lista), votos.json y coches/<id>.json ----

const COCHES = path.join(DATOS, 'coches');
fs.mkdirSync(COCHES, { recursive: true });
const SAL = leer('sal.json', null) ?? guardar('sal.json', crypto.randomBytes(16).toString('hex'));

function leer(nombre, defecto) {
  try {
    return JSON.parse(fs.readFileSync(path.join(DATOS, nombre), 'utf8'));
  } catch {
    return defecto;
  }
}

/** Escritura atómica: a un temporal y luego se renombra. */
function guardar(nombre, datos) {
  const destino = path.join(DATOS, nombre);
  fs.mkdirSync(path.dirname(destino), { recursive: true });
  const tmp = `${destino}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(datos));
  fs.renameSync(tmp, destino);
  return datos;
}

let indice = leer('indice.json', []); // [{ id, nombre, autor, base, fecha, votos }]
const votos = leer('votos.json', {}); // { id: { persona: fecha } }
const denuncias = leer('denuncias.json', {}); // { id: { persona: fecha } }
const estadisticas = leer('estadisticas.json', {}); // { 'AAAA-MM-DD': { visitas, publicados, votos } }
const reacciones = leer('reacciones.json', {}); // { id: { emoji: { persona: fecha } } }
let errores = leer('errores.json', []); // [{ mensaje, donde, version, veces, primera, ultima }]
const uso = leer('uso.json', { bases: {}, piezas: {}, escenarios: {}, dibujos: {} });
const visibles = () => indice.filter((c) => !c.oculto);
const PALABRAS = new Set([...PALABRAS_POR_DEFECTO, ...(leer('palabras.json', []) ?? [])].map((p) => limpiarPalabra(String(p))));

function limpiarPalabra(t) {
  return t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/0/g, 'o').replace(/1/g, 'i').replace(/3/g, 'e').replace(/4|@/g, 'a').replace(/5|\$/g, 's').replace(/7/g, 't');
}

/** ¿El texto lleva alguna palabra no permitida? */
function malsonante(t) {
  const limpio = limpiarPalabra(String(t ?? ''));
  const palabras = limpio.split(/[^a-zñ]+/).filter(Boolean);
  // También juntando letras sueltas: «p u t a».
  const junto = limpio.replace(/[^a-zñ]/g, '');
  return palabras.some((p) => PALABRAS.has(p)) || (junto.length <= 12 && PALABRAS.has(junto));
}

/** Guarda lo pendiente de los contadores (como mucho cada 10 s). */
let guardarUso = null;
function guardarLuego() {
  guardarUso ??= setTimeout(() => { guardarUso = null; guardar('uso.json', uso); guardar('errores.json', errores); }, 10000);
}

/** Resumen de reacciones de un coche: { emoji: número }. */
const cuentaReacciones = (id) => Object.fromEntries(Object.entries(reacciones[id] ?? {}).map(([e, p]) => [e, Object.keys(p).length]).filter(([, n]) => n));

/** Lo más usado de cada tipo (para la moderación). */
const top = (o, n = 12) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
const RETOS = (() => { const r = leer('retos.json', null); return Array.isArray(r) && r.length ? r : RETOS_POR_DEFECTO; })();
const semanaReto = (t = Date.now()) => Math.floor((t - LUNES0) / (7 * 24 * 3600 * 1000));

/** Reto de la semana n: { semana, tema, texto, termina }. */
function reto(n = semanaReto()) {
  const r = RETOS[((n % RETOS.length) + RETOS.length) % RETOS.length];
  return { semana: n, tema: texto(r.tema, 60), texto: texto(r.texto, 140), termina: LUNES0 + (n + 1) * 7 * 24 * 3600 * 1000 };
}

/** Suma 1 al contador del día (se guarda como mucho cada 10 s). */
let guardarStats = null;
function contar(campo) {
  const dia = new Date().toISOString().slice(0, 10);
  estadisticas[dia] ??= { visitas: 0, publicados: 0, votos: 0 };
  estadisticas[dia][campo] += 1;
  guardarStats ??= setTimeout(() => { guardarStats = null; guardar('estadisticas.json', estadisticas); }, 10000);
}

/** Resumen por semanas (lunes a domingo), las 8 últimas. */
function resumenSemanas() {
  const semanas = new Map();
  for (const [dia, v] of Object.entries(estadisticas)) {
    const d = new Date(`${dia}T12:00:00Z`);
    d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
    const k = d.toISOString().slice(0, 10);
    const s = semanas.get(k) ?? { semana: k, visitas: 0, publicados: 0, votos: 0 };
    s.visitas += v.visitas; s.publicados += v.publicados; s.votos += v.votos;
    semanas.set(k, s);
  }
  return [...semanas.values()].sort((a, b) => b.semana.localeCompare(a.semana)).slice(0, 8);
}

/** Perfil público de un autor: resumen de su código secreto (no se puede suplantar sin el código). */
const perfilDe = (autorId) => crypto.createHash('sha256').update(`perfil:${autorId}`).digest('hex').slice(0, 12);
const normal = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const publico = ({ denuncias: _d, oculto: _o, ...c }) => ({ ...c, reacciones: cuentaReacciones(c.id) });

// ---- Utilidades HTTP ----

function responder(res, estado, datos, tipo = 'application/json; charset=utf-8') {
  const cuerpo = Buffer.isBuffer(datos) ? datos : Buffer.from(JSON.stringify(datos));
  res.writeHead(estado, { 'Content-Type': tipo, 'Content-Length': cuerpo.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
  res.end(cuerpo);
}

const error = (res, estado, mensaje) => responder(res, estado, { error: mensaje });

function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let total = 0;
    const partes = [];
    req.on('data', (c) => {
      total += c.length;
      if (total > LIMITES.cuerpo) {
        reject(Object.assign(new Error('Demasiado grande'), { estado: 413 }));
        req.destroy();
      } else partes.push(c);
    });
    req.on('end', () => {
      try {
        const v = JSON.parse(Buffer.concat(partes).toString('utf8') || '{}');
        resolve(v && typeof v === 'object' && !Array.isArray(v) ? v : {});
      } catch {
        reject(Object.assign(new Error('JSON no válido'), { estado: 400 }));
      }
    });
    req.on('error', reject);
  });
}

/** Identificador anónimo de quien llama (IP con sal, nunca la IP en claro). */
function persona(req) {
  const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress);
  const ip = (local && req.headers['x-real-ip']) || req.socket.remoteAddress || '';
  return crypto.createHash('sha256').update(SAL + ip).digest('hex').slice(0, 24);
}

// Límite de peticiones por persona y hora (en memoria).
const cuentas = new Map();
function permitido(tipo, quien, max) {
  const k = `${tipo}:${quien}`;
  const ahora = Date.now();
  const lista = (cuentas.get(k) ?? []).filter((t) => ahora - t < 3600 * 1000);
  if (lista.length >= max) return false;
  lista.push(ahora);
  cuentas.set(k, lista);
  return true;
}
setInterval(() => cuentas.clear(), 6 * 3600 * 1000).unref();

// eslint-disable-next-line no-control-regex -- se quitan a propósito los caracteres de control
const texto = (v, max) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
const nuevoId = () => crypto.randomBytes(6).toString('base64url');
const valido = (id) => /^[A-Za-z0-9_-]{6,16}$/.test(id);

function votosSemana(id, desde) {
  return Object.values(votos[id] ?? {}).filter((t) => t >= desde).length;
}

/**
 * ¿Trae la clave de moderación? Los intentos fallidos cuentan: tras
 * LIMITES.intentosClave en una hora, esa persona ya no puede probar más.
 */
function esAdmin(req) {
  const clave = String(req.headers['x-clave'] ?? '');
  if (!CLAVE || !clave) return false;
  const quien = persona(req);
  if ((cuentas.get(`clave:${quien}`) ?? []).filter((t) => Date.now() - t < 3600 * 1000).length >= LIMITES.intentosClave) return false;
  const a = crypto.createHash('sha256').update(clave).digest(), b = crypto.createHash('sha256').update(CLAVE).digest();
  if (crypto.timingSafeEqual(a, b)) return true;
  permitido('clave', quien, Infinity);
  return false;
}

/**
 * Peticiones que cambian algo: solo desde la propia app. Un formulario o un
 * fetch de otra web no puede mandar Content-Type JSON sin permiso (CORS), así
 * que así nadie vota o denuncia desde otra página con el navegador de otro.
 */
const desdeLaApp = (req) => String(req.headers['content-type'] ?? '').startsWith('application/json');

/** Diseño publicado con la forma esperada (lo demás lo limpia la app al abrirlo). */
function disenoValido(d) {
  const obj = (v) => v && typeof v === 'object' && !Array.isArray(v);
  if (!obj(d) || d.tipo !== 'modular' || !obj(d.ajustes)) return false;
  if (typeof d.ajustes.base !== 'string') return false;
  if (d.forma !== undefined && !obj(d.forma)) return false;
  const p = d.ajustes.pegatinas;
  if (p !== undefined && (!Array.isArray(p) || p.length > LIMITES.pegatinas || !p.every(obj))) return false;
  return true;
}

const html = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/**
 * Página de un enlace compartido: lleva título y foto para la vista previa
 * de WhatsApp, Telegram, redes… y lleva a la app con el coche abierto.
 * Se sirve en <app>/api/coche/:id, así que la app está dos carpetas arriba.
 */
function paginaCompartir(req, c, id) {
  const destino = `../../#g=${encodeURIComponent(id)}`;
  const base = URL_APP || `${req.headers['x-forwarded-proto'] ?? 'https'}://${req.headers.host ?? ''}${req.headers['x-forwarded-prefix'] ?? ''}`;
  const titulo = c ? `${c.nombre} · CookyeCat Cars` : 'CookyeCat Cars';
  const texto = c ? `Coche de ${c.autor} en la galería de CookyeCat Cars. ¡Ábrelo, condúcelo y remézclalo!` : 'Ese coche ya no está en la galería.';
  const foto = c ? `${base}/api/galeria/${encodeURIComponent(id)}/foto` : '';
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${html(titulo)}</title>
<meta property="og:type" content="website">
<meta property="og:title" content="${html(titulo)}">
<meta property="og:description" content="${html(texto)}">
${c ? `<meta property="og:image" content="${html(foto)}">
<meta property="og:image:width" content="480"><meta property="og:image:height" content="320">
<meta name="twitter:card" content="summary_large_image">` : ''}
<meta http-equiv="refresh" content="0; url=${html(destino)}">
</head><body style="font-family:system-ui;background:#1c1f24;color:#f2f3f5;text-align:center;padding:40px">
<p>${html(texto)}</p><p><a style="color:#ffb366" href="${html(destino)}">Abrir CookyeCat Cars</a></p>
<script>location.replace(${JSON.stringify(destino)});</script>
</body></html>`;
}

// ---- Rutas ----

async function atender(req, res) {
  const url = new URL(req.url, 'http://x');
  const partes = url.pathname.replace(/^\/+|\/+$/g, '').split('/'); // ['api', 'galeria', id, ...]
  if (partes[0] !== 'api') return error(res, 404, 'No existe');

  if (req.method === 'GET' && partes[1] === 'semana' && partes.length === 2) {
    const desde = Date.now() - LIMITES.semana;
    let mejor = null, max = 0;
    for (const c of visibles()) {
      const n = votosSemana(c.id, desde);
      if (n > max || (n === max && n > 0 && c.fecha > mejor.fecha)) { mejor = c; max = n; }
    }
    return responder(res, 200, mejor ? { ...publico(mejor), votosSemana: max } : null);
  }

  if (req.method === 'GET' && partes[1] === 'reto' && partes.length === 2) {
    const n = semanaReto();
    const de = (k) => visibles().filter((c) => c.reto === k);
    const anterior = de(n - 1).sort((a, b) => b.votos - a.votos || a.fecha - b.fecha)[0];
    return responder(res, 200, {
      ...reto(n),
      participantes: de(n).length,
      ganador: anterior && anterior.votos > 0 ? { ...publico(anterior), tema: reto(n - 1).tema } : null,
    });
  }

  if (req.method === 'POST' && partes[1] === 'error') {
    const quien = persona(req);
    if (!permitido('error', quien, 20)) return responder(res, 200, { ok: true });
    const b = await leerCuerpo(req);
    const e = { mensaje: texto(b.mensaje, 300), donde: texto(b.donde, 200), version: texto(b.version, 40), navegador: texto(b.navegador, 60) };
    if (!e.mensaje) return error(res, 400, 'Sin mensaje');
    const igual = errores.find((x) => x.mensaje === e.mensaje && x.donde === e.donde && x.version === e.version);
    if (igual) { igual.veces++; igual.ultima = Date.now(); }
    else errores.unshift({ ...e, veces: 1, primera: Date.now(), ultima: Date.now() });
    errores = errores.slice(0, LIMITES.errores);
    guardarLuego();
    return responder(res, 200, { ok: true });
  }

  if (req.method === 'POST' && partes[1] === 'uso') {
    const quien = persona(req);
    if (!permitido('uso', quien, 10)) return responder(res, 200, { ok: true });
    const b = await leerCuerpo(req);
    // Solo nombres de catálogo (letras, números, _ : -) y un máximo de claves por tipo.
    const sumar = (tipo, k) => {
      k = texto(k, 40);
      if (!/^[A-Za-z0-9_:-]+$/.test(k)) return;
      const nueva = !Object.hasOwn(uso[tipo], k);
      if (nueva && Object.keys(uso[tipo]).length >= LIMITES.clavesUso) return;
      uso[tipo][k] = (nueva ? 0 : uso[tipo][k]) + 1;
    };
    sumar('bases', b.base);
    sumar('escenarios', b.escenario);
    sumar('dibujos', b.dibujo);
    for (const p of (Array.isArray(b.piezas) ? b.piezas : []).slice(0, 60)) sumar('piezas', p);
    guardarLuego();
    return responder(res, 200, { ok: true });
  }

  if (req.method === 'POST' && partes[1] === 'visita') {
    if (permitido('visita', persona(req), 30)) contar('visitas');
    return responder(res, 200, { ok: true });
  }

  if (req.method === 'GET' && partes[1] === 'coche' && valido(partes[2] ?? '')) {
    const c = indice.find((x) => x.id === partes[2] && !x.oculto);
    const pagina = Buffer.from(paginaCompartir(req, c, partes[2]));
    res.setHeader('Content-Security-Policy', "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'");
    return responder(res, c ? 200 : 404, pagina, 'text/html; charset=utf-8');
  }

  if (partes[1] === 'admin') {
    if (!esAdmin(req)) return error(res, 403, 'Clave incorrecta');
    const totales = { coches: indice.length, ocultos: indice.filter((c) => c.oculto).length, votos: indice.reduce((a, c) => a + c.votos, 0) };
    return responder(res, 200, {
      coches: [...indice].sort((a, b) => (b.revision ? 1 : 0) - (a.revision ? 1 : 0) || (b.denuncias ?? 0) - (a.denuncias ?? 0) || b.fecha - a.fecha),
      totales, semanas: resumenSemanas(), errores: errores.slice(0, 30),
      uso: { bases: top(uso.bases), piezas: top(uso.piezas, 20), escenarios: top(uso.escenarios), dibujos: top(uso.dibujos) },
    });
  }

  if (partes[1] !== 'galeria') return error(res, 404, 'No existe');
  const id = partes[2];

  if (req.method === 'GET' && !id) {
    const orden = url.searchParams.get('orden') === 'votos' ? 'votos' : 'recientes';
    const pagina = Math.max(0, Number(url.searchParams.get('pagina')) || 0);
    const q = normal(url.searchParams.get('q')).trim();
    const base = url.searchParams.get('base');
    const perfiles = new Set((url.searchParams.get('perfil') ?? '').split(',').filter(Boolean).slice(0, 50));
    const enReto = url.searchParams.has('reto') ? Number(url.searchParams.get('reto')) : null;
    const lista = visibles()
      .filter((c) => !q || normal(c.nombre).includes(q) || normal(c.autor).includes(q))
      .filter((c) => !base || c.base === base)
      .filter((c) => !perfiles.size || perfiles.has(c.perfil))
      .filter((c) => enReto === null || c.reto === enReto)
      .sort(orden === 'votos' ? (a, b) => b.votos - a.votos || b.fecha - a.fecha : (a, b) => b.fecha - a.fecha);
    const n = LIMITES.porPagina;
    return responder(res, 200, { coches: lista.slice(pagina * n, pagina * n + n).map(publico), total: lista.length, pagina });
  }

  if ((req.method === 'POST' || req.method === 'DELETE') && !desdeLaApp(req)) return error(res, 415, 'Usa la app para esto');

  if (req.method === 'POST' && !id) {
    const quien = persona(req);
    if (!permitido('publicar', quien, LIMITES.publicarPorHora)) return error(res, 429, 'Has publicado muchos coches seguidos. Prueba dentro de un rato.');
    const b = await leerCuerpo(req);
    const diseno = b.diseno;
    if (!disenoValido(diseno)) return error(res, 400, 'El diseño no es válido');
    if (JSON.stringify(diseno).length > LIMITES.diseno) return error(res, 413, 'El diseño es demasiado grande');
    const foto = String(b.foto ?? '');
    if (!/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(foto) || foto.length > LIMITES.foto) return error(res, 400, 'La foto no es válida');
    // Que de verdad sea un JPEG (empieza por FF D8 FF).
    if (!Buffer.from(foto.slice(23, 31), 'base64').subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))) return error(res, 400, 'La foto no es válida');
    if (malsonante(b.nombre) || malsonante(b.autor)) return error(res, 400, 'Ese nombre no está permitido. Prueba con otro.');
    const coche = {
      id: nuevoId(),
      nombre: texto(b.nombre, 40) || 'Sin nombre',
      autor: texto(b.autor, 30) || 'Anónimo',
      base: texto(diseno.ajustes.base, 20),
      fecha: Date.now(),
      votos: 0,
    };
    const autorId = String(b.autorId ?? '');
    if (/^[A-Za-z0-9_-]{8,64}$/.test(autorId)) coche.perfil = perfilDe(autorId);
    // Remezcla: de qué coche de la galería sale (si sigue existiendo).
    if (b.reto === true) coche.reto = semanaReto(); // participa en el reto de esta semana
    const madre = indice.find((c) => c.id === String(b.origen ?? ''));
    if (madre) coche.origen = { id: madre.id, nombre: madre.nombre, autor: madre.autor };
    // Las imágenes propias (pegatinas) las revisa el moderador antes de que se vean.
    if ((diseno.ajustes.pegatinas ?? []).some((p) => p.tipo === 'imagen' || p.img !== undefined)) {
      coche.oculto = true;
      coche.revision = 'imagen';
    }
    guardar(`coches/${coche.id}.json`, { ...coche, diseno, foto, persona: quien });
    indice.push(coche);
    guardar('indice.json', indice);
    contar('publicados');
    return responder(res, 201, publico(coche));
  }

  if (!valido(id ?? '')) return error(res, 404, 'No existe');
  const meta = indice.find((c) => c.id === id);
  if (!meta) return error(res, 404, 'Ese coche ya no está en la galería');

  if (meta.oculto && !esAdmin(req)) return error(res, 404, 'Ese coche está en revisión');

  if (req.method === 'GET' && partes.length === 3) {
    const c = leer(`coches/${id}.json`, null);
    return c ? responder(res, 200, { ...publico(meta), diseno: c.diseno }) : error(res, 404, 'No existe');
  }

  if (req.method === 'POST' && partes[3] === 'denuncia') {
    const quien = persona(req);
    if (!permitido('denunciar', quien, 20)) return error(res, 429, 'Demasiadas denuncias seguidas');
    denuncias[id] ??= {};
    denuncias[id][quien] = Date.now();
    meta.denuncias = Object.keys(denuncias[id]).length;
    if (meta.denuncias >= LIMITES.denunciasParaOcultar) meta.oculto = true;
    guardar('denuncias.json', denuncias);
    guardar('indice.json', indice);
    return responder(res, 200, { ok: true });
  }

  if (req.method === 'POST' && partes[3] === 'restaurar') {
    if (!esAdmin(req)) return error(res, 403, 'Clave incorrecta');
    meta.oculto = false;
    meta.denuncias = 0;
    delete meta.revision;
    delete denuncias[id];
    guardar('denuncias.json', denuncias);
    guardar('indice.json', indice);
    return responder(res, 200, { restaurado: id });
  }

  if (req.method === 'GET' && partes[3] === 'foto') {
    const c = leer(`coches/${id}.json`, null);
    if (!c) return error(res, 404, 'No existe');
    const img = Buffer.from(c.foto.split(',')[1], 'base64');
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Content-Length': img.length, 'Cache-Control': 'public, max-age=86400', 'X-Content-Type-Options': 'nosniff' });
    return res.end(img);
  }

  if (req.method === 'POST' && partes[3] === 'reaccion') {
    const quien = persona(req);
    if (!permitido('reaccionar', quien, LIMITES.votosPorHora)) return error(res, 429, 'Demasiadas reacciones seguidas');
    const b = await leerCuerpo(req);
    if (!LIMITES.reacciones.includes(b.emoji)) return error(res, 400, 'Reacción no válida');
    reacciones[id] ??= {};
    reacciones[id][b.emoji] ??= {};
    const puesta = !reacciones[id][b.emoji][quien];
    if (puesta) reacciones[id][b.emoji][quien] = Date.now();
    else delete reacciones[id][b.emoji][quien];
    guardar('reacciones.json', reacciones);
    return responder(res, 200, { reacciones: cuentaReacciones(id), puesta });
  }

  if (req.method === 'POST' && partes[3] === 'voto') {
    const quien = persona(req);
    if (!permitido('votar', quien, LIMITES.votosPorHora)) return error(res, 429, 'Demasiados votos seguidos');
    votos[id] ??= {};
    if (votos[id][quien]) return responder(res, 200, { votos: meta.votos, yaVotado: true });
    votos[id][quien] = Date.now();
    meta.votos = Object.keys(votos[id]).length;
    contar('votos');
    guardar('votos.json', votos);
    guardar('indice.json', indice);
    return responder(res, 200, { votos: meta.votos });
  }

  if (req.method === 'DELETE' && partes.length === 3) {
    if (!esAdmin(req)) return error(res, 403, 'Clave incorrecta');
    indice = indice.filter((c) => c.id !== id);
    delete votos[id];
    delete denuncias[id];
    delete reacciones[id];
    guardar('denuncias.json', denuncias);
    guardar('reacciones.json', reacciones);
    fs.rmSync(path.join(COCHES, `${id}.json`), { force: true });
    guardar('indice.json', indice);
    guardar('votos.json', votos);
    return responder(res, 200, { borrado: id });
  }

  return error(res, 405, 'Método no permitido');
}

// Al parar el servicio, guarda los contadores pendientes.
for (const sig of ['SIGTERM', 'SIGINT']) {
  process.on(sig, () => {
    guardar('estadisticas.json', estadisticas);
    guardar('uso.json', uso);
    guardar('errores.json', errores);
    process.exit(0);
  });
}

http.createServer((req, res) => {
  atender(req, res).catch((e) => error(res, e.estado ?? 500, e.estado ? e.message : 'Error del servidor'));
}).listen(PUERTO, '127.0.0.1', () => {
  console.log(`Galería de CookyeCat Cars en http://127.0.0.1:${PUERTO} (datos en ${DATOS})`);
});
