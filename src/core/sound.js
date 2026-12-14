// Sonidos sintetizados con Web Audio (sin archivos): motor del modo
// conducir y pequeños efectos al poner piezas, pegatinas o el coche al azar.
// Se pueden silenciar (se recuerda en el navegador). El audio solo arranca
// tras un toque o una tecla, como piden los navegadores.

const KEY = 'cookyecatcars:silencio';

class Sound {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(KEY) === '1';
    this.engine = null;
  }

  /** Crea el contexto de audio la primera vez (tras un gesto del usuario). */
  get audio() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.5;
      this.master.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }

  setMuted(m) {
    this.muted = m;
    localStorage.setItem(KEY, m ? '1' : '0');
    if (this.master) this.master.gain.value = m ? 0 : 0.5;
  }

  /** Nota corta: frecuencia inicial → final, duración (s), forma de onda. */
  blip(f0, f1, dur = 0.08, type = 'triangle', vol = 0.25, delay = 0) {
    if (this.muted) return;
    const a = this.audio;
    if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  // Efectos con nombre: para uno nuevo, un método más.
  click() { this.blip(900, 500, 0.06, 'square', 0.12); }
  pop() { this.blip(300, 900, 0.09, 'triangle', 0.25); }
  remove() { this.blip(500, 180, 0.12, 'triangle', 0.2); }
  random() { [0, 0.06, 0.12, 0.18].forEach((d, i) => this.blip(400 + i * 180, 700 + i * 200, 0.07, 'triangle', 0.18, d)); }
  vote() { this.blip(660, 990, 0.1, 'sine', 0.25); this.blip(990, 1320, 0.12, 'sine', 0.2, 0.08); }

  /** Motor: dos osciladores filtrados cuyo tono sube con la velocidad. */
  startEngine() {
    if (this.muted || this.engine) return;
    const a = this.audio;
    if (!a) return;
    const o1 = a.createOscillator(), o2 = a.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'square';
    const f = a.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 600;
    const g = a.createGain();
    g.gain.value = 0.0001;
    g.gain.exponentialRampToValueAtTime(0.12, a.currentTime + 0.3);
    o1.connect(f); o2.connect(f); f.connect(g).connect(this.master);
    o1.start(); o2.start();
    this.engine = { o1, o2, f, g };
    this.setEngine(0, 0);
  }

  /** velocidad: 0..1 de la máxima; acelerando: 0..1. */
  setEngine(velocidad, acelerando) {
    const e = this.engine;
    if (!e) return;
    const t = this.ctx.currentTime;
    const base = 55 + velocidad * 110;
    e.o1.frequency.setTargetAtTime(base, t, 0.08);
    e.o2.frequency.setTargetAtTime(base * 0.5, t, 0.08);
    e.f.frequency.setTargetAtTime(500 + acelerando * 900 + velocidad * 600, t, 0.1);
  }

  stopEngine() {
    const e = this.engine;
    if (!e) return;
    const t = this.ctx.currentTime;
    e.g.gain.setTargetAtTime(0.0001, t, 0.08);
    e.o1.stop(t + 0.4); e.o2.stop(t + 0.4);
    this.engine = null;
  }
}

export const sound = new Sound();
