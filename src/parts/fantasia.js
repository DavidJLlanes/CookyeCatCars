import * as THREE from 'three';
import { box, cyl, tube, pair, capPoint } from './util.js';
import { radialTexture } from '../core/studio.js';

// Piezas de fantasía: cosas que un coche normal no lleva. Adornos de techo,
// del morro y de la cola, alas, bujes de rueda y neón bajo el coche.

const V3 = THREE.Vector3;

/** Malla de una geometría con posición y giro. */
function mesh(geo, mat, [x, y, z] = [0, 0, 0], rot, scale) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (rot) m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  return m;
}

/** Centro del techo y su tamaño. */
function roof(s) {
  const a = s.cab[1][2], b = s.cab[2][2];
  return { y: Math.max(a.y, b.y), z0: a.z, z1: b.z, z: (a.z + b.z) / 2, w: Math.min(a.x, b.x) };
}

// Materiales propios de estas piezas (compartidos, se crean una vez).
const own = {};
function mat(key, make) {
  return own[key] ??= make();
}
const flat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.5, ...extra });
const M = {
  blanco: () => mat('blanco', () => flat('#f6f3ea')),
  negro: () => mat('negro', () => flat('#121316')),
  rosa: () => mat('rosa', () => flat('#ff9db8')),
  oro: () => mat('oro', () => flat('#f2c230', { metalness: 0.7, roughness: 0.3 })),
  llama: () => mat('llama', () => flat('#ff8a1a', { emissive: '#ff5a00', emissiveIntensity: 1.4 })),
  llamaInt: () => mat('llamaInt', () => flat('#fff07a', { emissive: '#ffe14a', emissiveIntensity: 1.6 })),
  verde: () => mat('verde', () => flat('#5ee05a')),
  morado: () => mat('morado', () => flat('#9b5bff', { side: THREE.DoubleSide })),
  ala: () => mat('ala', () => flat('#ffb3d0', { side: THREE.DoubleSide })),
  murcielago: () => mat('murcielago', () => flat('#1a1424', { side: THREE.DoubleSide })),
};

