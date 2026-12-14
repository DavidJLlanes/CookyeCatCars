// Capturas de imagen.
//
// Por ahora, una captura PNG del visor a mayor resolución y sin ayudas
// (rejilla, puntos, gizmo). En el paso 4 aquí irá el render final
// (path tracing) con la misma interfaz: capture(app, opciones) → descarga.

export function capture(app, { scale = 2, filename = 'cookyecat-car.png' } = {}) {
  const { viewport, selection, controlPoints, parts } = app;
  const { renderer } = viewport;

  const hidden = [viewport.grid, selection.gizmo.getHelper(), controlPoints.group, parts.box];
  const prev = hidden.map((o) => o.visible);
  hidden.forEach((o) => { o.visible = false; });

  const ratio = renderer.getPixelRatio();
  renderer.setPixelRatio(ratio * scale);
  viewport.render();
  const url = renderer.domElement.toDataURL('image/png');
  renderer.setPixelRatio(ratio);
  hidden.forEach((o, i) => { o.visible = prev[i]; });
  viewport.render();

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  return url;
}
