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

/** Aro claro con el fondo oscuro: base de las llantas de radios. */
function rimBase(r, w, m, { aro = 0.68, hueco = 0.6, seg = 12, mat } = {}) {
  const g = new THREE.Group();
  g.add(cyl(r * aro, r * aro, w * 1.02, seg, mat ?? m.llanta));
  g.add(cyl(r * hueco, r * hueco, w * 1.03, seg, m.rejilla));
  return g;
}

/** Llanta de n radios (opciones: ancho del radio, giro, buje, material). */
function spoked(n, { a = 0.16, giro = 0, torsion = 0, r0 = 0.12, buje = 0.16, mat, aro } = {}) {
  return (r, w, m) => {
    const M = mat?.(m) ?? m.llanta;
    const g = rimBase(r, w, m, { mat: M, ...aro });
    const sp = spokes(r * r0, r * 0.62, n, r * a, w * 0.12, M, giro);
    if (torsion) sp.children.forEach((b) => { b.rotation.y = torsion; });
    g.add(sp.translateX(w * 0.47));
    g.add(cyl(r * buje, r * buje * 1.15, w * 1.1, 8, M));
    return g;
  };
}

// Materiales propios de algunas llantas (compartidos).
const own = {};
const ownMat = (k, color, extra) => (own[k] ??= new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.3, ...extra }));
const oro = () => ownMat('oro', '#e2b33c', { metalness: 0.75 });
const negro = () => ownMat('negro', '#18191c', { roughness: 0.45, metalness: 0.3 });
const acero = () => ownMat('acero', '#8d929b', { metalness: 0.5, roughness: 0.4 });
const grafito = () => ownMat('grafito', '#5a5e66', { metalness: 0.6, roughness: 0.35 });
const blanco = () => ownMat('blanco', '#f4f4f0', { roughness: 0.5 });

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
  estrella: { nombre: 'Estrella', crear: spoked(5, { a: 0.3, r0: 0.04, buje: 0.2 }) },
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
  tresRadios: { nombre: 'Tres radios', crear: spoked(3, { a: 0.3 }) },
  cuatroRadios: { nombre: 'Cuatro radios', crear: spoked(4, { a: 0.24, giro: Math.PI / 4 }) },
  seisRadios: { nombre: 'Seis radios', crear: spoked(6, { a: 0.14 }) },
  diezRadios: { nombre: 'Diez radios finos', crear: spoked(10, { a: 0.07 }) },
  curvos: { nombre: 'Radios curvos', crear: spoked(5, { a: 0.14, torsion: 0.6 }) },
  dobles: {
    nombre: 'Radios dobles',
    crear: (r, w, m) => {
      const g = rimBase(r, w, m);
      for (const d of [-0.12, 0.12]) g.add(spokes(r * 0.14, r * 0.62, 5, r * 0.07, w * 0.12, m.llanta, d).translateX(w * 0.47));
      g.add(cyl(r * 0.17, r * 0.2, w * 1.1, 8, m.llanta));
      return g;
    },
  },
  agujeros: {
    nombre: 'Disco con agujeros',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.66, r * 0.66, w * 1.04, 12, m.llanta));
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const h = cyl(r * 0.13, r * 0.13, w * 1.06, 8, m.rejilla);
        h.position.set(0, Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.4);
        g.add(h);
      }
      g.add(cyl(r * 0.15, r * 0.15, w * 1.1, 6, m.cromo));
      return g;
    },
  },
  acero: {
    nombre: 'Acero con ranuras',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.66, r * 0.66, w * 1.03, 12, acero()));
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const h = box(w * 1.05, r * 0.08, r * 0.16, m.rejilla);
        h.position.set(0, Math.cos(a) * r * 0.46, Math.sin(a) * r * 0.46);
        h.rotation.x = a;
        g.add(h);
      }
      g.add(cyl(r * 0.24, r * 0.24, w * 1.1, 10, m.cromo));
      return g;
    },
  },
  tapacubos: {
    nombre: 'Tapacubos',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.66, r * 0.66, w * 1.03, 14, m.llanta));
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2;
        const b = box(w * 0.04, r * 0.22, r * 0.05, m.cromo);
        b.position.set(w * 0.52, Math.cos(a) * r * 0.5, Math.sin(a) * r * 0.5);
        b.rotation.x = a;
        g.add(b);
      }
      g.add(cyl(r * 0.2, r * 0.26, w * 1.12, 10, m.cromo));
      return g;
    },
  },
  lenticular: {
    nombre: 'Lenticular (aero)',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.68, r * 0.68, w * 1.03, 16, m.llanta));
      g.add(cyl(r * 0.5, r * 0.6, w * 1.08, 16, m.llanta));
      g.add(cyl(r * 0.1, r * 0.1, w * 1.14, 6, m.rejilla));
      return g;
    },
  },
  alambre: {
    nombre: 'Radios de alambre',
    crear: (r, w, m) => {
      const g = rimBase(r, w, m, { mat: m.cromo, seg: 16 });
      for (const d of [0, Math.PI / 16]) g.add(spokes(r * 0.15, r * 0.62, 16, r * 0.02, w * 0.03, m.cromo, d).translateX(w * (d ? 0.42 : 0.5)));
      g.add(cyl(r * 0.16, r * 0.2, w * 1.2, 8, m.cromo));
      const knock = box(w * 0.1, r * 0.5, r * 0.07, m.cromo);
      knock.position.x = w * 0.62;
      g.add(knock, box(w * 0.1, r * 0.07, r * 0.5, m.cromo).translateX(w * 0.62));
      return g;
    },
  },
  artilleria: {
    nombre: 'Artillería (retro)',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.7, r * 0.7, w * 1.02, 14, blanco()));
      g.add(cyl(r * 0.62, r * 0.62, w * 1.03, 14, m.rejilla));
      g.add(spokes(r * 0.15, r * 0.64, 12, r * 0.07, w * 0.14, blanco()).translateX(w * 0.45));
      g.add(cyl(r * 0.2, r * 0.22, w * 1.12, 10, m.cromo));
      return g;
    },
  },
  dorada: { nombre: 'Dorada', crear: spoked(5, { a: 0.18, mat: () => oro() }) },
  negraLabio: {
    nombre: 'Negra con labio pulido',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.7, r * 0.7, w * 1.02, 14, m.cromo));
      g.add(cyl(r * 0.62, r * 0.62, w * 1.03, 14, m.rejilla));
      g.add(spokes(r * 0.14, r * 0.6, 7, r * 0.13, w * 0.12, grafito()).translateX(w * 0.47));
      g.add(cyl(r * 0.16, r * 0.18, w * 1.1, 8, grafito()));
      return g;
    },
  },
  monotuerca: {
    nombre: 'Monotuerca de carreras',
    crear: (r, w, m) => {
      const g = spoked(5, { a: 0.12, buje: 0.12 })(r, w, m);
      const nut = cyl(r * 0.14, r * 0.14, w * 1.3, 6, m.rojo ?? m.piloto);
      g.add(nut);
      return g;
    },
  },
  flor: {
    nombre: 'Flor',
    crear: (r, w, m) => {
      const g = rimBase(r, w, m);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.SphereGeometry(r * 0.17, 6, 4), m.llanta);
        p.scale.set(0.35, 1.6, 1);
        p.position.set(w * 0.5, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36);
        p.rotation.x = a;
        g.add(p);
      }
      g.add(cyl(r * 0.14, r * 0.14, w * 1.14, 8, oro()));
      return g;
    },
  },
  gato: {
    nombre: 'Cara de gato',
    crear: (r, w, m) => {
      const g = new THREE.Group();
      g.add(cyl(r * 0.66, r * 0.66, w * 1.03, 12, m.llanta));
      const x = w * 0.53;
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(r * 0.16, r * 0.24, 3), m.rejilla);
        ear.position.set(x, r * 0.36, s * r * 0.24);
        ear.scale.set(0.3, 1, 1);
        g.add(ear);
        g.add(cyl(r * 0.07, r * 0.07, w * 0.06, 6, m.rejilla, ).translateX(x).translateY(r * 0.08).translateZ(s * r * 0.17));
      }
      g.add(new THREE.Mesh(new THREE.ConeGeometry(r * 0.06, r * 0.07, 3), m.rejilla).translateX(x).translateY(-r * 0.06).rotateZ(Math.PI));
      for (const s of [-1, 1]) for (const k of [-1, 1]) {
        const wh = box(w * 0.04, r * 0.015, r * 0.3, m.rejilla);
        wh.position.set(x, -r * 0.1 + k * r * 0.05, s * r * 0.32);
        wh.rotation.x = k * s * 0.2;
        g.add(wh);
      }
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