export const adornoTecho = {
  nombre: 'Adorno de techo',
  orden: 90,
  variantes: {
    orejas: {
      nombre: 'Orejas de gato',
      construir: (s, m) => {
        const r = roof(s);
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * r.w * 0.55, z = r.z0 - 0.25;
          g.add(mesh(new THREE.ConeGeometry(0.17, 0.34, 4), m.techo, [x, r.y + 0.15, z], [0, Math.PI / 4, sx * -0.2], [1, 1, 0.45]));
          g.add(mesh(new THREE.ConeGeometry(0.1, 0.22, 4), M.rosa(), [x - sx * 0.005, r.y + 0.13, z + 0.04], [0, Math.PI / 4, sx * -0.2], [1, 1, 0.3]));
          return g;
        });
      },
    },
    cuernos: {
      nombre: 'Cuernos',
      construir: (s) => {
        const r = roof(s);
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * r.w * 0.6, z = r.z0 - 0.3;
          g.add(mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.18, 6), M.blanco(), [x, r.y + 0.08, z], [0, 0, sx * -0.9]));
          g.add(mesh(new THREE.ConeGeometry(0.06, 0.3, 6), M.blanco(), [x + sx * 0.17, r.y + 0.24, z], [0, 0, sx * -0.25]));
          return g;
        });
      },
    },
    corona: {
      nombre: 'Corona',
      construir: (s, m) => {
        const r = roof(s);
        const g = new THREE.Group();
        g.add(mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.12, 8, 1, true), M.oro(), [0, r.y + 0.06, r.z]));
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          g.add(mesh(new THREE.ConeGeometry(0.05, 0.14, 4), M.oro(), [Math.cos(a) * 0.23, r.y + 0.19, r.z + Math.sin(a) * 0.23]));
          if (i % 2 === 0) g.add(mesh(new THREE.OctahedronGeometry(0.03), m.piloto, [Math.cos(a) * 0.245, r.y + 0.06, r.z + Math.sin(a) * 0.245]));
        }
        return g;
      },
    },
    ojos: {
      nombre: 'Ojos saltones',
      construir: (s) => {
        const r = roof(s);
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * r.w * 0.4, y = r.y + 0.13, z = r.z0 - 0.15;
          g.add(mesh(new THREE.IcosahedronGeometry(0.15, 1), M.blanco(), [x, y, z]));
          g.add(mesh(new THREE.IcosahedronGeometry(0.065, 0), M.negro(), [x + sx * 0.02, y + 0.02, z + 0.12]));
          return g;
        });
      },
    },
    helice: {
      nombre: 'Hélice',
      construir: (s, m) => {
        const r = roof(s);
        const g = new THREE.Group();
        g.add(cyl(0.025, 0.03, 0.3, 6, m.metal, [0, r.y + 0.15, r.z]));
        g.add(cyl(0.05, 0.05, 0.06, 8, m.rojo, [0, r.y + 0.32, r.z]));
        for (let i = 0; i < 3; i++) {
          const a = (i / 3) * Math.PI * 2;
          g.add(box(0.5, 0.02, 0.1, m.accesorio, [Math.cos(a) * 0.27, r.y + 0.33, r.z + Math.sin(a) * 0.27], [0.25, -a, 0]));
        }
        return g;
      },
    },
    parabolica: {
      nombre: 'Antena parabólica',
      construir: (s, m) => {
        const r = roof(s);
        const g = new THREE.Group();
        const z = r.z1 + 0.25;
        g.add(cyl(0.03, 0.04, 0.16, 6, m.metal, [0, r.y + 0.08, z]));
        const dish = mesh(new THREE.SphereGeometry(0.3, 10, 4, 0, Math.PI * 2, 0, 0.9), M.blanco(), [0, r.y + 0.22, z], [-0.9, 0, 0]);
        dish.material.side = THREE.DoubleSide;
        g.add(dish);
        g.add(tube([0, r.y + 0.24, z], [0, r.y + 0.42, z + 0.16], 0.012, m.metal, 4));
        g.add(cyl(0.03, 0.03, 0.05, 6, m.plastico, [0, r.y + 0.42, z + 0.17]));
        return g;
      },
    },
    megafonos: {
      nombre: 'Megáfonos',
      construir: (s, m) => {
        const r = roof(s);
        const g = new THREE.Group();
        g.add(box(0.5, 0.05, 0.06, m.metal, [0, r.y + 0.06, r.z0 - 0.2]));
        for (const sx of [-1, 1]) {
          const horn = mesh(new THREE.CylinderGeometry(0.13, 0.04, 0.3, 8, 1, true), M.blanco(), [sx * 0.18, r.y + 0.16, r.z0 - 0.12], [Math.PI / 2 - 0.1, 0, 0]);
          horn.material.side = THREE.DoubleSide;
          g.add(horn);
        }
        return g;
      },
    },
    aleta: {
      nombre: 'Aleta dorsal',
      construir: (s, m) => {
        const r = roof(s);
        const fin = mesh(new THREE.ConeGeometry(0.4, 0.7, 3), m.techo, [0, r.y + 0.3, r.z - 0.1], [0, Math.PI / 2, 0.45], [0.12, 1, 1]);
        return fin;
      },
    },
    cresta: {
      nombre: 'Cresta punk',
      construir: (s) => {
        const r = roof(s);
        const g = new THREE.Group();
        const n = 7;
        for (let i = 0; i < n; i++) {
          const t = i / (n - 1), z = r.z0 - 0.1 + (r.z1 - r.z0 + 0.2) * t, h = 0.22 + Math.sin(t * Math.PI) * 0.14;
          g.add(mesh(new THREE.ConeGeometry(0.07, h, 4), i % 2 ? M.rosa() : M.verde(), [0, r.y + h / 2 - 0.01, z], [-0.3, 0, 0]));
        }
        return g;
      },
    },
    estrella: {
      nombre: 'Estrella',
      construir: (s) => {
        const r = roof(s);
        const sh = new THREE.Shape();
        for (let i = 0; i < 10; i++) {
          const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? 0.12 : 0.28;
          if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
        }
        const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false });
        geo.translate(0, 0, -0.03);
        const g = new THREE.Group();
        g.add(mesh(geo, M.oro(), [0, r.y + 0.38, r.z]));
        g.add(cyl(0.02, 0.02, 0.18, 6, M.oro(), [0, r.y + 0.09, r.z]));
        return g;
      },
    },
  },
};

