import * as THREE from 'three';
import { pintable, roundedBox, ringShape, wrapShell, sweepPlan, noseOutline } from '../shapes.js';

// Paragolpes (defensas) delanteros y traseros. Cada uno es una carcasa que
// envuelve el morro o la zaga de la base y sustituye al de serie: ocupa la
// ranura 'paragolpesDelantero' o 'paragolpesTrasero' (se quita el anterior y
// se ocultan la toma o el difusor de serie). El formato de una pieza está
// explicado en ../catalog.js.
//
// Para añadir un estilo: añade bumper(lado, id, nombre, { perfil, alto,
// acabado, extras }). perfil(v) es cuánto sale de la chapa a cada altura
// (v = 0 abajo, 1 arriba); alto, la fracción del frontal que cubre; extras(g,
// B, m) añade tomas, labios, cromados… usando las medidas de B (ver measure).

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const mallaOscura = new THREE.MeshStandardMaterial({ color: '#2a2c30', metalness: 0.5, roughness: 0.5, side: THREE.DoubleSide });
const fondo = new THREE.MeshStandardMaterial({ color: '#08090b', roughness: 0.8, side: THREE.DoubleSide });
const rojoGancho = new THREE.MeshStandardMaterial({ color: '#d0141a', roughness: 0.35, metalness: 0.2 });
const catadioptrico = new THREE.MeshPhysicalMaterial({ color: '#7a0008', emissive: '#c8000f', emissiveIntensity: 0.7, roughness: 0.1, clearcoat: 1 });
const luzNiebla = new THREE.MeshStandardMaterial({ color: '#ff3030', emissive: '#ff0000', emissiveIntensity: 1.4 });

/** Medidas del paragolpes de una base. */
function measure(f, lado, alto) {
  const tEnd = lado > 0 ? 0.002 : 0.998;
  const tRef = lado > 0 ? 0.005 : 0.995;
  const bot = f.bajos(tRef);
  const deck = f.cubierta(lado > 0 ? 0.01 : 0.99);
  const y0 = bot - 0.02;
  const y1 = bot + (deck - bot) * alto;
  const z0 = f.zAt(lado > 0 ? 0 : 1);
  const w0 = f.superficie(tEnd, (y0 + y1) / 2)[0];
  return { lado, tEnd, bot, y0, y1, yRef: bot, z0, w0, H: y1 - y0 };
}

/**
 * Coloca un objeto sobre la cara del paragolpes a la altura relativa v y en x,
 * sobresaliendo «sale» metros. El objeto se monta mirando a +Z y se gira solo
 * en la zaga.
 */
function onFace(obj, f, B, perfil, v, x, sale = 0.004) {
  const y = B.y0 + B.H * v;
  const z = f.superficie(B.tEnd, y)[1] - B.z0 + B.lado * (perfil(v) + sale);
  obj.position.set(x, y - B.yRef, z);
  if (B.lado < 0) obj.rotation.y = Math.PI;
  return obj;
}

/**
 * Toma de aire: marco negro saliente con fondo, malla y lamas. Se monta sobre
 * la cara del paragolpes (z = 0 es la chapa), así que todo queda por delante.
 */
function intake(w, h, r = 0.02) {
  const g = new THREE.Group();
  const geo = new THREE.ExtrudeGeometry(ringShape(w, h, Math.min(r, h / 2 - 0.002), 0.014), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
  geo.translate(0, 0, -0.012); // sobresale ~2,5 cm
  const frame = new THREE.Mesh(geo, fondo);
  frame.castShadow = true;
  const back = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.02, h - 0.02), fondo);
  back.position.z = 0.002;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w - 0.024, h - 0.024), mallaOscura);
  mesh.position.z = 0.008;
  g.add(frame, back, mesh);
  // Lamas horizontales para que la malla tenga cuerpo.
  const n = Math.max(1, Math.floor(h / 0.035));
  for (let i = 1; i < n; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w - 0.03, 0.006, 0.02), fondo);
    s.position.set(0, -h / 2 + (h * i) / n, 0.012);
    g.add(s);
  }
  return g;
}

/** Barra que sigue el contorno a una altura, con perfil [fuera, arriba]. */
function band(f, B, v, profile, material, hasta = 0.1) {
  const y = B.y0 + B.H * v;
  const path = noseOutline(f, { lado: B.lado, hasta, altura: y });
  // noseOutline no lleva la inclinación: la añade la propia altura.
  const dz = f.superficie(B.tEnd, y)[1] - B.z0;
  const mesh = sweepPlan(path.map(([x, z]) => [x, z + dz]), profile.map(([o, h]) => [o, h + y - B.yRef]), material, [0, -B.lado * 0.5]);
  return mesh;
}

