// Oculta las ayudas visuales del editor (rejilla, suelo del visor, puntos, gizmo, recuadro de
// selección y malla) y devuelve una función para volver a mostrarlas.

export function hideHelpers(app) {
  const { viewport, selection, controlPoints, parts, car } = app;
  const list = [viewport.grid, viewport.floor, selection.gizmo.getHelper(), controlPoints.group, parts.box, car.wire];
  const prev = list.map((o) => o.visible);
  list.forEach((o) => { o.visible = false; });
  return () => list.forEach((o, i) => { o.visible = prev[i]; });
}
