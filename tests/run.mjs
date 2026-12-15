#!/usr/bin/env node
// Pruebas de CookyeCat Cars en un navegador de verdad (sin GPU, sin pantalla).
//
//   npm test           compila, arranca la app y una galería de prueba y
//                      comprueba lo principal. Termina con código 1 si algo falla.
//   npm test -- gato   solo las pruebas cuyo nombre contiene «gato»
//
// La primera vez en un servidor hace falta el navegador de pruebas:
//   npx playwright install --with-deps chromium
// (o tener Google Chrome / Chromium instalado: se usa si está).
//
// Para una prueba nueva: otra llamada a prueba('nombre', async ({ page, app }) => …).
// app(fn) ejecuta fn dentro de la página con la app (window.cookyecat) como argumento.

import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const PUERTO_APP = 4317;
const PUERTO_GALERIA = 18899;
const filtro = process.argv[2]?.toLowerCase() ?? '';

// ---- Mini corredor de pruebas ----

const pruebas = [];
const prueba = (nombre, fn) => pruebas.push({ nombre, fn });
function igual(real, esperado, que) {
  if (JSON.stringify(real) !== JSON.stringify(esperado)) throw new Error(`${que}: esperaba ${JSON.stringify(esperado)} y salió ${JSON.stringify(real)}`);
}
function cierto(v, que) {
  if (!v) throw new Error(que);
}

// ---- Las pruebas ----

prueba('la app arranca con coche y puntos', async ({ app }) => {
  const r = await app((a) => ({ base: a.design.base, puntos: a.handles.group.children.length, bloques: a.car.blocks.length }));
  cierto(r.puntos > 20, `pocos puntos (${r.puntos})`);
  cierto(r.bloques > 3, 'el coche no tiene bloques');
});

prueba('mover un punto, deshacer y rehacer', async ({ app }) => {
  const r = await app((a) => {
    const h = a.handles.group.children.find((x) => x.userData.b.id === 'cabina' && x.userData.k === 2 && x.userData.i === 1);
    a.handles.select(h);
    h.position.y += 1; a.handles.onDrag(); a.changed();
    const dy = () => +(a.car.byId.cabina.verts[1][2].y - a.car.byId.cabina.rest[1][2].y).toFixed(3);
    const movido = dy();
    a.history.undo(); const deshecho = dy();
    a.history.redo(); const rehecho = dy();
    return { movido, deshecho, rehecho };
  });
  cierto(r.movido > 0 && r.movido < 1, `el límite no funciona (${r.movido})`);
  igual(r.deshecho, 0, 'deshacer');
  igual(r.rehecho, r.movido, 'rehacer');
});

prueba('piezas: poner, quitar y zonas', async ({ app }) => {
  const r = await app((a) => {
    a.setSlot('paragolpesDelantero', 'deportivo');
    const oculto = a.car.byId.paragolpesDelantero.hidden;
    a.setSlot('paragolpesDelantero', 'serie');
    a.setSlot('escape', 'doble');
    return { oculto, vuelve: !a.car.byId.paragolpesDelantero.hidden, piezas: a.car.partsGroup.children.map((o) => o.userData.ranura) };
  });
  cierto(r.oculto, 'el paragolpes de serie no se ocultó');
  cierto(r.vuelve, 'el paragolpes de serie no volvió');
  cierto(r.piezas.includes('escape'), 'no se puso el escape');
});

