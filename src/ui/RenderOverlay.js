import { download, slug } from '../io/files.js';

// Ventana de progreso del render final.

export class RenderOverlay {
  constructor(app) {
    this.app = app;
    const el = document.createElement('div');
    el.className = 'render-overlay';
    el.innerHTML = `
      <div class="render-title">Render final</div>
      <div class="render-bar"><div class="render-fill"></div></div>
      <div class="render-status"></div>
      <div class="render-actions">
        <button data-act="download" disabled>Descargar PNG</button>
        <button data-act="close">Cerrar</button>
      </div>`;
    document.body.appendChild(el);
    this.el = el;
    this.fill = el.querySelector('.render-fill');
    this.status = el.querySelector('.render-status');
    this.btnDownload = el.querySelector('[data-act="download"]');
    this.url = null;
    this.btnDownload.onclick = () => this.url && download(this.url, `${slug(app.design.nombre)}-render.png`);
    el.querySelector('[data-act="close"]').onclick = () => this.close();
  }

  open({ samples, scale }) {
    this.url = null;
    this.btnDownload.disabled = true;
    this.el.classList.add('visible');
    this.status.textContent = 'Preparando la escena…';
    this.fill.style.width = '0%';
    const t0 = performance.now();
    // Se deja un fotograma para que se vea el aviso antes de preparar la escena.
    requestAnimationFrame(() => this.app.finalRender.start({
      samples,
      scale,
      onProgress: (n, total) => {
        this.fill.style.width = `${(100 * n) / total}%`;
        const s = ((performance.now() - t0) / 1000).toFixed(0);
        this.status.textContent = `${n} de ${total} muestras · ${s} s`;
      },
      onDone: (url) => {
        this.url = url;
        this.btnDownload.disabled = false;
        const s = ((performance.now() - t0) / 1000).toFixed(0);
        this.status.textContent = `Terminado en ${s} s.`;
      },
    }));
  }

  close() {
    this.app.finalRender.stop();
    this.el.classList.remove('visible');
  }
}
