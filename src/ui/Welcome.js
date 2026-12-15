import { BASES } from '../bases/index.js';
import { PLANTILLAS } from '../car/templates.js';
import { ModularCar } from '../car/Car.js';
import { randomName } from '../car/random.js';
import { ESCENARIOS } from '../scenes/index.js';
import { thumbnail } from '../io/thumbs.js';
import { sound } from '../core/sound.js';

// Primer coche guiado: la primera vez que alguien entra, tres pasos (base,
// estilo, nombre y escenario) y ya tiene un coche bonito. Luego sale el
// tutorial con los consejos. Se carga solo esa primera vez (App.js).
//
// Para cambiar los estilos o escenarios que se ofrecen: ESTILOS y
// ESCENARIOS_GUIA aquí abajo.

import { GUIA_CLAVE as CLAVE } from './welcomeCheck.js';

export const ESTILOS = [
  { id: 'sencillo', icono: '✨', nombre: 'Sencillo' },
  { id: 'azar', icono: '🎲', nombre: 'Sorpréndeme' },
  ...Object.entries(PLANTILLAS).map(([id, p]) => ({ id, icono: p.icono ?? { policia: '🚓', rally: '🏁', taxi: '🚕', bomberos: '🚒', gato: '🐱' }[id] ?? '🎨', nombre: p.nombre, plantilla: true })),
];
export const ESCENARIOS_GUIA = ['estudio', 'ciudad', 'playa', 'bosque', 'noche', 'gatos'];

const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export class Welcome {
  constructor(app, onDone) {
    this.app = app;
    this.onDone = onDone;
    this.paso = 0;
    const el = document.createElement('div');
    el.className = 'welcome';
    document.body.appendChild(el);
    document.body.classList.add('welcoming');
    this.el = el;
    el.addEventListener('click', (e) => this.click(e));
    this.render();
  }

  click(e) {
    const { app } = this;
    const b = e.target.closest('button');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'skip') return this.finish();
    if (act === 'next') { this.paso++; return this.render(); }
    if (act === 'back') { this.paso--; return this.render(); }
    if (act === 'done') {
      const nombre = this.el.querySelector('input')?.value.trim();
      if (nombre) app.design.nombre = nombre.slice(0, 40);
      app.changed();
      return this.finish();
    }
    if (b.dataset.base) {
      app.setBase(b.dataset.base);
      sound.click?.();
      this.paso = 1;
      return this.render();
    }
    if (b.dataset.estilo) {
      const id = b.dataset.estilo;
      if (id === 'azar') app.randomize();
      else if (id !== 'sencillo') app.applyTemplate(id);
      this.el.querySelectorAll('[data-estilo]').forEach((x) => x.classList.toggle('on', x === b));
      return;
    }
    if (b.dataset.escenario) {
      app.design.escenario = b.dataset.escenario;
      if (ESCENARIOS[b.dataset.escenario].entorno) app.design.entorno = ESCENARIOS[b.dataset.escenario].entorno;
      app.applyLook();
      this.el.querySelectorAll('[data-escenario]').forEach((x) => x.classList.toggle('on', x === b));
    }
  }

  render() {
    const pasos = ['Elige tu coche', 'Elige un estilo', 'Ponle nombre'];
    const puntos = pasos.map((_, i) => `<i class="${i === this.paso ? 'on' : ''}"></i>`).join('');
    let cuerpo = '';
    if (this.paso === 0) {
      cuerpo = `<p>¡Hola! Vamos a hacer tu primer coche. Luego podrás cambiarlo todo.</p>
        <div class="wl-grid">${Object.entries(BASES).map(([id, b]) => `
          <button type="button" data-base="${id}"><span class="wl-img" data-thumb="${id}"></span>${esc(b.nombre)}</button>`).join('')}</div>`;
    } else if (this.paso === 1) {
      cuerpo = `<p>Un punto de partida. Míralo detrás y prueba otros.</p>
        <div class="wl-chips">${ESTILOS.map((s) => `<button type="button" data-estilo="${s.id}">${s.icono} ${esc(s.nombre)}</button>`).join('')}</div>`;
    } else {
      cuerpo = `<p>¿Cómo se llama? ¿Y dónde lo ponemos?</p>
        <input type="text" maxlength="40" value="${esc(!this.app.design.nombre || this.app.design.nombre === this.app.defaults.nombre ? randomName() : this.app.design.nombre)}" aria-label="Nombre del coche">
        <div class="wl-chips">${ESCENARIOS_GUIA.map((k) => `<button type="button" data-escenario="${k}" class="${this.app.design.escenario === k ? 'on' : ''}">${esc(ESCENARIOS[k].nombre.replace(' (sin escenario)', ''))}</button>`).join('')}</div>`;
    }
    this.el.innerHTML = `
      <div class="wl-card ${this.paso ? 'small' : ''}" role="dialog" aria-label="Tu primer coche">
        <header><b>${pasos[this.paso]}</b><span class="wl-dots">${puntos}</span><button type="button" data-act="skip" class="link">Saltar</button></header>
        ${cuerpo}
        <footer>
          ${this.paso ? '<button type="button" data-act="back">← Atrás</button>' : '<span></span>'}
          ${this.paso === 1 ? '<button type="button" data-act="next" class="primary">Siguiente →</button>' : ''}
          ${this.paso === 2 ? '<button type="button" data-act="done" class="primary">¡Listo! 🎉</button>' : ''}
        </footer>
      </div>`;
    if (this.paso === 0) this.fillThumbs();
  }

  /** Miniatura de cada base, poco a poco, con los colores de ahora. */
  fillThumbs() {
    const { app } = this;
    const spans = [...this.el.querySelectorAll('[data-thumb]')];
    const next = () => {
      const span = spans.shift();
      if (!span || this.paso !== 0 || !span.isConnected) return;
      const b = BASES[span.dataset.thumb];
      const car = new ModularCar(b, app.materials, { llantas: b.llantas, neumaticos: b.neumaticos });
      span.innerHTML = `<img src="${thumbnail(car.group, { size: 120, dir: [1, 0.5, 1.15] })}" alt="">`;
      car.dispose();
      setTimeout(next, 0);
    };
    setTimeout(next, 50);
  }

  finish() {
    try { localStorage.setItem(CLAVE, '1'); } catch { /* sin almacenamiento */ }
    this.el.remove();
    document.body.classList.remove('welcoming');
    this.onDone?.();
  }
}
