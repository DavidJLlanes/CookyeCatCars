// Tutorial de bienvenida (solo la primera vez) y lista de atajos.
// Los pasos y atajos llegan como opciones (ver tutorialSteps.js).

export class Tutorial {
  /** Opciones: { steps, shortcuts, key } (clave de localStorage para «ya visto»). */
  constructor({ steps, shortcuts, key }) {
    Object.assign(this, { steps, shortcuts, key });
    const el = document.createElement('div');
    el.className = 'tutorial';
    el.innerHTML = `
      <div class="tutorial-card" role="dialog" aria-modal="true">
        <div class="tutorial-step"></div>
        <h2></h2>
        <p></p>
        <div class="tutorial-actions">
          <button data-act="skip">Saltar</button>
          <span></span>
          <button data-act="prev">Atrás</button>
          <button data-act="next" class="primary">Siguiente</button>
        </div>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.i = 0;
    this.mode = 'tour';
    el.querySelector('[data-act="skip"]').onclick = () => this.close();
    el.querySelector('[data-act="prev"]').onclick = () => this.go(this.i - 1);
    el.querySelector('[data-act="next"]').onclick = () => (this.mode === 'help' || this.i === this.steps.length - 1 ? this.close() : this.go(this.i + 1));
    el.addEventListener('click', (e) => { if (e.target === el) this.close(); });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && el.classList.contains('visible')) this.close(); });
  }

  /** Muestra el tutorial solo si no se ha visto antes. */
  maybeShow() {
    let seen = false;
    try { seen = localStorage.getItem(this.key) === '1'; } catch { /* sin almacenamiento */ }
    if (!seen) this.open();
  }

  open() {
    this.mode = 'tour';
    this.el.classList.add('visible');
    this.go(0);
  }

  /** Ayuda: atajos y opción de repetir el tutorial. */
  openHelp() {
    this.mode = 'help';
    this.el.classList.add('visible');
    const rows = this.shortcuts.map(([k, d]) => `<tr><td><kbd>${k}</kbd></td><td>${d}</td></tr>`).join('');
    this.render('Ayuda', 'Atajos de teclado', `<table class="shortcuts">${rows}</table>
      <p><a href="#" data-act="tour">Ver otra vez el tutorial</a></p>`);
    this.el.querySelector('[data-act="tour"]').onclick = (e) => { e.preventDefault(); this.open(); };
    this.el.querySelector('[data-act="prev"]').style.visibility = 'hidden';
    this.el.querySelector('[data-act="skip"]').style.visibility = 'hidden';
    this.el.querySelector('[data-act="next"]').textContent = 'Cerrar';
  }

  go(i) {
    this.i = Math.max(0, Math.min(this.steps.length - 1, i));
    const s = this.steps[this.i];
    this.render(`${this.i + 1} de ${this.steps.length}`, s.t, s.d);
    this.el.querySelector('[data-act="prev"]').style.visibility = this.i ? 'visible' : 'hidden';
    this.el.querySelector('[data-act="skip"]').style.visibility = 'visible';
    this.el.querySelector('[data-act="next"]').textContent = this.i === this.steps.length - 1 ? 'Empezar' : 'Siguiente';
  }

  render(step, title, html) {
    this.el.querySelector('.tutorial-step').textContent = step;
    this.el.querySelector('h2').textContent = title;
    this.el.querySelector('p').innerHTML = html;
  }

  close() {
    this.el.classList.remove('visible');
    try { localStorage.setItem(this.key, '1'); } catch { /* sin almacenamiento */ }
  }
}
