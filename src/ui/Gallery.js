import { serialize } from '../io/design.js';
import { renderImage } from '../io/export.js';
import { BASES } from '../bases/index.js';
import { toast } from './Toast.js';
import { sound } from '../core/sound.js';
import { copyToClipboard } from '../io/share.js';

// Galería online: coches publicados por otros, votos y coche de la semana.
// Habla con server/galeria.mjs en la ruta relativa «api/» (junto a la app).
// Si el servidor no está, lo dice y el resto del editor sigue igual.

const API = new URL('api/', document.baseURI).href;
const AUTOR = 'cookyecatcars:autor';
const CLAVE = 'cookyecatcars:clave'; // moderación (solo en esta sesión)

/**
 * Identidad de autor sin cuentas: un código secreto guardado en este
 * navegador. La galería publica solo su resumen (perfil), que agrupa tus
 * coches sin que nadie pueda publicar en tu nombre sin el código.
 */
function autorId() {
  let id = localStorage.getItem('cookyecatcars:autorId');
  if (!id) {
    const b = crypto.getRandomValues(new Uint8Array(18));
    id = btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    localStorage.setItem('cookyecatcars:autorId', id);
  }
  return id;
}

/** Mi perfil público (el mismo cálculo que hace el servidor). */
async function miPerfil() {
  const guardado = localStorage.getItem('cookyecatcars:perfil');
  if (guardado) return guardado;
  if (!crypto.subtle) return null;
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`perfil:${autorId()}`));
  const hex = [...new Uint8Array(h)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 12);
  localStorage.setItem('cookyecatcars:perfil', hex);
  return hex;
}

/** Enlace para compartir un coche: página con vista previa que abre la app. */
export const carLink = (id) => `${API}coche/${encodeURIComponent(id)}`;

async function api(ruta, opciones = {}) {
  const headers = {};
  // El servidor solo acepta cambios (votar, publicar…) que vengan como JSON desde la app.
  if (opciones.body || (opciones.method && opciones.method !== 'GET')) headers['Content-Type'] = 'application/json';
  if (opciones.clave) headers['X-Clave'] = opciones.clave;
  const res = await fetch(API + ruta, { ...opciones, headers });
  const datos = await res.json().catch(() => null);
  if (!res.ok) throw new Error(datos?.error ?? `Error ${res.status}`);
  return datos;
}

/** Reacciones que se pueden poner (las mismas que acepta el servidor). */
export const REACCIONES = ['😻', '🔥', '😂', '🤩'];

