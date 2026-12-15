import { download } from './files.js';
import { device } from '../core/device.js';
import { toast } from '../ui/Toast.js';

// Guardar una imagen (foto, tarjeta, garaje) donde la persona la espera:
//
// - Móvil y tableta (iPhone, iPad, Android): el menú de compartir del
//   sistema, que tiene «Guardar imagen» → va a Fotos / Galería. Una descarga
//   normal en iPhone acaba en «Archivos», no en Fotos.
// - Si el navegador no deja abrir ese menú en ese momento (hace falta un
//   toque reciente y la imagen tarda en prepararse), sale una ventanita con
//   la imagen y un botón para guardarla; en iPhone también vale mantenerla
//   pulsada → «Guardar en Fotos».
// - Ordenador: se descarga el archivo.

const ios = typeof navigator !== 'undefined'
  && (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** Archivo (File) a partir de una data URL o un Blob. */
async function toFile(imagen, nombre) {
  const blob = imagen instanceof Blob ? imagen : await (await fetch(imagen)).blob();
  return new File([blob], nombre, { type: blob.type || 'image/png' });
}

const puedeCompartir = (file) => !!navigator.share && !!navigator.canShare?.({ files: [file] });

/** Abre el menú de compartir con la imagen. 'compartida' | 'cancelada' | 'sin-permiso'. */
async function compartir(file, titulo) {
  try {
    await navigator.share({ files: [file], title: titulo });
    return 'compartida';
  } catch (e) {
    return e?.name === 'AbortError' ? 'cancelada' : 'sin-permiso';
  }
}

/** Ventanita con la imagen y los botones para guardarla. */
function ventana(file, titulo) {
  document.querySelector('.save-image')?.remove();
  const url = URL.createObjectURL(file);
  const el = document.createElement('div');
  el.className = 'save-image';
  el.setAttribute('role', 'dialog');
  el.setAttribute('aria-label', 'Guardar imagen');
  const compartible = puedeCompartir(file);
  el.innerHTML = `<div class="save-image-card">
    <img alt="">
    <p>${ios ? 'Mantén pulsada la imagen y elige «Guardar en Fotos», o usa el botón.' : 'Guarda la imagen con el botón.'}</p>
    <div class="save-image-actions">
      ${compartible ? '<button type="button" data-act="share" class="primary">📥 Guardar en Fotos</button>' : ''}
      <button type="button" data-act="file">💾 Descargar archivo</button>
      <button type="button" data-act="close">Cerrar</button>
    </div></div>`;
  el.querySelector('img').src = url;
  const cerrar = () => { el.remove(); URL.revokeObjectURL(url); };
  el.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (e.target === el || act === 'close') return cerrar();
    if (act === 'file') { download(file, file.name); cerrar(); }
    if (act === 'share' && (await compartir(file, titulo)) === 'compartida') cerrar();
  });
  document.body.appendChild(el);
}

/**
 * Guarda la imagen (data URL o Blob) con ese nombre de archivo. Devuelve
 * cómo: 'compartida', 'cancelada', 'ventana' o 'descargada'.
 */
export async function saveImage(imagen, nombre, { titulo = 'CookyeCat Cars', aviso = '📷 Imagen guardada' } = {}) {
  const file = await toFile(imagen, nombre);
  if (device.touch || ios) {
    if (puedeCompartir(file)) {
      const r = await compartir(file, titulo);
      if (r !== 'sin-permiso') return r;
    }
    // Sin menú de compartir o sin permiso en este momento: la ventanita.
    ventana(file, titulo);
    return 'ventana';
  }
  download(file, nombre);
  if (aviso) toast(aviso);
  return 'descargada';
}