function bumper(lado, id, nombre, { perfil, alto = 0.27, acabado = 'carroceria', hasta = 0.13, extras }) {
  return {
    id,
    nombre,
    categoria: 'Paragolpes',
    ranura: lado > 0 ? 'paragolpesDelantero' : 'paragolpesTrasero',
    acabado,
    anclaje: (f) => ({ punto: V(0, f.bajos(lado > 0 ? 0.005 : 0.995), f.zAt(lado > 0 ? 0 : 1)) }),
    construir: (f, m) => {
      const B = measure(f, lado, alto);
      const g = new THREE.Group();
      g.add(pintable(wrapShell(f, { lado, hasta, y0: B.y0, y1: B.y1, yRef: B.yRef, perfil, material: m.base })));
      extras?.(g, B, m, f, perfil);
      return g;
    },
  };
}

const bulto = (base, extra) => (v) => base + extra * Math.sin(Math.PI * Math.min(1, v * 1.1));

export default [
  // --- Delanteros -----------------------------------------------------------
  bumper(1, 'paragolpesDeportivo', 'Paragolpes delantero deportivo', {
    perfil: bulto(0.025, 0.02),
    extras: (g, B, m, f, p) => {
      g.add(onFace(intake(B.w0 * 0.95, B.H * 0.42), f, B, p, 0.42, 0));
      for (const s of [-1, 1]) g.add(onFace(intake(B.w0 * 0.3, B.H * 0.5, 0.03), f, B, p, 0.5, s * B.w0 * 0.74));
      g.add(band(f, B, 0, [[-0.02, 0.01], [0.06, 0.004], [0.065, -0.008], [-0.02, -0.014]], m.negroBrillo, 0.08));
    },
  }),
  bumper(1, 'paragolpesRacing', 'Paragolpes delantero racing', {
    perfil: (v) => 0.016 + 0.05 * (1 - v) ** 1.5,
    alto: 0.3,
    extras: (g, B, m, f, p) => {
      g.add(onFace(intake(B.w0 * 1.25, B.H * 0.55, 0.03), f, B, p, 0.45, 0));
      for (const s of [-1, 1]) {
        g.add(onFace(intake(B.w0 * 0.24, B.H * 0.62, 0.04), f, B, p, 0.48, s * B.w0 * 0.82));
        const fin = roundedBox(0.16, 0.012, 0.09, 0.004, m.carbono);
        fin.rotation.z = s * 0.18;
        g.add(onFace(fin, f, B, p, 0.72, s * B.w0 * 0.86, 0.03));
      }
      g.add(band(f, B, 0, [[-0.03, 0.008], [0.13, 0.004], [0.14, -0.01], [-0.03, -0.016]], m.carbono, 0.1));
    },
  }),
  bumper(1, 'paragolpesClasico', 'Paragolpes delantero clásico cromado', {
    perfil: bulto(0.012, 0.012),
    alto: 0.24,
    extras: (g, B, m, f, p) => {
      g.add(band(f, B, 0.55, [[-0.01, -0.035], [0.045, -0.03], [0.065, 0], [0.045, 0.03], [-0.01, 0.035]], m.cromo, 0.11));
      for (const s of [-1, 1]) {
        const guard = roundedBox(0.05, B.H * 0.9, 0.06, 0.02, m.negroBrillo);
        g.add(onFace(guard, f, B, p, 0.55, s * B.w0 * 0.42, 0.04));
      }
      g.add(onFace(intake(B.w0 * 0.6, B.H * 0.22, 0.01), f, B, p, 0.18, 0));
    },
  }),
  bumper(1, 'paragolpesTodoterreno', 'Paragolpes delantero todoterreno', {
    perfil: (v) => (v < 0.12 ? 0.04 + v * 0.3 : 0.075),
    alto: 0.32,
    acabado: 'plastico',
    hasta: 0.12,
    extras: (g, B, m, f, p) => {
      // Placa de protección, ganchos de remolque, cabrestante y luces LED.
      // La placa va bajo el morro, inclinada, asomando solo por delante.
      const skid = roundedBox(B.w0 * 1.1, 0.012, 0.24, 0.005, m.llanta);
      onFace(skid, f, B, p, 0, 0, -0.1);
      skid.rotation.x = -0.3;
      skid.position.y -= 0.02;
      g.add(skid);
      for (const s of [-1, 1]) {
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.011, 10, 24), rojoGancho);
        hook.rotation.x = Math.PI / 2;
        g.add(onFace(hook, f, B, p, 0.3, s * B.w0 * 0.55, 0.03));
        const led = roundedBox(0.14, 0.04, 0.02, 0.008, m.led);
        g.add(onFace(led, f, B, p, 0.72, s * B.w0 * 0.68, 0.006));
      }
      const winch = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, B.w0 * 0.55, 20), m.negroBrillo);
      winch.rotation.z = Math.PI / 2;
      g.add(onFace(winch, f, B, p, 0.55, 0, 0.03));
      const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, B.w0 * 0.3, 20), m.cromo);
      drum.rotation.z = Math.PI / 2;
      g.add(onFace(drum, f, B, p, 0.55, 0, 0.03));
    },
  }),
  bumper(1, 'paragolpesLimpio', 'Paragolpes delantero liso', {
    perfil: bulto(0.018, 0.016),
    extras: (g, B, m, f, p) => {
      g.add(onFace(intake(B.w0 * 1.5, 0.035, 0.012), f, B, p, 0.62, 0));
      g.add(onFace(intake(B.w0 * 0.7, B.H * 0.22, 0.02), f, B, p, 0.22, 0));
    },
  }),

  // --- Traseros ---------------------------------------------------------------
  bumper(-1, 'traseroDeportivo', 'Paragolpes trasero deportivo', {
    perfil: bulto(0.022, 0.016),
    alto: 0.3,
    extras: (g, B, m, f, p) => {
      g.add(onFace(intake(B.w0 * 1.2, B.H * 0.32, 0.02), f, B, p, 0.2, 0));
      for (let i = 0; i < 4; i++) {
        const fin = roundedBox(0.012, B.H * 0.3, 0.1, 0.004, fondo);
        g.add(onFace(fin, f, B, p, 0.2, (i - 1.5) * B.w0 * 0.3, 0.02));
      }
      for (const s of [-1, 1]) g.add(onFace(roundedBox(0.16, 0.03, 0.012, 0.008, catadioptrico), f, B, p, 0.62, s * B.w0 * 0.78));
    },
  }),
  bumper(-1, 'traseroRacing', 'Paragolpes trasero racing', {
    perfil: (v) => 0.016 + 0.04 * (1 - v) ** 1.5,
    alto: 0.32,
    extras: (g, B, m, f, p) => {
      g.add(onFace(intake(B.w0 * 1.55, B.H * 0.42, 0.02), f, B, p, 0.24, 0));
      // Difusor: placa de carbono bajo el paragolpes con aletas encima.
      g.add(onFace(roundedBox(B.w0 * 1.5, 0.014, 0.16, 0.005, m.carbono), f, B, p, 0.02, 0, 0.03));
      for (let i = 0; i < 6; i++) {
        const fin = roundedBox(0.014, B.H * 0.4, 0.14, 0.004, m.carbono);
        g.add(onFace(fin, f, B, p, 0.22, (i - 2.5) * B.w0 * 0.26, 0.03));
      }
      g.add(onFace(roundedBox(0.09, 0.07, 0.02, 0.01, luzNiebla), f, B, p, 0.62, 0));
      for (const s of [-1, 1]) g.add(onFace(intake(B.w0 * 0.22, B.H * 0.4, 0.02), f, B, p, 0.6, s * B.w0 * 0.8));
    },
  }),
  bumper(-1, 'traseroClasico', 'Paragolpes trasero clásico cromado', {
    perfil: bulto(0.012, 0.012),
    alto: 0.26,
    extras: (g, B, m, f, p) => {
      g.add(band(f, B, 0.55, [[-0.01, -0.035], [0.045, -0.03], [0.065, 0], [0.045, 0.03], [-0.01, 0.035]], m.cromo, 0.11));
      for (const s of [-1, 1]) g.add(onFace(roundedBox(0.05, B.H * 0.9, 0.06, 0.02, m.negroBrillo), f, B, p, 0.55, s * B.w0 * 0.42, 0.04));
    },
  }),
  bumper(-1, 'traseroTodoterreno', 'Paragolpes trasero todoterreno', {
    perfil: (v) => (v < 0.12 ? 0.04 + v * 0.3 : 0.075),
    alto: 0.32,
    acabado: 'plastico',
    hasta: 0.12,
    extras: (g, B, m, f, p) => {
      // Peldaño de aluminio arriba, bola de remolque y ganchos.
      const step = roundedBox(B.w0 * 1.3, 0.016, 0.1, 0.006, m.cromo);
      g.add(onFace(step, f, B, p, 0.98, 0, 0.0));
      const hitch = new THREE.Group();
      const bar = roundedBox(0.05, 0.05, 0.14, 0.01, m.negroBrillo);
      bar.position.z = 0.07;
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.03, 20, 14), m.cromo);
      ball.position.set(0, 0.05, 0.12);
      hitch.add(bar, ball);
      g.add(onFace(hitch, f, B, p, 0.3, 0, 0));
      for (const s of [-1, 1]) {
        const hook = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.01, 10, 24), rojoGancho);
        hook.rotation.x = Math.PI / 2;
        g.add(onFace(hook, f, B, p, 0.3, s * B.w0 * 0.6, 0.03));
        g.add(onFace(roundedBox(0.1, 0.035, 0.012, 0.008, catadioptrico), f, B, p, 0.65, s * B.w0 * 0.8));
      }
    },
  }),
  bumper(-1, 'traseroLimpio', 'Paragolpes trasero liso', {
    perfil: bulto(0.018, 0.014),
    extras: (g, B, m, f, p) => {
      g.add(onFace(roundedBox(B.w0 * 1.6, 0.022, 0.012, 0.008, catadioptrico), f, B, p, 0.6, 0));
      g.add(onFace(intake(B.w0 * 1.1, B.H * 0.2, 0.015), f, B, p, 0.16, 0));
    },
  }),
];