export const adornoFrontal = {
  nombre: 'Adorno frontal',
  orden: 91,
  variantes: {
    bigotes: {
      nombre: 'Bigotes de gato',
      construir: (s, m, car) => {
        const g = new THREE.Group();
        for (const flip of [false, true]) {
          const sx = flip ? -1 : 1;
          const [x, y, z] = capPoint(car, 'delante', flip ? 0.62 : 0.38, 0.35);
          for (let i = -1; i <= 1; i++) {
            g.add(tube([x, y + i * 0.03, z + 0.03], [x + sx * 0.55, y + i * 0.09 + 0.02, z + 0.12], 0.007, M.negro(), 4));
          }
        }
        const [x, y, z] = capPoint(car, 'delante', 0.5, 0.42);
        g.add(mesh(new THREE.ConeGeometry(0.05, 0.05, 3), M.rosa(), [x, y, z + 0.04], [Math.PI / 2, 0, Math.PI]));
        return g;
      },
    },
    dientes: {
      nombre: 'Dientes de tiburón',
      construir: (s) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const n = 9;
        for (let i = 0; i < n; i++) {
          const x = -p.w * 0.85 + (p.w * 1.7 * i) / (n - 1);
          g.add(mesh(new THREE.ConeGeometry(0.05, 0.12, 3), M.blanco(), [x, p.y0 + 0.02, p.z + 0.02], [Math.PI, 0, 0]));
        }
        return g;
      },
    },
    toro: {
      nombre: 'Cuernos de toro',
      construir: (s) => {
        const f = s.frente;
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * f[3].x * 0.8, y = f[3].y, z = f[3].z - 0.05;
          g.add(tube([x, y, z], [x + sx * 0.35, y + 0.08, z + 0.15], 0.05, M.blanco()));
          g.add(mesh(new THREE.ConeGeometry(0.05, 0.25, 6), M.blanco(), [x + sx * 0.4, y + 0.2, z + 0.2], [0.3, 0, sx * -0.3]));
          return g;
        });
      },
    },
    quitanieves: {
      nombre: 'Pala quitanieves',
      construir: (s, m) => {
        const p = s.parDelantero;
        const g = new THREE.Group();
        const W = s.ancho * 2.25, z = p.z + 0.36;
        g.add(box(W, 0.4, 0.04, m.accesorio, [0, p.y0 + 0.12, z], [-0.25, 0.12, 0]));
        g.add(box(W, 0.04, 0.08, m.metal, [0, p.y0 - 0.06, z + 0.06], [0, 0.12, 0]));
        g.add(pair((sx) => tube([sx * p.w * 0.5, p.y0 + 0.1, p.z], [sx * p.w * 0.45, p.y0 + 0.1, z - 0.05], 0.03, m.metal)));
        return g;
      },
    },
    nariz: {
      nombre: 'Nariz de payaso',
      construir: (s, m, car) => {
        const [x, y, z] = capPoint(car, 'delante', 0.5, 0.55);
        return mesh(new THREE.IcosahedronGeometry(0.11, 1), m.rojo, [x, y, z + 0.08]);
      },
    },
    colmillos: {
      nombre: 'Colmillos de vampiro',
      construir: (s) => {
        const p = s.parDelantero;
        return pair((sx) => mesh(new THREE.ConeGeometry(0.06, 0.22, 5), M.blanco(), [sx * p.w * 0.35, p.y0 - 0.06, p.z + 0.03], [Math.PI, 0, 0]));
      },
    },
  },
};

