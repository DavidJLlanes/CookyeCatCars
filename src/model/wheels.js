import * as THREE from 'three';

// Ruedas: neumático común y diseños de llanta intercambiables.
//
// Para añadir un diseño de llanta: añade una entrada a RIM_STYLES con una
// función que dibuje la cara de la llanta (radios, cubo…) en el plano YZ,
// mirando hacia +X. Aparece sola en el selector de la interfaz.

const spokeRing = (count, build) => {
  const g = new THREE.Group();
  for (let i = 0; i < count; i++) {
    const holder = new THREE.Group();
    holder.rotation.x = (i / count) * Math.PI * 2;
    holder.add(build(i));
    g.add(holder);
  }
  return g;
};

export const RIM_STYLES = {
  cincoRadios: {
    nombre: 'Cinco radios',
    build: (r, m) => spokeRing(5, () => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.035, r * 0.8, r * 0.2), m.llanta);
      s.position.y = r * 0.5;
      return s;
    }),
  },
  multirradio: {
    nombre: 'Multirradio',
    build: (r, m) => spokeRing(10, (i) => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, r * 0.8, r * 0.07), m.llanta);
      s.position.y = r * 0.5;
      s.rotation.x = i % 2 ? 0.12 : -0.12;
      return s;
    }),
  },
  turbina: {
    nombre: 'Turbina',
    build: (r, m) => spokeRing(14, () => {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.03, r * 0.72, r * 0.1), m.llanta);
      s.position.y = r * 0.52;
      s.rotation.x = 0.45;
      return s;
    }),
  },
  malla: {
    nombre: 'Malla (BBS)',
    build: (r, m) => {
      const g = new THREE.Group();
      for (const tilt of [0.42, -0.42]) {
        g.add(spokeRing(10, () => {
          const s = new THREE.Mesh(new THREE.BoxGeometry(0.025, r * 0.82, 0.018), m.llanta);
          s.position.y = r * 0.5;
          s.rotation.x = tilt;
          return s;
        }));
      }
      return g;
    },
  },
  acero: {
    nombre: 'Acero',
    build: (r, m) => {
      const g = new THREE.Group();
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.95, r * 0.95, 0.025, 40), m.llanta);
      disc.rotation.z = Math.PI / 2;
      g.add(disc);
      g.add(spokeRing(6, () => {
        const hole = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.1, r * 0.1, 0.03, 16), m.interior);
        hole.rotation.z = Math.PI / 2;
        hole.position.set(0.004, r * 0.62, 0);
        return hole;
      }));
      return g;
    },
  },
};

/** Rueda completa. Eje en X, cara de la llanta hacia +X. */
export function buildWheel(radius, width, mats, style = 'cincoRadios') {
  const g = new THREE.Group();
  const rimR = radius * 0.68;
  const hw = width / 2;

  // Neumático: perfil girado alrededor del eje.
  const prof = [new THREE.Vector2(rimR, -hw * 0.85)];
  for (let i = 0; i <= 12; i++) {
    const a = -Math.PI / 2 + (i / 12) * Math.PI;
    prof.push(new THREE.Vector2(rimR + (radius - rimR) * (0.55 + 0.45 * Math.cos(a)), Math.sin(a) * hw));
  }
  prof.push(new THREE.Vector2(rimR, hw * 0.85));
  const tireGeo = new THREE.LatheGeometry(prof, 56);
  tireGeo.rotateZ(-Math.PI / 2);
  const tire = new THREE.Mesh(tireGeo, mats.neumatico);
  tire.castShadow = true;
  g.add(tire);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(rimR, rimR, width * 0.82, 40, 1, true), mats.interior);
  barrel.rotation.z = Math.PI / 2;
  g.add(barrel);

  const face = new THREE.Group();
  const lip = new THREE.Mesh(new THREE.TorusGeometry(rimR - 0.012, 0.014, 8, 48), mats.llanta);
  lip.rotation.y = Math.PI / 2;
  face.add(lip);
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.26, 0.05, 20), mats.llanta);
  hub.rotation.z = Math.PI / 2;
  hub.position.x = 0.01;
  face.add(hub);
  face.add((RIM_STYLES[style] ?? RIM_STYLES.cincoRadios).build(rimR, mats));
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(rimR * 0.8, rimR * 0.8, 0.02, 32), mats.freno);
  disc.rotation.z = Math.PI / 2;
  disc.position.x = -0.05;
  face.add(disc);
  const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.05, rimR * 0.45, rimR * 0.25), mats.pinza);
  caliper.position.set(-0.03, rimR * 0.62, rimR * 0.2);
  face.add(caliper);
  face.position.x = width * 0.36;
  g.add(face);
  return g;
}