prueba('quitar añadidos y restaurar el original', async ({ app }) => {
  const r = await app((a) => {
    a.setBase('compacto');
    a.setSlot('escape', 'doble');
    a.setSlot('techo', 'baca');
    a.setStickers([{ tipo: 'texto', texto: 'HOLA', color: '#111111', tam: 0.5, giro: 0, espejo: true, ...a.modules.stickers.stickerAt(a.car, 'puerta') }]);
    a.design.color = '#123456';
    a.design.llantas = 'gato';
    a.car.setWheels('gato');
    const h = a.handles.group.children.find((x) => x.userData.b.id === 'cabina' && x.userData.k === 2 && x.userData.i === 1);
    a.handles.select(h); h.position.y += 0.3; a.handles.onDrag(); a.changed();
    const forma = () => +(a.car.byId.cabina.verts[1][2].y - a.car.byId.cabina.rest[1][2].y).toFixed(3);
    a.stripExtras();
    const sin = { piezas: a.car.partsGroup.children.map((o) => o.userData.ranura), pegatinas: a.design.pegatinas.length, color: a.design.color, forma: forma() };
    a.history.undo();
    const deshecho = Object.keys(a.design.piezas).length;
    a.restoreOriginal();
    const orig = { piezas: Object.keys(a.design.piezas).length, color: a.design.color, llantas: a.design.llantas, forma: forma(), base: a.design.base, serie: a.modules.BASES.compacto.color };
    return { sin, deshecho, orig };
  });
  cierto(!r.sin.piezas.includes('escape') && !r.sin.piezas.includes('techo'), 'quedaron piezas añadidas');
  igual(r.sin.pegatinas, 0, 'quedaron pegatinas');
  igual(r.sin.color, '#123456', 'sin añadidos no debe cambiar la pintura');
  cierto(r.sin.forma > 0, 'sin añadidos no debe cambiar la forma');
  cierto(r.deshecho >= 2, 'no se pudo deshacer');
  igual(r.orig.piezas, 0, 'el original lleva piezas');
  igual(r.orig.color, r.orig.serie, 'el original no tiene el color de serie');
  igual(r.orig.forma, 0, 'el original no tiene la forma de serie');
  igual(r.orig.base, 'compacto', 'cambió la base');
});

prueba('todas las bases se construyen', async ({ app }) => {
  const r = await app(async (a) => {
    const malas = [];
    for (const id of Object.keys(a.modules.BASES)) { a.setBase(id); if (!a.car.blocks.length) malas.push(id); }
    return malas;
  });
  igual(r, [], 'bases sin bloques');
});

prueba('todas las piezas se construyen en todas las bases', async ({ app }) => {
  const r = await app((a) => {
    const { BASES, SLOTS, Box3 } = a.modules;
    const malas = [];
    let hechas = 0;
    for (const base of Object.keys(BASES)) {
      a.setBase(base);
      for (const [slot, def] of Object.entries(SLOTS)) {
        if (def.disponible && !def.disponible(a.car)) continue;
        for (const v of Object.keys(def.variantes)) {
          try {
            a.car.setParts({ [slot]: v });
            const obj = a.car.partsGroup.children.find((o) => o.userData.ranura === slot);
            const caja = obj && new Box3().setFromObject(obj);
            const tam = caja && Math.max(...caja.getSize(caja.min.clone()).toArray());
            if (!obj || !Number.isFinite(tam) || tam <= 0 || tam > 12) malas.push(`${base}/${slot}/${v} (${tam})`);
            hechas++;
          } catch (e) {
            malas.push(`${base}/${slot}/${v}: ${e.message}`);
          }
        }
      }
    }
    a.car.setParts({});
    return { malas, hechas };
  });
  igual(r.malas, [], 'piezas que fallan');
  cierto(r.hechas > 1000, `pocas piezas probadas (${r.hechas})`);
});

prueba('🎲 cambia el diseño pero no la base ni la escena', async ({ app }) => {
  const r = await app((a) => {
    a.setBase('suv'); a.design.escenario = 'bosque'; a.applyLook();
    const antes = a.design.color + a.design.llantas;
    let cambia = false;
    for (let i = 0; i < 5 && !cambia; i++) { a.randomize(); cambia = a.design.color + a.design.llantas !== antes; }
    return { base: a.design.base, escenario: a.design.escenario, cambia };
  });
  igual(r.base, 'suv', 'base');
  igual(r.escenario, 'bosque', 'escenario');
  cierto(r.cambia, 'el diseño no cambió');
});

