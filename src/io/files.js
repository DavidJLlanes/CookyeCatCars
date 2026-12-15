// Descargar y abrir archivos desde el navegador.

export function download(data, filename, type = 'application/octet-stream') {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const url = typeof data === 'string' && data.startsWith('data:') ? data : URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  if (!url.startsWith('data:')) setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Abre el selector de archivos y devuelve el texto del archivo elegido. */
export function pickTextFile(accept = '.json,application/json') {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.onchange = () => {
      const file = input.files?.[0];
      if (!file) return reject(new Error('Ningún archivo'));
      // Un diseño o una copia de seguridad ocupan poco: lo enorme no es nuestro.
      if (file.size > 50 * 1024 * 1024) return reject(new Error('El archivo es demasiado grande'));
      file.text().then(resolve, reject);
    };
    input.click();
  });
}

/** Nombre de archivo seguro a partir del nombre del diseño. */
export function slug(name, fallback = 'cookyecat-car') {
  const s = (name || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return s || fallback;
}
