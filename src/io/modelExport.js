import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
import { STLExporter } from 'three/addons/exporters/STLExporter.js';
import { download, slug } from './files.js';

// Exportar el coche (carrocería deformada, ruedas, accesorios y piezas) como
// modelo 3D: GLB para Blender y otros programas, STL para impresión 3D.

function exportables(app) {
  const wireVisible = app.car.wire.visible;
  app.car.wire.visible = false;
  // Se exporta la geometría y los materiales reales, sin el aspecto del estilo
  // (contornos, tonos planos, carrocería facetada).
  const aspecto = app.look.aspecto;
  app.look.set({});
  return {
    objects: [app.car.group, app.parts.group, app.decals.group],
    restore: () => { app.car.wire.visible = wireVisible; app.look.set(aspecto); },
  };
}

export async function exportGLB(app) {
  const { objects, restore } = exportables(app);
  try {
    const glb = await new GLTFExporter().parseAsync(objects, { binary: true, onlyVisible: true });
    download(new Blob([glb], { type: 'model/gltf-binary' }), `${slug(app.design.nombre)}.glb`);
  } finally {
    restore();
  }
}

export function exportSTL(app) {
  const { objects, restore } = exportables(app);
  try {
    const exporter = new STLExporter();
    const parts = objects.map((o) => exporter.parse(o, { binary: true }));
    // Un solo archivo: se exporta un grupo temporal con todo dentro.
    const data = parts.length === 1 ? parts[0] : mergeBinarySTL(parts);
    download(new Blob([data], { type: 'model/stl' }), `${slug(app.design.nombre)}.stl`);
  } finally {
    restore();
  }
}

/** Une varios STL binarios en uno. */
function mergeBinarySTL(list) {
  const views = list.map((d) => new DataView(d.buffer ?? d));
  const total = views.reduce((s, v) => s + v.getUint32(80, true), 0);
  const out = new Uint8Array(84 + total * 50);
  const dv = new DataView(out.buffer);
  dv.setUint32(80, total, true);
  let offset = 84;
  for (const v of views) {
    const n = v.getUint32(80, true);
    out.set(new Uint8Array(v.buffer, v.byteOffset + 84, n * 50), offset);
    offset += n * 50;
  }
  return out;
}
