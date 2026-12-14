import * as THREE from 'three';

// Ruedas low-poly: neumático + llanta. Para añadir una llanta o un
// neumático: una entrada en LLANTAS o NEUMATICOS con su función.
// Cada función recibe (radio, ancho, materiales) y devuelve un Object3D con
// el eje en X (la rueda gira alrededor de X).

const cyl = (r0, r1, h, seg, mat) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);
  m.rotation.z = Math.PI / 2;
  return m;
};

const box = (w, h, d, mat) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);

/** Radios: n piezas planas del radio r0 al r1, de grosor t (en X) y ancho a. */
function spokes(r0, r1, n, a, t, mat, giro = 0) {
  const g = new THREE.Group();
  const d = (r0 + r1) / 2;
  for (let i = 0; i < n; i++) {
    const s = box(t, r1 - r0, a, mat);
    const ang = (i / n) * Math.PI * 2 + giro;
    s.position.set(0, Math.cos(ang) * d, Math.sin(ang) * d);
    s.rotation.x = ang;
    g.add(s);
  }
  return g;
}

export const LLANTAS = {
  disco: {
    nombre: 'Disco',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.6, r * 0.6, w * 1.04, 8, m.llanta));
      g.add(cyl(r * 0.18, r * 0.24, w * 1.16, 6, m.cromo));
      return g;
    },
  },
  radios: {
    nombre: 'Cinco radios',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.68, r * 0.68, w * 1.02, 10, m.llanta)); // aro
      g.add(cyl(r * 0.6, r * 0.6, w * 1.03, 10, m.rejilla)); // hueco oscuro
      g.add(spokes(r * 0.12, r * 0.62, 5, r * 0.16, w * 0.12, m.llanta).translateX(w * 0.47));
      g.add(cyl(r * 0.15, r * 0.18, w * 1.1, 6, m.llanta));
      return g;
    },
  },
  estrella: {
    nombre: 'Estrella',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.64, r * 0.64, w * 1.02, 6, m.llanta));
      const cen = cyl(r * 0.5, r * 0.5, w * 1.05, 12, m.rejilla);
      cen.rotation.y = Math.PI / 6;
      g.add(cen);
      g.add(spokes(r * 0.1, r * 0.62, 6, r * 0.16, w * 0.12, m.llanta, Math.PI / 6).translateX(w * 0.58));
      g.add(cyl(r * 0.14, r * 0.2, w * 1.14, 6, m.cromo));
      return g;
    },
  },
  todoterreno: {
    nombre: 'Todoterreno',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.6, r * 0.6, w * 1.04, 8, m.llanta));
      g.add(cyl(r * 0.66, r * 0.66, w * 1.02, 8, m.rejilla)); // pestaña (beadlock)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const h = cyl(r * 0.08, r * 0.08, w * 1.1, 6, m.rejilla);
        h.position.set(0, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
        g.add(h);
      }
      g.add(cyl(r * 0.16, r * 0.2, w * 1.18, 6, m.cromo));
      return g;
    },
  },
  malla: {
    nombre: 'Malla',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.68, r * 0.68, w * 1.02, 12, m.llanta));
      g.add(cyl(r * 0.6, r * 0.6, w * 1.03, 12, m.rejilla));
      g.add(spokes(r * 0.12, r * 0.62, 10, r * 0.07, w * 0.08, m.llanta).translateX(w * 0.48));
      g.add(spokes(r * 0.3, r * 0.62, 10, r * 0.05, w * 0.08, m.llanta, Math.PI / 10).translateX(w * 0.49));
      g.add(cyl(r * 0.16, r * 0.16, w * 1.1, 8, m.cromo));
      return g;
    },
  },
  turbina: {
    nombre: 'Turbina',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.66, r * 0.66, w * 1.04, 12, m.llanta));
      const blades = spokes(r * 0.2, r * 0.6, 12, r * 0.1, w * 0.08, m.rejilla);
      blades.children.forEach((b) => { b.rotation.y = 0.5; });
      g.add(blades.translateX(w * 0.53));
      g.add(cyl(r * 0.18, r * 0.18, w * 1.12, 8, m.llanta));
      return g;
    },
  },
  vaso: {
    nombre: 'Vaso clásico',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.62, r * 0.62, w * 1.04, 10, m.cromo));
      g.add(cyl(r * 0.5, r * 0.5, w * 1.08, 10, m.llanta));
      g.add(cyl(r * 0.22, r * 0.3, w * 1.2, 8, m.cromo));
      return g;
    },
  },
};

export const NEUMATICOS = {
  calle: {
    nombre: 'Carretera',
    crear: (r, w, m) => cyl(r, r, w, 12, m.neumatico),
  },
  tacos: {
    nombre: 'Tacos (campo)',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.95, r * 0.95, w, 12, m.neumatico));
      const n = 14;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2;
        for (const s of [-1, 1]) {
          const t = box(w * 0.46, r * 0.12, r * 0.3, m.neumatico);
          t.position.set(s * w * 0.25, Math.cos(a + s * 0.1) * r * 0.95, Math.sin(a + s * 0.1) * r * 0.95);
          t.rotation.x = a + s * 0.1;
          g.add(t);
        }
      }
      return g;
    },
  },
  perfilBajo: {
    nombre: 'Perfil bajo',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r, r, w, 16, m.neumatico));
      return g;
    },
    llanta: 1.18, // llanta más grande
  },
};

/** Rueda completa con el lado exterior hacia +X (lado: 1 derecha, −1 izquierda). */
export function buildWheel(r, w, m, llanta = 'disco', neumatico = 'calle', lado = 1) {
  const g = new THREE.Group();
  const N = NEUMATICOS[neumatico] ?? NEUMATICOS.calle;
  const L = LLANTAS[llanta] ?? LLANTAS.disco;
  g.add(N.crear(r, w, m));
  const rim = L.crear(r * (N.llanta ?? 1), w, m);
  g.add(rim);
  g.scale.x = lado;
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}