prueba('escenarios y horas del día', async ({ app, errores }) => {
  const r = await app(async (a) => {
    const malos = [];
    for (const k of ['ciudad', 'bosque', 'playa', 'desierto', 'nieve', 'taller', 'circuito', 'noche', 'granja', 'luna', 'aparcamiento', 'gatos']) {
      for (const h of ['auto', 'noche']) {
        a.design.escenario = k; a.design.hora = h; a.applyLook(); a.viewport.render();
        if (!a.viewport.scenery) malos.push(`${k}/${h}`);
      }
    }
    a.design.escenario = 'estudio'; a.design.hora = 'auto'; a.applyLook();
    return { malos, sinEscenario: !a.viewport.scenery };
  });
  igual(r.malos, [], 'escenarios que no salen');
  cierto(r.sinEscenario, 'el estudio no quita el escenario');
  igual(errores(), [], 'errores al dibujar');
});

prueba('un diseño malformado o malicioso no rompe la app', async ({ app, errores }) => {
  const r = await app((a) => {
    const malo = JSON.parse(`{"tipo":"modular","ajustes":{"base":"suv","__proto__":{"roto":1},"color":"red;}","colorTecho":"#123456",
      "piezas":"no-es-objeto","colorPiezas":{"aleron":"url(x)"},"pegatinas":[{"tipo":"imagen"},{"tipo":"huella","p":[0,1,0],"n":[0,1,0]}],"numero":"siete",
      "suspension":1e400,"nombre":{"x":1},"posPiezas":{"techo":{"y":"a","z":0.1}}},
      "forma":{"carroceria":["1",2,3],"cabina":[1,2,3]}}`);
    const ok = a.load(malo);
    a.viewport.render();
    return {
      ok, base: a.design.base, contaminado: ({}).roto !== undefined, color: a.design.color, techo: a.design.colorTecho,
      piezas: typeof a.design.piezas, pegatinas: a.design.pegatinas.length, numero: a.design.numero,
      nombre: typeof a.design.nombre, pos: a.design.posPiezas,
    };
  });
  igual([r.ok, r.base, r.contaminado], [true, 'suv', false], 'carga');
  cierto(r.color !== 'red;}' && r.techo === '#123456', 'colores');
  igual([r.piezas, r.pegatinas, typeof r.numero, r.nombre], ['object', 1, 'number', 'string'], 'tipos (y solo la pegatina bien puesta)');
  igual(r.pos, { techo: { z: 0.1 } }, 'ajuste de piezas');
  igual(errores(), [], 'errores al dibujar');
});

prueba('el escenario no tapa el coche y la noche cambia la luz', async ({ app, errores }) => {
  const r = await app((a) => {
    const v = a.viewport;
    a.design.escenario = 'taller'; a.design.hora = 'auto'; a.applyLook();
    const taller = v.orbit.maxDistance;
    a.design.escenario = 'bosque'; a.applyLook(); v.render();
    const envDia = v.scene.environment, solDia = v.sun.intensity;
    a.design.hora = 'noche'; a.applyLook(); v.render();
    const cambia = v.scene.environment !== envDia && v.sun.intensity < solDia;
    a.design.escenario = 'estudio'; a.design.hora = 'auto'; a.applyLook();
    return { taller, libre: v.orbit.maxDistance, cambia };
  });
  cierto(r.taller < 12, `la cámara sale del taller (${r.taller})`);
  igual(r.libre, 22, 'distancia sin escenario');
  cierto(r.cambia, 'la noche no cambia la luz');
  igual(errores(), [], 'errores al dibujar');
});

prueba('pinturas con dibujo compilan', async ({ app, errores }) => {
  await app((a) => {
    for (const d of ['camuflaje', 'carbono', 'degradado', 'cuadros', 'puntos', 'rayas', 'tigre', 'ninguno']) {
      a.design.dibujo = d; a.applyLook(); a.viewport.render();
    }
  });
  igual(errores(), [], 'errores de shader');
});

