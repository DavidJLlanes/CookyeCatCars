import { renderImage } from './export.js';
import { slug } from './files.js';
import { saveImage } from './saveImage.js';
import { cardStats, rarity, baseName } from '../car/stats.js';

// Tarjeta de coleccionista: cromo PNG con la foto del coche, su nombre, la
// base, la rareza y sus estadísticas de juguete (car/stats.js).

const W = 750, H = 1050;
const LABELS = { velocidad: 'Velocidad', todoterreno: 'Todoterreno', estilo: 'Estilo', gatitud: 'Gatitud' };

const loadImage = (url) => new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.src = url; });

/** Número de serie estable para el mismo diseño. */
function serial(design) {
  let h = 2166136261;
  for (const c of JSON.stringify([design.base, design.color, design.piezas, design.nombre])) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return String((h >>> 0) % 10000).padStart(4, '0');
}

function rounded(g, x, y, w, h, r) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
}

export async function collectorCard(app, { descargar = true } = {}) {
  const d = app.design;
  const stats = cardStats(d);
  const rare = rarity(stats);
  const photo = await loadImage(renderImage(app, { encuadre: 'tresCuartos', transparente: true, escala: 1.5 }));

  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d');
  // Marco con el color de la rareza.
  const frame = g.createLinearGradient(0, 0, W, H);
  frame.addColorStop(0, rare.colores[0]); frame.addColorStop(1, rare.colores[1]);
  g.fillStyle = frame; rounded(g, 0, 0, W, H, 36); g.fill();
  g.fillStyle = '#1c1f24'; rounded(g, 22, 22, W - 44, H - 44, 24); g.fill();

  // Cabecera: nombre y número.
  g.fillStyle = '#f4f4f0'; g.textBaseline = 'middle';
  let size = 52;
  g.font = `800 ${size}px system-ui, sans-serif`;
  const name = d.nombre || 'Mi coche';
  while (g.measureText(name).width > W - 220 && size > 26) { size -= 2; g.font = `800 ${size}px system-ui, sans-serif`; }
  g.fillText(name, 52, 82);
  g.textAlign = 'right'; g.fillStyle = rare.colores[0]; g.font = '700 26px system-ui, sans-serif';
  g.fillText(`#${serial(d)}`, W - 52, 82);
  g.textAlign = 'left';

  // Foto sobre un degradado del color del coche.
  const px = 52, py = 128, pw = W - 104, ph = 470;
  const bg = g.createRadialGradient(W / 2, py + ph * 0.55, 30, W / 2, py + ph / 2, ph);
  bg.addColorStop(0, '#f4f4f0'); bg.addColorStop(1, d.color);
  g.save(); rounded(g, px, py, pw, ph, 18); g.clip();
  g.fillStyle = bg; g.fillRect(px, py, pw, ph);
  const s = Math.max(pw / photo.width, ph / photo.height) * 1.05;
  g.drawImage(photo, px + (pw - photo.width * s) / 2, py + (ph - photo.height * s) / 2, photo.width * s, photo.height * s);
  g.restore();

  // Base y rareza.
  g.font = '600 26px system-ui, sans-serif'; g.fillStyle = '#c9ccd1';
  g.fillText(baseName(d.base), 52, 640);
  g.textAlign = 'right'; g.fillStyle = rare.colores[0]; g.font = '800 26px system-ui, sans-serif';
  g.fillText(`★ ${rare.nombre.toUpperCase()}`, W - 52, 640);
  g.textAlign = 'left';

  // Barras de estadísticas.
  let y = 700;
  for (const [k, label] of Object.entries(LABELS)) {
    g.fillStyle = '#f4f4f0'; g.font = '700 28px system-ui, sans-serif';
    g.fillText(label, 52, y);
    g.textAlign = 'right'; g.fillText(String(stats[k]), W - 52, y); g.textAlign = 'left';
    g.fillStyle = '#33373e'; rounded(g, 52, y + 22, W - 104, 16, 8); g.fill();
    const bar = g.createLinearGradient(52, 0, W - 52, 0);
    bar.addColorStop(0, rare.colores[1]); bar.addColorStop(1, rare.colores[0]);
    g.fillStyle = bar; rounded(g, 52, y + 22, ((W - 104) * stats[k]) / 100, 16, 8); g.fill();
    y += 78;
  }
  g.fillStyle = '#6f7680'; g.font = '600 22px system-ui, sans-serif'; g.textAlign = 'center';
  g.fillText('🐾 CookyeCat Cars', W / 2, H - 52);

  const url = c.toDataURL('image/png');
  if (descargar) await saveImage(url, `tarjeta-${slug(name)}.png`, { titulo: name, aviso: `🃏 Tarjeta ${rare.nombre.toLowerCase()} guardada` });
  return { url, stats, rareza: rare.nombre };
}