// Autores que sigues: { perfil: { nombre, visto (fecha del último coche visto) } }
const SIGUIENDO = 'cookyecatcars:siguiendo';
const siguiendo = () => { try { return JSON.parse(localStorage.getItem(SIGUIENDO)) ?? {}; } catch { return {}; } };
const guardarSiguiendo = (o) => localStorage.setItem(SIGUIENDO, JSON.stringify(o));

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
          <label class="gallery-join" hidden><input type="checkbox" name="reto"> Participar en el reto</label>
        </form>
        <div class="gallery-reto" hidden></div>
        <div class="gallery-week"></div>
        <nav>
          <button type="button" data-orden="recientes">Recientes</button>
          <button type="button" data-orden="votos">Más votados</button>
          <button type="button" data-act="mine">Mis coches</button>
          <button type="button" data-act="following">Siguiendo <i class="badge" hidden></i></button>
          <input type="search" class="gallery-q" placeholder="Buscar por nombre o autor" maxlength="40">
          <select class="gallery-base" aria-label="Filtrar por base"><option value="">Todas las bases</option>${Object.entries(BASES).map(([k, b]) => `<option value="${k}">${esc(b.nombre)}</option>`).join('')}</select>
        </nav>
        <div class="gallery-filter" hidden></div>
        <div class="gallery-grid"></div>
        <div class="gallery-more"><button type="button" data-act="more">Ver más</button></div>
        <footer><button type="button" class="link" data-act="admin">Moderar</button></footer>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.grid = el.querySelector('.gallery-grid');
    this.week = el.querySelector('.gallery-week');
    this.more = el.querySelector('.gallery-more');
    this.filtro = { q: '', base: '', perfil: '', autor: '', reto: null };
    this.retoEl = el.querySelector('.gallery-reto');
    this.retoEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-reto]');
      if (b) { this.filtro.perfil = ''; this.showChallenge(Number(b.dataset.reto)); }
    });
    this.filterEl = el.querySelector('.gallery-filter');
    let t = null;
    el.querySelector('.gallery-q').addEventListener('input', (e) => {
      clearTimeout(t);
      t = setTimeout(() => { this.filtro.q = e.target.value.trim(); this.load(0); }, 300);
    });
    el.querySelector('.gallery-base').addEventListener('change', (e) => { this.filtro.base = e.target.value; this.load(0); });
    el.querySelector('[data-act="mine"]').onclick = async () => {
      const perfil = await miPerfil();
      if (!perfil) return toast('Publica un coche primero');
      this.showProfile(perfil, 'ti');
    };
    // «Ver todos» quita los filtros de autor y de reto.
    this.filterEl.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.follow) return this.toggleFollow(b.dataset.follow, b.dataset.nombre);
      this.filtro.reto = null; this.showProfile('', '');
    });
    el.querySelector('[data-act="following"]').onclick = () => this.showFollowing();
    const form = el.querySelector('form');
    form.autor.value = localStorage.getItem(AUTOR) ?? '';
    form.onsubmit = (e) => { e.preventDefault(); this.publish(form.autor.value, form.querySelector('button')); };
    el.querySelector('[data-act="close"]').onclick = () => this.close();
    el.querySelector('[data-act="more"]').onclick = () => (this.admin ? null : this.load(this.pagina + 1));
    el.querySelector('[data-act="admin"]').onclick = () => this.openAdmin();
    for (const b of el.querySelectorAll('[data-orden]')) b.onclick = () => { this.orden = b.dataset.orden; this.load(0); };
    el.addEventListener('click', (e) => {
      if (e.target === el) return this.close();
      const card = e.target.closest('[data-id]');
      if (!card) return;
      const act = e.target.closest('[data-act]')?.dataset.act;
      const id = card.dataset.id;
      if (act === 'vote') this.vote(id);
      else if (act === 'open') this.openCar(id);
      else if (act === 'share') this.share(id, card.querySelector('b')?.textContent);
      else if (act === 'report') this.report(id);
      else if (act === 'react') this.react(id, e.target.closest('button'));
      else if (act === 'author') this.showProfile(e.target.closest('[data-perfil]').dataset.perfil, e.target.closest('[data-perfil]').textContent);
      else if (act === 'del') {
        // Borrar pide un segundo toque (sin diálogos del navegador).
        const b = e.target.closest('button');
        if (b.dataset.confirm) this.moderate(id, 'DELETE', '');
        else { b.dataset.confirm = '1'; b.textContent = '¿Seguro? Toca otra vez'; }
      }
      else if (act === 'restore') this.moderate(id, 'POST', '/restaurar');
    });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.isOpen) this.close(); });
    // Enlace compartido de un coche de la galería (#g=id): se abre directamente.
    const m = location.hash.match(/^#g=([A-Za-z0-9_-]{6,16})$/);
    if (m) {
      history.replaceState(null, '', location.pathname + location.search);
      this.openCar(m[1]);
    }
  }

  get isOpen() {
    return this.el.classList.contains('visible');
  }

  open() {
    this.admin = false;
    this.el.classList.remove('admin');
    this.el.classList.add('visible');
    this.load(0);
    this.loadWeek();
    this.loadChallenge();
    this.checkFollowing();
  }

  /** Pone o quita una reacción (😻🔥😂🤩) de un coche. */
  async react(id, btn) {
    try {
      const r = await api(`galeria/${encodeURIComponent(id)}/reaccion`, { method: 'POST', body: JSON.stringify({ emoji: btn.dataset.emoji }) });
      // Se recuerda en el dispositivo cuáles puso uno, para marcarlas.
      const mias = JSON.parse(localStorage.getItem('cookyecatcars:reacciones') ?? '{}');
      if (r.puesta) mias[`${id}${btn.dataset.emoji}`] = 1; else delete mias[`${id}${btn.dataset.emoji}`];
      localStorage.setItem('cookyecatcars:reacciones', JSON.stringify(mias));
      for (const card of this.el.querySelectorAll(`[data-id="${CSS.escape(id)}"]`)) {
        card.querySelector('.reacts').outerHTML = this.reacts({ id, reacciones: r.reacciones });
      }
      if (r.puesta) sound.vote();
    } catch (e) {
      toast(e.message);
    }
  }

  reacts(c) {
    const mias = JSON.parse(localStorage.getItem('cookyecatcars:reacciones') ?? '{}');
    return `<div class="reacts">${REACCIONES.map((e) => {
      const n = c.reacciones?.[e] ?? 0;
      return `<button type="button" data-act="react" data-emoji="${e}" class="${mias[`${c.id}${e}`] ? 'on' : ''}">${e}${n ? ` <i>${n}</i>` : ''}</button>`;
    }).join('')}</div>`;
  }

  /** Seguir o dejar de seguir a un autor. */
  toggleFollow(perfil, nombre) {
    const s = siguiendo();
    if (s[perfil]) { delete s[perfil]; toast(`Ya no sigues a ${nombre}`); }
    else { s[perfil] = { nombre, visto: Date.now() }; toast(`Sigues a ${nombre}: verás sus coches nuevos en «Siguiendo»`); }
    guardarSiguiendo(s);
    this.showProfile(perfil, nombre);
    this.checkFollowing();
  }

  /** Cuántos coches nuevos hay de los autores que sigues (sale en el botón). */
  async checkFollowing() {
    const s = siguiendo();
    const perfiles = Object.keys(s);
    const badge = this.el.querySelector('[data-act="following"] .badge');
    badge.hidden = true;
    if (!perfiles.length) return;
    try {
      const r = await api(`galeria?${new URLSearchParams({ orden: 'recientes', perfil: perfiles.join(',') })}`);
      const nuevos = r.coches.filter((c) => c.fecha > (s[c.perfil]?.visto ?? 0)).length;
      badge.textContent = nuevos;
      badge.hidden = !nuevos;
    } catch { /* sin servidor */ }
  }

  /** Coches de los autores que sigues. */
  showFollowing() {
    const s = siguiendo();
    const perfiles = Object.keys(s);
    if (!perfiles.length) return toast('Abre el perfil de un autor (toca su nombre) y pulsa «Seguir»');
    this.filtro.reto = null;
    this.filtro.perfil = perfiles.join(',');
    this.orden = 'recientes';
    this.filterEl.hidden = false;
    this.filterEl.innerHTML = `Coches de quien sigues (${perfiles.length}) <button type="button" aria-label="Quitar filtro">✕ Ver todos</button>`;
    this.load(0);
    for (const p of perfiles) s[p].visto = Date.now();
    guardarSiguiendo(s);
    this.el.querySelector('[data-act="following"] .badge').hidden = true;
  }

  /** Reto de la semana (y el ganador del anterior). Sin servidor no se muestra. */
  async loadChallenge() {
    const join = this.el.querySelector('.gallery-join');
    try {
      const r = await api('reto');
      this.reto = r;
      const dias = Math.max(0, Math.ceil((r.termina - Date.now()) / 86400000));
      this.retoEl.innerHTML = `
        <h3>🎯 Reto de la semana: «${esc(r.tema)}»</h3>
        <p>${esc(r.texto)} Quedan ${dias} ${dias === 1 ? 'día' : 'días'} · ${r.participantes} ${r.participantes === 1 ? 'participante' : 'participantes'}.
          <button type="button" class="link" data-reto="${r.semana}">Ver participantes</button></p>
        ${r.ganador ? `<p class="win">🥇 Ganó «${esc(r.ganador.tema)}»: <b>${esc(r.ganador.nombre)}</b> de ${esc(r.ganador.autor)} (${r.ganador.votos} votos)
          <button type="button" class="link" data-reto="${r.semana - 1}">Ver el reto anterior</button></p>` : ''}`;
      this.retoEl.hidden = false;
      join.hidden = false;
    } catch {
      this.retoEl.hidden = true;
      join.hidden = true;
    }
  }

  /** Enseña los coches de un reto, por votos (null quita el filtro). */
  showChallenge(semana) {
    this.filtro.reto = semana;
    if (semana !== null) this.orden = 'votos';
    this.filterEl.hidden = semana === null;
    this.filterEl.innerHTML = semana === null ? '' : `Coches del reto${semana === this.reto?.semana ? ' de esta semana' : ' anterior'} <button type="button" aria-label="Quitar filtro">✕ Ver todos</button>`;
    this.load(0);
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
          <span>${c.perfil ? `<button type="button" class="link author" data-act="author" data-perfil="${esc(c.perfil)}">${esc(c.autor)}</button>` : esc(c.autor)} · ${esc(BASES[c.base]?.nombre ?? c.base)}</span>
          ${c.reto !== undefined && c.reto === this.reto?.semana ? `<span class="remix">🎯 En el reto de la semana</span>` : ''}
          ${c.origen ? `<span class="remix">🔁 Remezcla de «${esc(c.origen.nombre)}» (${esc(c.origen.autor)})</span>` : ''}
          ${this.admin ? `<span class="mod">${c.revision ? '🖼 Imagen por revisar · ' : c.oculto ? '🚫 Oculto · ' : ''}⚑ ${c.denuncias ?? 0} denuncias</span>` : ''}
        </div>
        ${this.admin ? '' : this.reacts(c)}
        <div class="actions">
          ${this.admin
            ? `<button type="button" data-act="restore">Mostrar</button><button type="button" data-act="del" class="danger">Borrar</button>`
            : `<button type="button" data-act="vote" class="${voted ? 'on' : ''}" aria-label="Votar">❤ <i>${c.votos}</i></button>
          <button type="button" data-act="share" aria-label="Compartir enlace">🔗</button>
          <button type="button" data-act="open">Abrir y remezclar</button>
          <button type="button" data-act="report" class="small" aria-label="Denunciar" title="Denunciar">⚑</button>`}
        </div>
      </article>`;
  }

  async load(pagina) {
    this.pagina = pagina;
    for (const b of this.el.querySelectorAll('[data-orden]')) b.classList.toggle('on', b.dataset.orden === this.orden);
    if (pagina === 0) this.grid.innerHTML = '<p class="msg">Cargando…</p>';
    try {
      const f = this.filtro;
      const qs = new URLSearchParams({ orden: this.orden, pagina });
      if (f.q) qs.set('q', f.q);
      if (f.base) qs.set('base', f.base);
      if (f.perfil) qs.set('perfil', f.perfil);
      if (f.reto !== null) qs.set('reto', f.reto);
      const r = await api(`galeria?${qs}`);
      const html = r.coches.map((c) => this.card(c)).join('');
      const filtrando = f.q || f.base || f.perfil || f.reto !== null;
      if (pagina === 0) this.grid.innerHTML = html || `<p class="msg">${filtrando ? 'No hay coches con ese filtro.' : 'Todavía no hay coches. ¡Publica el primero!'}</p>`;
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
      const reto = this.el.querySelector('.gallery-join input')?.checked && !this.el.querySelector('.gallery-join').hidden;
      const c = await api('galeria', { method: 'POST', body: JSON.stringify({ nombre: app.design.nombre, autor, autorId: autorId(), diseno: serialize(app), foto, origen: app.design.origen?.id, reto }) });
      if (c.perfil) localStorage.setItem('cookyecatcars:perfil', c.perfil);
      sound.vote();
      toast(c.revision ? `«${c.nombre}» se verá cuando el moderador revise la imagen` : `«${c.nombre}» ya está en la galería`);
      this.orden = 'recientes';
      this.load(0);
    } catch (e) {
      toast(e.message.startsWith('Error') || e.message.includes('fetch') ? 'No se pudo publicar: la galería no responde' : e.message);
    } finally {
      btn.disabled = false;
    }
  }

  async vote(id) {
    if (this.votados.has(id)) { toast('Ya has votado este coche'); return; }
    try {
      const r = await api(`galeria/${encodeURIComponent(id)}/voto`, { method: 'POST' });
      this.votados.add(id);
      sound.vote();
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
        // Si se vuelve a publicar, sale como remezcla de este.
        this.app.design.origen = { id: c.id, nombre: c.nombre, autor: c.autor };
        this.app.changed();
        this.close();
        toast(`Abierto «${c.nombre}» de ${c.autor}: cámbialo y publícalo como remezcla`, 4000);
      } else toast('Ese diseño no se puede abrir');
    } catch (e) {
      toast(e.message);
    }
  }

  /** Filtra por autor ('' quita el filtro). */
  showProfile(perfil, nombre) {
    this.filtro.perfil = perfil;
    this.filterEl.hidden = !perfil;
    const sigo = !!siguiendo()[perfil];
    this.filterEl.innerHTML = perfil ? `Coches de <b>${esc(nombre)}</b>
      <button type="button" data-follow="${esc(perfil)}" data-nombre="${esc(nombre)}" class="${sigo ? '' : 'primary'}">${sigo ? '✓ Siguiendo' : '+ Seguir'}</button>
      <button type="button" aria-label="Quitar filtro">✕ Ver todos</button>` : '';
    this.load(0);
  }

  /** Copia el enlace del coche (o abre el menú de compartir del móvil). */
  async share(id, nombre) {
    const url = carLink(id);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: `${nombre} · CookyeCat Cars`, url }); return; } catch { /* cancelado */ }
    }
    toast((await copyToClipboard(url)) ? 'Enlace copiado: al pegarlo sale la foto del coche' : url, 4000);
  }

  async report(id) {
    try {
      await api(`galeria/${encodeURIComponent(id)}/denuncia`, { method: 'POST' });
      toast('Gracias: lo revisaremos. Con varias denuncias se oculta solo.');
    } catch (e) {
      toast(e.message);
    }
  }

  // ---- Moderación: lista completa con denuncias, ocultar y borrar ----

  async openAdmin() {
    const clave = sessionStorage.getItem(CLAVE);
    if (!clave) {
      this.grid.innerHTML = `<form class="gallery-key"><input type="password" name="k" placeholder="Clave de moderación" autocomplete="current-password"><button class="primary">Entrar</button></form>`;
      this.more.hidden = true;
      const f = this.grid.querySelector('form');
      f.k.focus();
      f.onsubmit = (e) => { e.preventDefault(); sessionStorage.setItem(CLAVE, f.k.value); this.openAdmin(); };
      return;
    }
    try {
      const r = await api('admin', { clave });
      this.admin = true;
      this.el.classList.add('admin');
      const t = r.totales ?? {};
      const filas = (r.semanas ?? []).map((w) => `<tr><td>${esc(w.semana)}</td><td>${w.visitas}</td><td>${w.publicados}</td><td>${w.votos}</td></tr>`).join('');
      this.week.innerHTML = `<h3>🛡 Moderación</h3>
        <p class="gallery-totals">${t.coches ?? 0} coches · ${t.ocultos ?? 0} ocultos · ${t.votos ?? 0} votos</p>
        ${filas ? `<table class="gallery-stats"><tr><th>Semana del</th><th>Visitas</th><th>Publicados</th><th>Votos</th></tr>${filas}</table>` : ''}
        ${this.adminUso(r.uso)}
        ${this.adminErrores(r.errores)}
        <h3>Coches <small>primero los que esperan revisión, luego por denuncias</small></h3>`;
      this.grid.innerHTML = r.coches.map((c) => this.card(c)).join('') || '<p class="msg">No hay coches.</p>';
      this.more.hidden = true;
    } catch (e) {
      sessionStorage.removeItem(CLAVE);
      toast(e.message);
      this.grid.innerHTML = '';
    }
  }

  /** Lo más usado: bases, piezas, escenarios y dibujos. */
  adminUso(uso) {
    if (!uso) return '';
    const lista = (titulo, filas) => (filas?.length ? `<div><b>${titulo}</b><ol>${filas.map(([k, n]) => `<li>${esc(k)} <small>${n}</small></li>`).join('')}</ol></div>` : '');
    const html = lista('Bases', uso.bases) + lista('Piezas', uso.piezas) + lista('Escenarios', uso.escenarios) + lista('Dibujos', uso.dibujos);
    return html ? `<h3>📊 Lo más usado</h3><div class="gallery-uso">${html}</div>` : '';
  }

  /** Fallos de la app que han llegado de los dispositivos. */
  adminErrores(errores) {
    if (!errores?.length) return '<h3>🐞 Fallos de la app <small>ninguno</small></h3>';
    const fecha = (t) => new Date(t).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' });
    return `<h3>🐞 Fallos de la app <small>los últimos ${errores.length}</small></h3>
      <table class="gallery-stats gallery-errors"><tr><th>Fallo</th><th>Veces</th><th>Último</th></tr>
      ${errores.map((e) => `<tr><td><b>${esc(e.mensaje)}</b><br><small>${esc(e.donde)} · ${esc(e.version)} · ${esc(e.navegador)}</small></td><td>${e.veces}</td><td>${fecha(e.ultima)}</td></tr>`).join('')}</table>`;
  }

  async moderate(id, method, sufijo) {
    try {
      await api(`galeria/${encodeURIComponent(id)}${sufijo}`, { method, clave: sessionStorage.getItem(CLAVE) });
      toast(method === 'DELETE' ? 'Coche borrado' : 'Coche visible otra vez');
      this.openAdmin();
    } catch (e) {
      toast(e.message);
    }
  }
}