export const adornoTrasero = {
  nombre: 'Adorno trasero',
  orden: 92,
  variantes: {
    cola: {
      nombre: 'Cola de gato',
      construir: (s, m) => {
        const c = s.cola[4];
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          pts.push(new V3(Math.sin(t * 3) * 0.12, c.y - 0.05 + t * 0.85, c.z - 0.05 - Math.sin(t * Math.PI * 0.9) * 0.4));
        }
        const g = new THREE.Group();
        for (let i = 1; i < pts.length; i++) g.add(tube(pts[i - 1].toArray(), pts[i].toArray(), 0.05 - i * 0.003, m.pintura));
        g.add(mesh(new THREE.IcosahedronGeometry(0.04, 0), m.pintura, pts[pts.length - 1].toArray()));
        return g;
      },
    },
    cohete: {
      nombre: 'Cohete',
      construir: (s, m) => {
        const c = s.cola;
        const y = (c[1].y + c[3].y) / 2, z = c[0].z - 0.12;
        const g = new THREE.Group();
        g.add(cyl(0.15, 0.15, 0.7, 10, m.metal, [0, y, z + 0.2], 'z'));
        g.add(cyl(0.12, 0.17, 0.15, 10, M.negro(), [0, y, z - 0.2], 'z'));
        g.add(mesh(new THREE.ConeGeometry(0.15, 0.6, 8), M.llama(), [0, y, z - 0.55], [-Math.PI / 2, 0, 0]));
        g.add(mesh(new THREE.ConeGeometry(0.08, 0.35, 8), M.llamaInt(), [0, y, z - 0.5], [-Math.PI / 2, 0, 0]));
        g.add(pair((sx) => box(0.02, 0.2, 0.25, m.rojo, [sx * 0.17, y, z + 0.1], [0, 0, sx * 0.3])));
        g.add(box(0.06, 0.25, 0.1, m.metal, [0, y - 0.2, z + 0.3]));
        return g;
      },
    },
    ventilador: {
      nombre: 'Ventilador de aerodeslizador',
      construir: (s, m) => {
        const c = s.cola[4];
        const r = roof(s);
        const y = Math.max(c.y, r.y - 0.2) + 0.35, z = c.z - 0.15;
        const g = new THREE.Group();
        g.add(mesh(new THREE.TorusGeometry(0.4, 0.035, 4, 12), m.metal, [0, y, z]));
        for (let i = 0; i < 4; i++) g.add(box(0.06, 0.65, 0.02, m.accesorio, [0, y, z], [0, 0, (i * Math.PI) / 4 + 0.3]));
        g.add(cyl(0.06, 0.06, 0.1, 8, m.plastico, [0, y, z], 'z'));
        g.add(pair((sx) => tube([sx * 0.3, c.y - 0.05, c.z + 0.1], [sx * 0.3, y - 0.28, z], 0.025, m.metal)));
        return g;
      },
    },
    bandera: {
      nombre: 'Bandera',
      construir: (s, m) => {
        const c = s.cola[3];
        const x = -c.x * 0.9, y = c.y, z = c.z + 0.05;
        const g = new THREE.Group();
        g.add(tube([x, y, z], [x, y + 1.3, z], 0.012, m.metal, 4));
        const flag = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 0.3), new THREE.Vector2(-0.5, 0.15)]);
        const f = mesh(new THREE.ShapeGeometry(flag), m.rojo, [x, y + 0.98, z], [0, Math.PI / 2, 0]);
        f.material.side = THREE.DoubleSide;
        g.add(f);
        return g;
      },
    },
    globo: {
      nombre: 'Globo',
      construir: (s, m) => {
        const c = s.cola[3];
        const x = -c.x * 0.8, y = c.y, z = c.z + 0.05;
        const g = new THREE.Group();
        g.add(tube([x, y, z], [x - 0.1, y + 1.0, z - 0.15], 0.005, M.blanco(), 4));
        g.add(mesh(new THREE.IcosahedronGeometry(0.22, 1), m.rojo, [x - 0.1, y + 1.22, z - 0.15], null, [1, 1.15, 1]));
        g.add(mesh(new THREE.ConeGeometry(0.04, 0.05, 5), m.rojo, [x - 0.1, y + 0.99, z - 0.15]));
        return g;
      },
    },
    diablo: {
      nombre: 'Cola de diablo',
      construir: (s, m) => {
        const c = s.cola[4];
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const t = i / 8;
          pts.push(new V3(Math.sin(t * 4) * 0.1, c.y - 0.05 + Math.sin(t * Math.PI) * 0.35, c.z - 0.05 - t * 0.7));
        }
        const g = new THREE.Group();
        for (let i = 1; i < pts.length; i++) g.add(tube(pts[i - 1].toArray(), pts[i].toArray(), 0.025, m.rojo));
        g.add(mesh(new THREE.ConeGeometry(0.1, 0.18, 3), m.rojo, pts[pts.length - 1].toArray(), [-Math.PI / 2, 0, 0], [1, 1, 0.3]));
        return g;
      },
    },
  },
};