prueba('pegatinas de texto y de imagen propia', async ({ app }) => {
  const r = await app(async (a) => {
    a.setStickers([]);
    const c = document.createElement('canvas'); c.width = 300; c.height = 150;
    const g = c.getContext('2d'); g.fillStyle = '#d21f26'; g.fillRect(0, 0, 300, 150);
    const blob = await new Promise((res) => c.toBlob(res));
    const { readImage } = a.modules.stickers;
    const img = await readImage(blob);
    const sitio = a.modules.stickers.stickerAt(a.car, 'puerta');
    a.setStickers([{ tipo: 'texto', texto: 'HOLA', color: '#111111', tam: 0.5, giro: 0, espejo: true, ...sitio },
      { tipo: 'imagen', ...img, color: '#111111', tam: 0.5, giro: 0, espejo: false, ...a.modules.stickers.stickerAt(a.car, 'capo') }]);
    return { asp: img.asp, mallas: a.car.stickerGroup.children[0].children.length, ok: img.img.startsWith('data:image/') };
  });
  igual(r.asp, 2, 'proporción de la imagen');
  cierto(r.ok, 'la imagen no se convirtió');
  igual(r.mallas, 3, 'pegatinas proyectadas (2 de texto + 1 de imagen)');
});

prueba('asimetría: las piezas siguen al lado izquierdo', async ({ app }) => {
  const r = await app((a) => {
    a.setBase('compacto'); a.resetShape(); a.setSlot('retrovisores', 'deportivos');
    const izq = () => {
      const b = new a.modules.Box3().setFromObject(a.car.partsGroup.children.find((o) => o.userData.ranura === 'retrovisores'));
      return +b.min.x.toFixed(3);
    };
    const antes = izq();
    for (const fila of a.car.byId.carroceria.offL) for (const o of fila) o.x = -0.25;
    for (const fila of a.car.byId.cabina.offL) for (const o of fila) o.x = -0.25;
    a.car.update();
    const despues = izq();
    a.car.symmetrize(); a.car.update();
    return { antes, despues, vuelve: izq() };
  });
  cierto(r.despues < r.antes - 0.15, `el retrovisor izquierdo no se movió (${r.antes} → ${r.despues})`);
  igual(r.vuelve, r.antes, 'al igualar los lados vuelve');
});

prueba('postura: ruedas giradas e inclinación', async ({ app }) => {
  const r = await app((a) => {
    a.design.giroRuedas = 20; a.design.inclinacion = 2; a.applyLook();
    const giros = a.car.wheelGroup.children.map((w) => +w.rotation.y.toFixed(2));
    const incl = +a.car.body.rotation.x.toFixed(3);
    a.design.giroRuedas = 0; a.design.inclinacion = 0; a.applyLook();
    return { giradas: giros.filter((g) => g !== 0).length, incl };
  });
  igual(r.giradas, 2, 'ruedas delanteras giradas');
  cierto(r.incl < 0, 'la carrocería no se inclinó');
});

prueba('autoguardado al recargar', async ({ page, app }) => {
  await app((a) => { a.setBase('kart'); a.design.nombre = 'Prueba recarga'; a.changed(); });
  await page.waitForTimeout(900);
  await page.reload();
  await esperarApp(page);
  const r = await app((a) => [a.design.base, a.design.nombre]);
  igual(r, ['kart', 'Prueba recarga'], 'diseño recuperado');
});

