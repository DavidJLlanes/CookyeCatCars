import * as THREE from 'three';

// Aspecto del estilo visual (ver model/style.js → aspecto).
//
// Se aplica sobre lo que haya en el coche y en las piezas sin que esos
// módulos sepan nada: cada fotograma recorre sus grupos y
// - toon: cambia cada material por su versión de tonos planos (y copia color,
//   texturas y brillo del original, así el panel sigue funcionando);
// - contorno: añade a cada malla una copia negra un poco hinchada y vista por
//   dentro (técnica de casco invertido), que comparte la geometría y por eso
//   sigue la deformación;
// - facetado: carrocería de pocas caras (CarModel.setFaceted) y sombreado plano.
//
// Para añadir un efecto: un campo nuevo en aspecto y su tratamiento en update().

/** Rampa de 3 tonos para el sombreado de dibujo animado. */
function toonRamp() {
  const data = new Uint8Array([95, 95, 95, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(data, 3, 1, THREE.RGBAFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  return tex;
}

const COPY = ['map', 'emissiveMap', 'alphaMap', 'alphaTest', 'transparent', 'opacity', 'side', 'visible', 'depthWrite', 'polygonOffset', 'polygonOffsetFactor', 'blending', 'toneMapped'];

export class Look {
  constructor(app) {
    this.app = app;
    this.aspecto = {};
    this.ramp = toonRamp();
    this.toon = new Map(); // material original → material toon
    this.outlineMat = null;
    // El sombreado toon no usa el entorno: le damos luz de relleno.
    this.fill = new THREE.HemisphereLight('#ffffff', '#5a5f73', 1.0);
    app.viewport.beforeRender.add(() => this.update());
  }

  /** Cambia de aspecto (objeto aspecto de un estilo). */
  set(aspecto = {}) {
    this.aspecto = aspecto;
    this.outlineMat = aspecto.contorno ? this.makeOutline(aspecto.contorno) : null;
    if (aspecto.toon) this.app.viewport.scene.add(this.fill);
    else this.fill.removeFromParent();
    // Con tonos planos, el sesgo normal de la sombra evita rayas en la chapa.
    this.app.viewport.scene.traverse((o) => {
      if (!o.isDirectionalLight || !o.shadow) return;
      o.userData.normalBias ??= o.shadow.normalBias;
      o.shadow.normalBias = aspecto.toon ? 0.03 : o.userData.normalBias;
    });
    for (const root of this.roots()) this.restore(root);
    this.setFlat(!!aspecto.facetado);
  }

  roots() {
    const { app } = this;
    return [app.car?.group, app.parts?.group].filter(Boolean);
  }

  makeOutline(grosor) {
    return new THREE.ShaderMaterial({
      uniforms: { grosor: { value: grosor }, color: { value: new THREE.Color('#0b0b10') } },
      vertexShader: `
        uniform float grosor;
        void main() {
          vec3 n = normalize(normal);
          // Grosor constante en el mundo aunque la pieza esté escalada.
          vec3 s = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), length(modelMatrix[2].xyz));
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position + n * grosor / s, 1.0);
        }`,
      fragmentShader: 'uniform vec3 color; void main() { gl_FragColor = vec4(color, 1.0); }',
      side: THREE.BackSide,
    });
  }

  toonOf(mat) {
    if (mat.userData.esToon || !mat.visible) return mat;
    let t = this.toon.get(mat);
    if (!t) {
      t = new THREE.MeshToonMaterial({ gradientMap: this.ramp });
      t.userData.esToon = true;
      t.userData.original = mat;
      this.toon.set(mat, t);
    }
    return t;
  }

  /** Copia lo que el panel cambia en los originales (color, texturas…). */
  sync() {
    for (const [o, t] of this.toon) {
      if (o.color) t.color.copy(o.color);
      // El metal se ve oscuro sin reflejos: lo aclaramos un poco.
      if (o.metalness > 0.5 && o.color) t.color.lerp(new THREE.Color('#ffffff'), 0.25);
      if (o.emissive) t.emissive.copy(o.emissive);
      t.emissiveIntensity = o.emissiveIntensity ?? 0;
      for (const k of COPY) if (o[k] !== undefined && t[k] !== o[k]) { t[k] = o[k]; t.needsUpdate = true; }
    }
  }

  /** Quita los efectos de un grupo (vuelve a los materiales originales). */
  restore(root) {
    const kill = [];
    root.traverse((o) => {
      if (o.userData.esContorno) kill.push(o);
      else if (o.isMesh) {
        if (Array.isArray(o.material)) o.material = o.material.map((m) => m.userData.original ?? m);
        else if (o.material?.userData.esToon) o.material = o.material.userData.original;
      }
    });
    for (const o of kill) o.parent.remove(o);
  }

  setFlat(on) {
    const mats = new Set();
    for (const root of this.roots()) root.traverse((o) => { if (o.isMesh) [o.material].flat().forEach((m) => mats.add(m)); });
    for (const m of [...mats, ...this.toon.values()]) {
      if (m.flatShading !== on && 'flatShading' in m) { m.flatShading = on; m.needsUpdate = true; }
    }
    this.app.car?.setFaceted?.(on);
  }

  update() {
    const a = this.aspecto;
    if (!a.toon && !a.contorno && !a.facetado) return;
    if (a.facetado && this.app.car && !this.app.car.faceted) this.setFlat(true);
    for (const root of this.roots()) {
      const meshes = [];
      root.traverse((o) => { if (o.isMesh && !o.userData.esContorno) meshes.push(o); });
      for (const o of meshes) {
        if (a.toon) {
          o.material = Array.isArray(o.material) ? o.material.map((m) => this.toonOf(m)) : this.toonOf(o.material);
        }
        if (this.outlineMat && !o.userData.contorno && this.wantsOutline(o)) {
          const line = new THREE.Mesh(o.geometry, this.outlineMat);
          line.userData.esContorno = true;
          line.raycast = () => {};
          line.castShadow = false;
          o.userData.contorno = line;
          o.add(line);
        }
        // Si la malla se oculta (p. ej. lo de serie sustituido), su contorno también.
        if (o.userData.contorno) o.userData.contorno.visible = this.visibleMesh(o);
      }
    }
    if (a.toon) this.sync();
  }

  visibleMesh(o) {
    const m = o.material;
    return Array.isArray(m) ? m.some((x) => x.visible) : m.visible !== false;
  }

  /** Sin contorno: parches finos (faros, lunas), transparentes y la carrocería oculta. */
  wantsOutline(o) {
    if (o.userData.detalle || !o.geometry?.attributes.normal) return false;
    if (o === this.app.car?.body && this.app.car.faceted) return false;
    const m = [o.material].flat()[0];
    const orig = m?.userData?.original ?? m;
    if (orig?.transparent || orig?.blending === THREE.AdditiveBlending) return false;
    if (o.geometry.attributes.position.count < 12) return false;
    return true;
  }
}