export const alas = {
  nombre: 'Alas',
  orden: 93,
  variantes: {
    avion: {
      nombre: 'De avión',
      construir: (s, m) => {
        const p = s.body[2][2];
        const zc = (s.cab[1][1].z + s.cab[2][1].z) / 2;
        return pair((sx) => {
          const g = new THREE.Group();
          const x = sx * (s.ancho + 0.45);
          g.add(box(0.9, 0.04, 0.55, m.pintura, [x, p.y, zc], [0, sx * 0.35, sx * 0.05]));
          g.add(box(0.04, 0.2, 0.3, m.pintura, [x + sx * 0.44, p.y + 0.09, zc - 0.15]));
          g.add(box(0.06, 0.02, 0.06, m.piloto, [x + sx * 0.44, p.y + 0.02, zc + 0.12]));
          return g;
        });
      },
    },
    angel: {
      nombre: 'De ángel',
      // Plumas en abanico que salen del borde del techo.
      construir: (s) => {
        const r = roof(s);
        return pair((sx) => {
          const g = new THREE.Group();
          g.position.set(sx * r.w * 0.95, r.y - 0.04, r.z);
          g.scale.x = sx;
          const largos = [1.1, 0.95, 0.8, 0.65, 0.5];
          largos.forEach((L, i) => {
            const pluma = new THREE.Group();
            pluma.rotation.z = -0.05 + i * 0.22;
            pluma.position.z = 0.12 - i * 0.07;
            pluma.add(box(L, 0.035, 0.2, M.blanco(), [L / 2, 0, 0], [0.15, 0, 0]));
            g.add(pluma);
          });
          return g;
        });
      },
    },
    murcielago: {
      nombre: 'De murciélago',
      construir: (s) => {
        const p = s.body[2][2];
        const zc = (s.cab[1][1].z + s.cab[2][1].z) / 2;
        const borde = [[0, 0.3], [0.45, 0.4], [0.95, 0.5], [0.8, 0.1], [0.6, 0.2], [0.4, -0.08], [0.2, 0.02], [0, -0.3]];
        const geo = new THREE.ShapeGeometry(new THREE.Shape(borde.map(([x, y]) => new THREE.Vector2(x, y))));
        return pair((sx) => {
          const g = new THREE.Group();
          g.position.set(sx * (s.ancho - 0.05), p.y + 0.05, zc);
          g.scale.x = sx;
          g.rotation.z = sx * 0.3;
          g.add(mesh(geo, M.murcielago(), [0, 0, 0], [-Math.PI / 2, 0, 0]));
          return g;
        });
      },
    },
    mariposa: {
      nombre: 'De mariposa',
      construir: (s) => {
        const r = roof(s);
        return pair((sx) => {
          const g = new THREE.Group();
          g.position.set(sx * r.w * 0.9, r.y, r.z);
          g.scale.x = sx;
          g.rotation.y = 0.5;
          g.add(mesh(new THREE.CircleGeometry(0.3, 10), M.ala(), [0.3, 0.24, 0.06]));
          g.add(mesh(new THREE.CircleGeometry(0.2, 10), M.morado(), [0.24, -0.02, -0.04]));
          g.add(mesh(new THREE.CircleGeometry(0.09, 8), M.morado(), [0.36, 0.3, 0.07]));
          return g;
        });
      },
    },
  },
};