prueba('copia de seguridad: guardar y recuperar', async ({ page, app }) => {
  await app((a) => {
    localStorage.removeItem('cookyecatcars:garaje');
    const lib = a.modules.misDisenos;
    lib.save('Uno', a.modules.serialize(a)); lib.save('Dos', a.modules.serialize(a));
  });
  const [dl] = await Promise.all([page.waitForEvent('download'), boton(page, '📦 Copia')]);
  const archivo = path.join(os.tmpdir(), `copia-${Date.now()}.json`);
  await dl.saveAs(archivo);
  await app(() => localStorage.removeItem('cookyecatcars:garaje'));
  const [fc] = await Promise.all([page.waitForEvent('filechooser'), boton(page, '📥 Recuperar')]);
  await fc.setFiles(archivo);
  await page.waitForTimeout(400);
  const nombres = await app((a) => a.modules.misDisenos.list().sort());
  cierto(nombres.includes('Uno') && nombres.includes('Dos'), `no se recuperaron (${nombres})`);
});

prueba('garaje 3D con los diseños guardados', async ({ app }) => {
  const r = await app(async (a) => {
    await a.openGarage();
    const coches = a.garage.group.children.length;
    const activo = a.garage.active;
    a.garage.exit();
    return { coches, activo, vuelve: a.car.group.visible && !a.garage.active };
  });
  cierto(r.activo, 'el garaje no se abrió');
  cierto(r.coches >= 3, `pocos coches en el garaje (${r.coches})`);
  cierto(r.vuelve, 'al salir no vuelve el editor');
});

prueba('exportar GLB y STL', async ({ page }) => {
  for (const que of ['.glb', '.stl']) {
    const [dl] = await Promise.all([page.waitForEvent('download'), boton(page, que)]);
    cierto(dl.suggestedFilename().endsWith(que), `no se descargó el ${que}`);
  }
});

prueba('realidad aumentada: el coche se exporta a USDZ', async ({ app }) => {
  const r = await app(async (a) => {
    const { exportUSDZ } = await a.modules.loadAR();
    const blob = await exportUSDZ(a);
    return { tam: blob.size, visible: a.handles.group.visible === a.design.verPuntos };
  });
  cierto(r.tam > 5000, `USDZ demasiado pequeño (${r.tam} bytes)`);
});

prueba('conducir: entrar y salir', async ({ app }) => {
  const r = await app(async (a) => {
    await a.startDrive();
    const dentro = a.drive.active;
    const d = a.drive;
    d.input.arriba = true;
    for (let i = 0; i < 60; i++) d.step(1 / 30); // dos segundos recto por la recta de meta
    d.input.arriba = false;
    const v = d.speed, x = d.pos.x, z = d.pos.z;
    const hijos = d.track.children.length;
    a.drive.exit();
    return { dentro, fuera: !a.drive.active, v, finito: Number.isFinite(x + z), hijos };
  });
  cierto(r.dentro && r.fuera, 'el modo conducir no entra o no sale');
  cierto(r.v > 8 && r.finito, `el coche no acelera por la pista (${r.v})`);
  cierto(r.hijos > 50, 'el circuito está casi vacío');
});

