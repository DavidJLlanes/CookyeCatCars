import { download, slug } from './files.js';
import { saveImage } from './saveImage.js';

// Exportar el coche como modelo 3D (GLB para Blender, STL para impresión 3D)
// y capturas de imagen. Las ayudas del editor se ocultan mientras tanto.

/** Oculta puntos, gizmo y rejilla; devuelve la función que los restaura. */
export function hideHelpers(app) {
  const list = [app.handles.group, app.handles.tc.getHelper(), app.viewport.grid];
  const prev = list.map((o) => o.visible);
  list.forEach((o) => { o.visible = false; });
  return () => list.forEach((o, i) => { o.visible = prev[i]; });
}

// Los exportadores se descargan al usarlos (no hacen falta para diseñar).
export async function exportGLB(app) {
  const { GLTFExporter } = await import('three/addons/exporters/GLTFExporter.js');
  const restore = hideHelpers(app);
  try {
    const glb = await new GLTFExporter().parseAsync(app.car.group, { binary: true, onlyVisible: true });
    download(new Blob([glb], { type: 'model/gltf-binary' }), `${slug(app.design.nombre)}.glb`);
  } finally {
    restore();
  }
}

export async function exportSTL(app) {
  const { STLExporter } = await import('three/addons/exporters/STLExporter.js');
  const restore = hideHelpers(app);
  try {
    const data = new STLExporter().parse(app.car.group, { binary: true });
    download(new Blob([data], { type: 'model/stl' }), `${slug(app.design.nombre)}.stl`);
  } finally {
    restore();
  }
}

/** Imagen PNG de la vista actual, a `scale` veces la resolución de pantalla. */
export function capture(app, { scale = 2 } = {}) {
  return photo(app, { escala: scale });
}

/** Opciones de las fotos (el panel las cambia; la barra usa las mismas). */
export const PHOTO = {
  encuadre: 'actual', // 'actual' o una clave de VIEWS (core/Viewport.js)
  transparente: false,
  marco: false,
  escala: 2,
};

/**
 * Foto del coche: encuadre preparado, fondo transparente opcional y marco
 * con el nombre. La guarda (en móvil, a Fotos; ver io/saveImage.js) y
 * devuelve su data URL.
 */
export async function photo(app, opciones = {}) {
  const o = { ...PHOTO, ...opciones };
  const url = renderImage(app, o);
  const final = o.marco ? await addFrame(url, app.design.nombre, o.transparente) : url;
  await saveImage(final, `${slug(app.design.nombre)}.png`, { titulo: app.design.nombre, aviso: '📷 Foto guardada' });
  return final;
}

/**
 * Lado mayor de una foto, en píxeles. Más grande no se ve mejor y en móvil
 * puede pasar del límite de memoria del navegador (la imagen sale en blanco
 * o no se guarda).
 */
const LADO_MAX = 4096;

/** Dibuja la escena con las opciones de foto y devuelve el PNG (data URL). */
export function renderImage(app, { encuadre = 'actual', transparente = false, escala = 2 } = {}) {
  const vp = app.viewport;
  const { renderer, scene } = vp;
  const restore = hideHelpers(app);
  const back = encuadre !== 'actual' ? vp.frame(encuadre, app.car.group, 0.95) : null;
  const bg = scene.background;
  const floor = vp.floor.visible;
  if (transparente) {
    vp.showScenery(false);
    scene.background = null;
    vp.floor.visible = false;
  }
  const ratio = renderer.getPixelRatio();
  const lado = Math.max(window.innerWidth, window.innerHeight) * ratio;
  const tope = Math.min(LADO_MAX, renderer.capabilities.maxTextureSize ?? LADO_MAX);
  renderer.setPixelRatio(ratio * Math.max(1, Math.min(escala, tope / lado)));
  vp.render();
  const url = renderer.domElement.toDataURL('image/png');
  renderer.setPixelRatio(ratio);
  if (transparente) vp.showScenery(true);
  scene.background = bg;
  vp.floor.visible = floor;
  back?.();
  restore();
  vp.render();
  return url;
}

/** Marco de foto: franja de abajo con el nombre del coche y la marca. */
function addFrame(url, nombre, transparente) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const w = img.width, h = img.height;
      const band = Math.round(h * 0.13), pad = Math.round(h * 0.025);
      const c = document.createElement('canvas');
      c.width = w + pad * 2;
      c.height = h + pad + band;
      const g = c.getContext('2d');
      if (!transparente) {
        g.fillStyle = '#15171c';
        g.fillRect(0, 0, c.width, c.height);
      }
      g.drawImage(img, pad, pad);
      g.fillStyle = '#15171c';
      g.fillRect(0, h + pad, c.width, band);
      g.fillStyle = '#ff7a00';
      g.fillRect(pad, h + pad + band * 0.18, Math.max(6, band * 0.06), band * 0.64);
      g.fillStyle = '#f4f4f0';
      g.textBaseline = 'middle';
      g.font = `700 ${Math.round(band * 0.42)}px system-ui, sans-serif`;
      g.fillText(nombre || 'Mi coche', pad + band * 0.2, h + pad + band * 0.5);
      g.fillStyle = '#9aa1ab';
      g.textAlign = 'right';
      g.font = `600 ${Math.round(band * 0.24)}px system-ui, sans-serif`;
      g.fillText('🐾 CookyeCat Cars', c.width - pad, h + pad + band * 0.5);
      resolve(c.toDataURL('image/png'));
    };
    img.src = url;
  });
}
