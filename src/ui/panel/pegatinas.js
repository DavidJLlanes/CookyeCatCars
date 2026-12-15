import { PEGATINAS, readImage } from '../../car/stickers.js';
import { toast } from '../Toast.js';

// Sección «Pegatinas» (también las de imagen propia).
// Se mezcla en Panel (ui/Panel.js): `this` es el panel.

export const pegatinasSection = {
  buildStickers() {
    this.stickerFolder = this.gui.addFolder('Pegatinas');
    this.stickerFolder.close();
    this.stickerIndex = -1;
    this.fillStickers();
  },

  /**
   * Pegatinas libres. Los controles editan la elegida o, si no hay ninguna
   * elegida, la plantilla de la próxima que se coloque.
   */
  fillStickers() {
    const { app } = this;
    const f = this.stickerFolder;
    if (!f) return;
    [...f.controllers].forEach((c) => c.destroy());
    const list = app.design.pegatinas ?? [];
    if (this.stickerIndex >= list.length) this.stickerIndex = -1;
    const i = this.stickerIndex;
    const tiposNombre = Object.fromEntries(Object.entries(PEGATINAS).map(([k, v]) => [v.nombre, k]));
    const opts = { 'Nueva pegatina': -1 };
    list.forEach((p, k) => { opts[`${k + 1}. ${PEGATINAS[p.tipo]?.nombre ?? p.tipo}${p.tipo === 'texto' || p.tipo === 'numero' ? ` «${p.texto}»` : ''}`] = k; });
    f.add(this, 'stickerIndex', opts).name('Elegida').onChange(() => this.fillStickers());
    const src = i < 0 ? app.stickerTemplate : list[i];
    const v = { ...src, grados: Math.round(((src.giro ?? 0) * 180) / Math.PI) };
    const set = (k, val, final = true) => {
      if (i < 0) { app.stickerTemplate[k] = val; return; }
      app.design.pegatinas[i] = { ...app.design.pegatinas[i], [k]: val };
      app.car.updateStickers();
      if (final) app.setStickers([...app.design.pegatinas]);
    };
    f.add(v, 'tipo', tiposNombre).name('Tipo').onChange((t) => set('tipo', t));
    f.add(v, 'texto').name('Texto o número').onFinishChange((t) => set('texto', t));
    f.addColor(v, 'color').name('Color').onChange((c) => set('color', c, false)).onFinishChange((c) => set('color', c));
    f.add(v, 'tam', 0.1, 1.2, 0.01).name('Tamaño').onChange((t) => set('tam', t, false)).onFinishChange((t) => set('tam', t));
    f.add(v, 'grados', -180, 180, 1).name('Giro').onChange((g) => set('giro', (g * Math.PI) / 180, false)).onFinishChange((g) => set('giro', (g * Math.PI) / 180));
    f.add(v, 'espejo').name('En los dos lados').onChange((e) => set('espejo', e));
    f.add({ img: () => this.pickStickerImage(set) }, 'img').name('🖼 Subir imagen propia…');
    f.add({ put: () => app.picker.setMode('pegatina') }, 'put').name('➕ Colocar: toca el coche');
    if (i >= 0) {
      f.add({ del: () => { app.removeSticker(i); this.stickerIndex = -1; this.fillStickers(); } }, 'del').name('🗑 Quitar la elegida');
    }
    if (list.length) f.add({ all: () => { app.setStickers([]); this.stickerIndex = -1; } }, 'all').name('Quitar todas');
  },

  /** Elige una imagen del dispositivo y la convierte en pegatina. */
  pickStickerImage(set) {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        const { img, asp } = await readImage(file);
        set('img', img, false); set('asp', asp, false); set('tipo', 'imagen');
        this.fillStickers();
        toast(this.stickerIndex < 0 ? 'Imagen lista: toca «Colocar» y luego el coche' : 'Imagen cambiada');
      } catch {
        toast('No se pudo leer esa imagen');
      }
    };
    input.click();
  },
};
