import { hideHelpers } from './helpers.js';
import { download, slug } from '../io/files.js';

// Captura rápida (tiempo real) a mayor resolución y sin ayudas del editor.
// Para el render fotorrealista ver FinalRender.js.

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
