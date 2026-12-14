import * as THREE from 'three';
import { surfaceHit } from '../car/stickers.js';
import { toast } from '../ui/Toast.js';

// Tocar el coche (fuera de los puntos azules):
//   - en modo «pegatina», pone la pegatina donde se toca;
//   - si se toca una pieza, la elige para ajustarla (evento part:picked);
//   - si se toca una pegatina, la elige (evento sticker:picked).

export class Picker {
  constructor(app) {
    this.app = app;
    this.mode = null; // null | 'pegatina'
    this.ray = new THREE.Raycaster();
    app.events.on('pick', ({ ndc }) => this.onPick(ndc));
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.mode) this.setMode(null); });
  }

  /** Activa o quita el modo de colocar pegatinas. */
  setMode(mode) {
    this.mode = mode;
    document.body.classList.toggle('placing', mode === 'pegatina');
    this.app.handles.group.visible = mode ? false : this.app.design.verPuntos;
    this.app.events.emit('picker:mode', mode);
    if (mode === 'pegatina') toast('Toca la carrocería donde quieras la pegatina (Esc para cancelar)', 4000);
  }

  onPick(ndc) {
    const { app } = this;
    if (app.drive?.active) return;
    this.ray.setFromCamera(ndc, app.viewport.camera);
    this.ray.layers.set(0);
    const car = app.car;
    if (this.mode === 'pegatina') {
      const hit = surfaceHit(car, this.ray);
      if (!hit) return toast('Toca la carrocería del coche');
      app.addSticker(hit);
      this.setMode(null);
      return;
    }
    const hit = this.ray.intersectObjects([car.stickerGroup, car.partsGroup], true)[0];
    if (!hit) return;
    let o = hit.object;
    if (o.userData.pegatina !== undefined) {
      app.events.emit('sticker:picked', o.userData.pegatina);
      return;
    }
    while (o && !o.userData.ranura) o = o.parent;
    if (o) app.events.emit('part:picked', o.userData.ranura);
  }
}
