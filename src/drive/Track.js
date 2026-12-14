import * as THREE from 'three';

// Circuito sencillo para el modo conducir: un anillo de asfalto con piano
// rojo y blanco, línea discontinua, conos y la línea de salida. Todo
// low-poly, como el coche. Las medidas están en TRACK para cambiarlas.

export const TRACK = {
  radio: 8.6, // centro de la pista
  ancho: 4.2,
  limite: 17, // el coche no puede alejarse más del centro
  conos: 14,
};

export function buildTrack() {
  const { radio: R, ancho: W } = TRACK;
  const g = new THREE.Group();
  const std = (color, extra) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra });

  // Césped alrededor (debajo de la pista; la sombra del coche cae encima).
  const grass = new THREE.Mesh(new THREE.CircleGeometry(TRACK.limite + 3, 72), std('#86b85e', { roughness: 1 }));
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = 0.001;
  grass.receiveShadow = true;
  g.add(grass);

  const asphalt = new THREE.Mesh(new THREE.RingGeometry(R - W / 2, R + W / 2, 96, 1), std('#3a3d42'));
  asphalt.rotation.x = -Math.PI / 2;
  asphalt.position.y = 0.004;
  asphalt.receiveShadow = true;
  g.add(asphalt);

  // Pianos en los dos bordes y línea central discontinua.
  const n = 64;
  const kerbR = std('#d21f26'), kerbW = std('#f4f4f0'), line = std('#f4f4f0', { roughness: 0.6 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    for (const r of [R - W / 2 - 0.15, R + W / 2 + 0.15]) {
      const k = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, (2 * Math.PI * r) / n + 0.01), i % 2 ? kerbR : kerbW);
      k.position.set(Math.cos(a) * r, 0.015, Math.sin(a) * r);
      k.rotation.y = -a;
      k.receiveShadow = true;
      g.add(k);
    }
    if (i % 2 === 0) {
      const d = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.01, (2 * Math.PI * R) / n), line);
      d.position.set(Math.cos(a) * R, 0.009, Math.sin(a) * R);
      d.rotation.y = -a;
      g.add(d);
    }
  }

  // Línea de salida a cuadros (en x positivo, donde arranca el coche).
  const black = std('#15171c');
  for (let i = 0; i < 14; i++) for (let j = 0; j < 2; j++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(W / 14, 0.012, 0.3), (i + j) % 2 ? black : kerbW);
    c.position.set(R - W / 2 + (i + 0.5) * (W / 14), 0.01, -1.2 - j * 0.3);
    g.add(c);
  }

  // Conos por fuera y por dentro.
  const cone = std('#ff7a00'), band = std('#f4f4f0');
  for (let i = 0; i < TRACK.conos; i++) {
    const a = (i / TRACK.conos) * Math.PI * 2 + 0.2;
    const r = i % 2 ? R + W / 2 + 0.9 : R - W / 2 - 0.9;
    const c = new THREE.Group();
    c.add(new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.5, 8), cone));
    const b = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.08, 8), band);
    b.position.y = 0.02;
    c.add(b);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.4), cone);
    foot.position.y = -0.23;
    c.add(foot);
    c.position.set(Math.cos(a) * r, 0.27, Math.sin(a) * r);
    c.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.add(c);
  }
  return g;
}

/** ¿Está el punto (x, z) sobre el asfalto? */
export function onTrack(x, z) {
  const r = Math.hypot(x, z);
  return Math.abs(r - TRACK.radio) < TRACK.ancho / 2 + 0.2;
}