prueba('galería: publicar, votar, reto e imagen en revisión', async ({ app }) => {
  const r = await app(async (a) => {
    const api = (ruta, o) => fetch(`api/${ruta}`, o).then((x) => x.json());
    const foto = a.viewport.canvas.toDataURL('image/jpeg', 0.5);
    const diseno = a.modules.serialize(a);
    diseno.ajustes.pegatinas = [];
    const pub = (extra) => api('galeria', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ nombre: 'Gatito', autor: 'Pruebas', diseno, foto, ...extra }) });
    const c = await pub({ reto: true });
    const ajena = await fetch(`api/galeria/${c.id}/voto`, { method: 'POST' }).then((x) => x.status); // como desde otra web
    const voto = await api(`galeria/${c.id}/voto`, { method: 'POST', headers: { 'Content-Type': 'application/json' } });
    const reto = await api('reto');
    const delReto = await api(`galeria?reto=${reto.semana}`);
    diseno.ajustes.pegatinas = [{ tipo: 'imagen', img: 'data:image/png;base64,AAAA', asp: 1 }];
    const conImagen = await pub({});
    const lista = await api('galeria');
    // Desde otra «IP», para no gastar los límites del resto de pruebas.
    const otra = { 'X-Real-IP': '10.9.9.9' };
    const json = { ...otra, 'Content-Type': 'application/json' };
    // Diseño roto y foto que no es JPEG: el servidor los rechaza sin fallar.
    const roto = await fetch('api/galeria', { method: 'POST', headers: json, body: JSON.stringify({ diseno: { tipo: 'modular', ajustes: null }, foto }) }).then((x) => x.status);
    const noJpeg = await fetch('api/galeria', { method: 'POST', headers: json, body: JSON.stringify({ diseno, foto: 'data:image/jpeg;base64,PGh0bWw+PHNjcmlwdD4=' }) }).then((x) => x.status);
    // Clave de moderación: tras muchos intentos fallidos, ni la buena entra.
    for (let i = 0; i < 20; i++) await fetch('api/admin', { headers: { ...otra, 'X-Clave': `mala${i}` } });
    const bloqueada = await fetch('api/admin', { headers: { ...otra, 'X-Clave': 'pruebas' } }).then((x) => x.status);
    return { ajena, roto, noJpeg, bloqueada, id: !!c.id, votos: voto.votos, tema: !!reto.tema, participantes: reto.participantes, enReto: delReto.coches.length, revision: conImagen.revision, visibles: lista.coches.map((x) => x.id).includes(conImagen.id) };
  });
  cierto(r.id, 'no se publicó');
  igual(r.votos, 1, 'votos');
  cierto(r.tema, 'el reto no tiene tema');
  igual([r.participantes, r.enReto], [1, 1], 'participantes del reto');
  igual(r.revision, 'imagen', 'la imagen propia no pasó a revisión');
  igual(r.visibles, false, 'un coche con imagen sin revisar se ve en la lista');
  igual([r.ajena, r.roto, r.noJpeg, r.bloqueada], [415, 400, 400, 403], 'voto desde otra web, diseño roto, foto falsa y clave tras fallos');
});

