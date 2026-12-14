// Tira del historial: miniaturas de los últimos cambios. Tocar una vuelve a
// ese momento (como deshacer varias veces de golpe). Se abre y cierra con el
// botón 🕘 de la barra.

export class HistoryStrip {
  constructor(app) {
    this.app = app;
    const el = document.createElement('div');
    el.className = 'history-strip';
    el.setAttribute('aria-label', 'Historial de cambios');
    document.body.appendChild(el);
    this.el = el;
    el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (b) app.history.go(Number(b.dataset.i));
    });
    app.events.on('history:changed', () => this.render());
  }

  get open() {
    return this.el.classList.contains('visible');
  }

  toggle(on = !this.open) {
    this.el.classList.toggle('visible', on);
    this.render();
  }

  render() {
    if (!this.open || !this.app.history) return;
    const { thumbs, index } = this.app.history.state();
    // Las más recientes primero.
    this.el.innerHTML = thumbs.map((t, i) => `
      <button type="button" data-i="${i}" class="${i === index ? 'on' : ''}" title="${i === 0 ? 'Inicio' : `Cambio ${i}`}">
        ${t ? `<img src="${t}" alt="">` : '<span>…</span>'}<small>${i === 0 ? 'Inicio' : i}</small>
      </button>`).reverse().join('');
  }
}
