// Bus de eventos mínimo para que los módulos se comuniquen sin depender
// unos de otros.
//
// Eventos usados:
//   car:built          la carrocería se ha (re)construido (cambio de base)
//   car:deformed       la carrocería se ha deformado o reescalado
//   selection:changed  { kind: 'handle' | 'part' | null, object }
//   design:changed     algo del diseño ha cambiado (para autoguardado)
//   design:loaded      se ha cargado un diseño completo { origen }
//   history:changed    { canUndo, canRedo }

export class EventBus {
  constructor() {
    this.listeners = new Map();
  }

  on(name, fn) {
    if (!this.listeners.has(name)) this.listeners.set(name, new Set());
    this.listeners.get(name).add(fn);
    return () => this.listeners.get(name).delete(fn);
  }

  emit(name, payload) {
    for (const fn of this.listeners.get(name) ?? []) fn(payload);
  }
}