export const bujes = {
  nombre: 'Bujes de rueda',
  orden: 94,
  variantes: {
    pinchos: {
      nombre: 'Pinchos',
      construir: (s, m, car) => {
        const { radio: R, ancho: W, x, z } = s.ruedas;
        const y = R - car.body.position.y;
        const g = new THREE.Group();
        for (const zz of z) g.add(pair((sx) => mesh(new THREE.ConeGeometry(0.05, 0.3, 6), m.cromo, [sx * (x + W / 2 + 0.15), y, zz], [0, 0, sx * -Math.PI / 2])));
        return g;
      },
    },
    molinillos: {
      nombre: 'Molinillos',
      construir: (s, m, car) => {
        const { radio: R, ancho: W, x, z } = s.ruedas;
        const y = R - car.body.position.y;
        const g = new THREE.Group();
        for (const zz of z) {
          g.add(pair((sx) => {
            const h = new THREE.Group();
            const xx = sx * (x + W / 2 + 0.05);
            for (let i = 0; i < 4; i++) {
              const a = (i / 4) * Math.PI * 2;
              h.add(box(0.02, 0.18, 0.08, i % 2 ? m.rojo : m.accesorio, [xx, y + Math.cos(a) * 0.1, zz + Math.sin(a) * 0.1], [a, 0, 0]));
            }
            return h;
          }));
        }
        return g;
      },
    },
    cuchillas: {
      nombre: 'Cuchillas',
      construir: (s, m, car) => {
        const { radio: R, ancho: W, x, z } = s.ruedas;
        const y = R - car.body.position.y;
        const g = new THREE.Group();
        for (const zz of z) {
          g.add(pair((sx) => {
            const h = new THREE.Group();
            h.add(cyl(0.06, 0.08, 0.08, 8, m.metal, [sx * (x + W / 2 + 0.04), y, zz], 'x'));
            h.add(box(0.45, 0.02, 0.07, m.cromo, [sx * (x + W / 2 + 0.3), y, zz]));
            return h;
          }));
        }
        return g;
      },
    },
    tapacubos: {
      nombre: 'Tapacubos dorados',
      construir: (s, m, car) => {
        const { radio: R, ancho: W, x, z } = s.ruedas;
        const y = R - car.body.position.y;
        const g = new THREE.Group();
        for (const zz of z) {
          g.add(pair((sx) => {
            const h = new THREE.Group();
            h.add(cyl(R * 0.6, R * 0.6, 0.03, 12, M.oro(), [sx * (x + W / 2 + 0.02), y, zz], 'x'));
            h.add(mesh(new THREE.ConeGeometry(R * 0.2, 0.08, 8), M.oro(), [sx * (x + W / 2 + 0.07), y, zz], [0, 0, sx * -Math.PI / 2]));
            return h;
          }));
        }
        return g;
      },
    },
  },
};

/** Neón bajo el coche: tira de luz y reflejo en el suelo. */
function neon(color) {
  return {
    nombre: { '#22a7ff': 'Azul', '#ff3fb4': 'Rosa', '#39ff6a': 'Verde', '#b44bff': 'Morado', '#ffd21a': 'Amarillo', '#ff2a2a': 'Rojo', '#f2f6ff': 'Blanco' }[color],
    construir: (s, m, car) => {
      const tira = mat(`neon${color}`, () => new THREE.MeshBasicMaterial({ color }));
      const brillo = mat(`brillo${color}`, () => new THREE.MeshBasicMaterial({ color, alphaMap: mat('halo', () => radialTexture(0.15, 1)), transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending }));
      const b = car.byId.bajos.verts;
      const L = b[0][0].z - b[b.length - 1][0].z, zc = (b[0][0].z + b[b.length - 1][0].z) / 2;
      const W = b[1][1].x * 2, y = b[1][0].y - 0.02;
      const g = new THREE.Group();
      g.add(pair((sx) => box(0.03, 0.02, L * 0.9, tira, [sx * W / 2, y, zc])));
      g.add(box(W, 0.02, 0.03, tira, [0, y, zc + L * 0.45]));
      g.add(box(W, 0.02, 0.03, tira, [0, y, zc - L * 0.45]));
      const glow = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.4, L + 1.2), brillo);
      glow.rotation.x = -Math.PI / 2;
      glow.position.set(0, 0.006 - car.body.position.y, zc);
      glow.castShadow = false;
      glow.renderOrder = 2;
      glow.userData.sinSombra = true;
      g.add(glow);
      return g;
    },
  };
}

export const neones = {
  nombre: 'Neón bajo el coche',
  orden: 59,
  variantes: {
    azul: neon('#22a7ff'),
    rosa: neon('#ff3fb4'),
    verde: neon('#39ff6a'),
    morado: neon('#b44bff'),
    amarillo: neon('#ffd21a'),
    rojo: neon('#ff2a2a'),
    blanco: neon('#f2f6ff'),
  },
};
