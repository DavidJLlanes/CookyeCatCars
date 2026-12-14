import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { download, slug } from '../../io/files.js';

// Exportar el coche como modelo 3D (GLB para Blender, STL para impresión 3D)
// y capturas de imagen. Las ayudas del editor se ocultan mientras tanto.

/** Oculta puntos, gizmo y rejilla; devuelve la función que los restaura. */
export function hideHelpers(app) {
  const list = [app.handles.group, app.handles.tc.getHelper(), app.viewport.grid];
  const prev = list.map((o) => o.visible);
  list.forEach((o) => { o.visible = false; });
  return () => list.forEach((o, i) => { o.visible = prev[i]; });
}

export async function exportGLB(app) {
  const restore = hideHelpers(app);
  try {
    const glb = await new GLTFExporter().parseAsync(app.car.group, { binary: true, onlyVisible: true });
    download(new Blob([glb], { type: 'model/gltf-binary' }), `${slug(app.design.nombre)}.glb`);
  } finally {
    restore();
  }
}

export function exportSTL(app) {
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
  const { renderer } = app.viewport;
  const restore = hideHelpers(app);
  const ratio = renderer.getPixelRatio();
  renderer.setPixelRatio(ratio * scale);
  app.viewport.render();
  const url = renderer.domElement.toDataURL('image/png');
  renderer.setPixelRatio(ratio);
  restore();
  app.viewport.render();
  download(url, `${slug(app.design.nombre)}.png`);
  return url;
}