prueba('colores que combinan', async ({ app }) => {
  const r = await app((a) => {
    a.design.color = '#d21f26';
    const b = [...document.querySelectorAll('.lil-gui button')].find((x) => x.textContent.includes('Colores que combinan'));
    b.click(); const uno = a.design.colorVinilo;
    b.click(); const dos = a.design.colorVinilo;
    return { uno, dos, hex: /^#[0-9a-f]{6}$/.test(uno) };
  });
  cierto(r.hex, `color no válido (${r.uno})`);
  cierto(r.uno !== r.dos, 'el segundo toque no cambia de esquema');
});

prueba('piezas con miniaturas', async ({ page, app }) => {
  await app((a) => a.partPicker.open('aleron'));
  await page.waitForFunction(() => document.querySelectorAll('.pp-img img').length >= 3, null, { timeout: 30000 });
  const r = await app((a) => {
    const boton = [...document.querySelectorAll('.pp-grid [data-v]')].find((b) => !['serie', 'ninguna'].includes(b.dataset.v));
    boton.click();
    const puesta = a.design.piezas.aleron;
    a.partPicker.close();
    return { puesta, v: boton.dataset.v };
  });
  igual(r.puesta, r.v, 'la pieza elegida en la cuadrícula');
});

prueba('calidad de imagen', async ({ app }) => {
  const r = await app((a) => {
    a.viewport.setQuality('baja');
    const baja = [a.viewport.renderer.shadowMap.enabled, a.viewport.quality];
    a.viewport.setQuality('alta');
    return { baja, alta: a.viewport.renderer.shadowMap.enabled };
  });
  igual(r.baja, [false, 'baja'], 'calidad baja sin sombras');
  cierto(r.alta, 'calidad alta con sombras');
});

prueba('galería: reacciones, seguir autores, fallos, uso y palabras feas', async ({ app }) => {
  const r = await app(async (a) => {
    const api = (ruta, o = {}) => fetch(`api/${ruta}`, { headers: { 'Content-Type': 'application/json' }, ...o }).then(async (x) => ({ status: x.status, ...(await x.json()) }));
    const foto = a.viewport.canvas.toDataURL('image/jpeg', 0.5);
    const diseno = a.modules.serialize(a); diseno.ajustes.pegatinas = [];
    const pub = (extra) => api('galeria', { method: 'POST', body: JSON.stringify({ diseno, foto, ...extra }) });
    const c1 = await pub({ nombre: 'Uno', autor: 'Ana', autorId: 'autor-prueba-uno-123' });
    const c2 = await pub({ nombre: 'Dos', autor: 'Luis', autorId: 'autor-prueba-dos-456' });
    const feo = await pub({ nombre: 'Coche de m1erda', autor: 'X' });
    const re1 = await api(`galeria/${c1.id}/reaccion`, { method: 'POST', body: JSON.stringify({ emoji: '🔥' }) });
    const re2 = await api(`galeria/${c1.id}/reaccion`, { method: 'POST', body: JSON.stringify({ emoji: '🔥' }) });
    const dos = await api(`galeria?perfil=${c1.perfil},${c2.perfil}`);
    await api('error', { method: 'POST', body: JSON.stringify({ mensaje: 'Fallo de prueba', donde: 'x.js:1:1', version: 't' }) });
    await api('uso', { method: 'POST', body: JSON.stringify({ base: 'kart', piezas: ['aleron:gt'], escenario: 'luna', dibujo: 'tigre' }) });
    await new Promise((res) => setTimeout(res, 50));
    const adm = await fetch('api/admin', { headers: { 'X-Clave': 'pruebas' } }).then((x) => x.json());
    return {
      reaccion: [re1.reacciones['🔥'], re2.reacciones['🔥'] ?? 0], seguir: dos.coches.length, feo: feo.status,
      fallo: adm.errores.some((e) => e.mensaje === 'Fallo de prueba'), uso: adm.uso.bases.some(([k]) => k === 'kart'),
    };
  });
  igual(r.reaccion, [1, 0], 'poner y quitar la reacción');
  igual(r.seguir, 2, 'coches de varios autores');
  igual(r.feo, 400, 'un nombre con palabrota se rechaza');
  cierto(r.fallo, 'el fallo no llegó a la moderación');
  cierto(r.uso, 'el uso no llegó a la moderación');
});

prueba('primer coche guiado', async ({ page }) => {
  const ctx = page.context();
  const p = await ctx.browser().newPage();
  await p.goto(page.url());
  await p.evaluate(() => { localStorage.removeItem('cookyecatcars:guia'); localStorage.removeItem('cookyecatcars:modular'); });
  await p.reload();
  await p.waitForSelector('.wl-card [data-base="kart"]', { timeout: 30000 });
  await p.click('.wl-card [data-base="kart"]');
  await p.click('.wl-card [data-estilo="gato"]');
  await p.click('.wl-card [data-act="next"]');
  await p.click('.wl-card [data-escenario="playa"]');
  await p.fill('.wl-card input', 'Gatito veloz');
  await p.click('.wl-card [data-act="done"]');
  const r = await p.evaluate(() => [window.cookyecat.design.base, window.cookyecat.design.escenario, window.cookyecat.design.nombre, !!document.querySelector('.welcome')]);
  await p.close();
  igual(r, ['kart', 'playa', 'Gatito veloz', false], 'coche de la guía');
});

// ---- Arranque ----

const esperarApp = (page) => page.waitForFunction(() => window.cookyecat?.car && window.cookyecat.modules, null, { timeout: 30000 });

/** Pulsa un botón del panel por su texto. */
const boton = (page, texto) => page.evaluate((t) => {
  const b = [...document.querySelectorAll('.lil-gui button')].find((x) => x.textContent.includes(t));
  if (!b) throw new Error(`No hay botón «${t}»`);
  b.click();
}, texto);

function lanzar(cmd, args, env = {}) {
  const p = spawn(cmd, args, { cwd: RAIZ, env: { ...process.env, ...env }, stdio: ['ignore', 'pipe', 'pipe'] });
  let salida = '';
  p.stdout.on('data', (d) => { salida += d; });
  p.stderr.on('data', (d) => { salida += d; });
  p.salida = () => salida;
  return p;
}

async function esperarPuerto(url, ms = 20000) {
  const fin = Date.now() + ms;
  while (Date.now() < fin) {
    try { await fetch(url); return; } catch { await new Promise((r) => setTimeout(r, 200)); }
  }
  throw new Error(`No responde ${url}`);
}

async function navegador() {
  const { chromium } = await import('playwright');
  const args = ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const rutas = [process.env.CHROME_PATH, undefined, '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/opt/pw-browsers/chromium'];
  let ultimo;
  for (const executablePath of rutas) {
    if (executablePath === null) continue;
    if (executablePath && !fs.existsSync(executablePath)) continue;
    try { return await chromium.launch({ executablePath, args }); } catch (e) { ultimo = e; }
  }
  throw new Error(`No hay navegador para las pruebas. Instálalo con: npx playwright install --with-deps chromium\n${ultimo?.message ?? ''}`);
}

const datos = fs.mkdtempSync(path.join(os.tmpdir(), 'cookyecat-pruebas-'));
const procesos = [
  lanzar(process.execPath, ['server/galeria.mjs'], { GALERIA_PUERTO: PUERTO_GALERIA, GALERIA_DATOS: datos, GALERIA_CLAVE: 'pruebas' }),
  lanzar(process.execPath, [path.join(RAIZ, 'node_modules/vite/bin/vite.js'), 'preview', '--port', PUERTO_APP, '--strictPort'], { GALERIA_PUERTO: PUERTO_GALERIA }),
];
// La galería puede estar escribiendo aún al cerrarse: si la carpeta no se
// deja borrar, se queda en /tmp (no es un fallo de las pruebas).
const cerrar = () => {
  for (const p of procesos) p.kill();
  try { fs.rmSync(datos, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* se queda en /tmp */ }
};
process.on('exit', cerrar);

let fallos = 0;
try {
  await esperarPuerto(`http://127.0.0.1:${PUERTO_GALERIA}/api/semana`);
  await esperarPuerto(`http://127.0.0.1:${PUERTO_APP}/`);
  const browser = await navegador();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, acceptDownloads: true });
  await ctx.addInitScript(() => {
    localStorage.setItem('cookyecatcars:tutorialModular', '1');
    localStorage.setItem('cookyecatcars:guia', '1');
    localStorage.setItem('cookyecatcars:calidad', 'alta');
  });
  const page = await ctx.newPage();
  let errores = [];
  page.on('pageerror', (e) => errores.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await page.goto(`http://127.0.0.1:${PUERTO_APP}/`);
  await esperarApp(page);
  const app = (fn) => page.evaluate(`(${fn})(window.cookyecat)`);
  for (const t of pruebas) {
    if (filtro && !t.nombre.toLowerCase().includes(filtro)) continue;
    errores = [];
    const t0 = Date.now();
    try {
      await t.fn({ page, app, errores: () => errores.slice() });
      console.log(`  ✓ ${t.nombre} (${Date.now() - t0} ms)`);
    } catch (e) {
      fallos++;
      console.log(`  ✗ ${t.nombre}\n      ${e.message.split('\n')[0]}`);
    }
  }
  await browser.close();
} catch (e) {
  fallos++;
  console.log(`✗ No se pudieron hacer las pruebas: ${e.message}`);
  for (const p of procesos) if (p.salida()) console.log(p.salida().slice(-800));
}
console.log(fallos ? `\n${fallos} ${fallos === 1 ? 'prueba falló' : 'pruebas fallaron'}` : '\nTodo bien ✓');
cerrar();
process.exit(fallos ? 1 : 0);
