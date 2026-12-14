// Tutorial de bienvenida (solo la primera vez) y lista de atajos.
// Para cambiar los pasos, edita STEPS.

const KEY = 'cookyecatcars:tutorialVisto';

const STEPS = [
  { t: 'Bienvenido a CookyeCat Cars', d: 'Diseña tu coche partiendo de una base: deforma la carrocería, añade piezas, píntalo, decóralo y saca un render final.' },
  { t: 'Elige la base', d: 'En el panel, sección <b>Coche</b>, elige entre ocho bases: compacto, berlina, familiar, coupé, deportivo, monovolumen, SUV y pickup.' },
  { t: 'Deforma con los puntos azules', d: 'Toca o haz clic en un punto azul y arrastra sus flechas. Con <b>Simetría</b>, el otro lado se mueve en espejo.' },
  { t: 'Esculpe a mano', d: 'Activa el <b>pincel</b> 🖌 y arrastra sobre la carrocería para sacar, hundir, suavizar o aplanar.' },
  { t: 'Piezas y vinilos', d: 'Añade alerones, faldones, tomas de aire… y vinilos como franjas, dorsales o tu propia imagen.' },
  { t: 'Guarda y comparte', d: 'Todo se guarda solo. En <b>Guardar y compartir</b> tienes Mis diseños, enlace para compartir y exportar a 3D. En <b>Imagen y render</b>, el render final.' },
];

const SHORTCUTS = [
  ['Ctrl+Z / Ctrl+Y', 'Deshacer / rehacer'],
  ['1 – 6', 'Vistas de cámara'],
  ['B', 'Pincel de escultura'],
  ['[ / ]', 'Tamaño del pincel'],
  ['W / E / R', 'Mover / girar / escalar pieza'],
  ['Supr', 'Eliminar pieza o vinilo'],
  ['Esc', 'Deseleccionar o cancelar'],
];

export class Tutorial {
  /** Opciones: { steps, shortcuts, key } para usar otros pasos y atajos. */
  constructor({ steps = STEPS, shortcuts = SHORTCUTS, key = KEY } = {}) {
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
