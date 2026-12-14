import { serialize } from '../io/design.js';
import { renderImage } from '../io/export.js';
import { BASES } from '../bases/index.js';
import { toast } from './Toast.js';

// Galería online: coches publicados por otros, votos y coche de la semana.
// Habla con server/galeria.mjs en la ruta relativa «api/» (junto a la app).
// Si el servidor no está, lo dice y el resto del editor sigue igual.

const API = new URL('api/', document.baseURI).href;
const AUTOR = 'cookyecatcars:autor';

async function api(ruta, opciones = {}) {
  const res = await fetch(API + ruta, {
    ...opciones,
    headers: opciones.body ? { 'Content-Type': 'application/json' } : undefined,
  });
  const datos = await res.json().catch(() => null);
  if (!res.ok) throw new Error(datos?.error ?? `Error ${res.status}`);
  return datos;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Miniatura JPEG del coche en 3/4 (para la galería). */
async function thumbnail(app) {
  const url = renderImage(app, { encuadre: 'tresCuartos', escala: 1 });
  const img = await new Promise((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.src = url; });
  const W = 480, H = 320;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const s = Math.max(W / img.width, H / img.height);
  c.getContext('2d').drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  return c.toDataURL('image/jpeg', 0.82);
}

export class Gallery {
  constructor(app) {
    this.app = app;
    this.orden = 'recientes';
    this.pagina = 0;
    this.votados = new Set(JSON.parse(localStorage.getItem('cookyecatcars:votados') ?? '[]'));
    const el = document.createElement('div');
    el.className = 'gallery';
    el.innerHTML = `
      <div class="gallery-card" role="dialog" aria-modal="true" aria-label="Galería online">
        <header>
          <h2>🌍 Galería online</h2>
          <button type="button" data-act="close" aria-label="Cerrar">✕</button>
        </header>
        <form class="gallery-publish">
          <input name="autor" maxlength="30" placeholder="Tu nombre (opcional)" autocomplete="nickname">
          <button type="submit" class="primary">Publicar mi coche</button>
        </form>
        <div class="gallery-week"></div>
        <nav>
          <button type="button" data-orden="recientes">Recientes</button>
          <button type="button" data-orden="votos">Más votados</button>
        </nav>
        <div class="gallery-grid"></div>
        <div class="gallery-more"><button type="button" data-act="more">Ver más</button></div>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.grid = el.querySelector('.gallery-grid');
    this.week = el.querySelector('.gallery-week');
    this.more = el.querySelector('.gallery-more');
    const form = el.querySelector('form');
    form.autor.value = localStorage.getItem(AUTOR) ?? '';
    form.onsubmit = (e) => { e.preventDefault(); this.publish(form.autor.value, form.querySelector('button')); };
    el.querySelector('[data-act="close"]').onclick = () => this.close();
    el.querySelector('[data-act="more"]').onclick = () => this.load(this.pagina + 1);
    for (const b of el.querySelectorAll('[data-orden]')) b.onclick = () => { this.orden = b.dataset.orden; this.load(0); };
    el.addEventListener('click', (e) => {
      if (e.target === el) return this.close();
      const card = e.target.closest('[data-id]');
      if (!card) return;
      if (e.target.closest('[data-act="vote"]')) this.vote(card.dataset.id, e.target.closest('button'));
      else if (e.target.closest('[data-act="open"]')) this.openCar(card.dataset.id);
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
  }

  get isOpen() {
    return this.el.classList.contains('visible');
  }

  open() {
    this.el.classList.add('visible');
    this.load(0);
    this.loadWeek();
  }

  close() {
    this.el.classList.remove('visible');
  }

  card(c, { semana = false } = {}) {
    const voted = this.votados.has(c.id);
    return `
      <article data-id="${esc(c.id)}" class="${semana ? 'week' : ''}">
        <img src="${API}galeria/${encodeURIComponent(c.id)}/foto" alt="${esc(c.nombre)}" loading="lazy">
        <div class="info">
          <b>${esc(c.nombre)}</b>
          <span>${esc(c.autor)} · ${esc(BASES[c.base]?.nombre ?? c.base)}</span>
        </div>
        <div class="actions">
          <button type="button" data-act="vote" class="${voted ? 'on' : ''}" aria-label="Votar">❤ <i>${c.votos}</i></button>
          <button type="button" data-act="open">Abrir</button>
        </div>
      </article>`;
  }

  async load(pagina) {
    this.pagina = pagina;
    for (const b of this.el.querySelectorAll('[data-orden]')) b.classList.toggle('on', b.dataset.orden === this.orden);
    if (pagina === 0) this.grid.innerHTML = '<p class="msg">Cargando…</p>';
    try {
      const r = await api(`galeria?orden=${this.orden}&pagina=${pagina}`);
      const html = r.coches.map((c) => this.card(c)).join('');
      if (pagina === 0) this.grid.innerHTML = html || '<p class="msg">Todavía no hay coches. ¡Publica el primero!</p>';
      else this.grid.insertAdjacentHTML('beforeend', html);
      this.more.hidden = (pagina + 1) * 24 >= r.total;
    } catch {
      this.grid.innerHTML = '<p class="msg">La galería no está disponible ahora mismo. Tu coche sigue guardado en este navegador.</p>';
      this.more.hidden = true;
    }
  }

  async loadWeek() {
    this.week.innerHTML = '';
    try {
      const c = await api('semana');
      if (c) this.week.innerHTML = `<h3>🏆 Coche de la semana <small>${c.votosSemana} ${c.votosSemana === 1 ? 'voto' : 'votos'} esta semana</small></h3>${this.card(c, { semana: true })}`;
    } catch { /* sin servidor: no se muestra */ }
  }

  async publish(autor, btn) {
    const { app } = this;
    btn.disabled = true;
    try {
      localStorage.setItem(AUTOR, autor);
      const foto = await thumbnail(app);
      const c = await api('galeria', { method: 'POST', body: JSON.stringify({ nombre: app.design.nombre, autor, diseno: serialize(app), foto }) });
      toast(`«${c.nombre}» ya está en la galería`);
      this.orden = 'recientes';
      this.load(0);
    } catch (e) {
      toast(e.message.startsWith('Error') || e.message.includes('fetch') ? 'No se pudo publicar: la galería no responde' : e.message);
    } finally {
      btn.disabled = false;
    }
  }

  async vote(id, btn) {
    if (this.votados.has(id)) { toast('Ya has votado este coche'); return; }
    try {
      const r = await api(`galeria/${encodeURIComponent(id)}/voto`, { method: 'POST' });
      this.votados.add(id);
      localStorage.setItem('cookyecatcars:votados', JSON.stringify([...this.votados]));
      for (const b of this.el.querySelectorAll(`[data-id="${CSS.escape(id)}"] [data-act="vote"]`)) {
        b.classList.add('on');
        b.querySelector('i').textContent = r.votos;
      }
      if (r.yaVotado) toast('Ya habías votado este coche');
    } catch (e) {
      toast(e.message);
    }
  }

  async openCar(id) {
    try {
      const c = await api(`galeria/${encodeURIComponent(id)}`);
      if (this.app.load(c.diseno)) {
        this.app.changed();
        this.close();
        toast(`Abierto «${c.nombre}» de ${c.autor}`);
      } else toast('Ese diseño no se puede abrir');
    } catch (e) {
      toast(e.message);
    }
  }
}
