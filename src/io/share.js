// Compartir por enlace: el diseño va comprimido dentro de la propia URL
// (después de #d=), así que no hace falta servidor ni base de datos.

const PREFIX = '#d=';

async function compress(text) {
  const stream = new Blob([text]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer());
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function decompress(code) {
  const b64 = code.replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}

/** Devuelve el enlace completo que reproduce el diseño. */
export async function shareLink(design) {
  const url = new URL(window.location.href);
  url.hash = '';
  return url.toString().replace(/#$/, '') + PREFIX + (await compress(JSON.stringify(design)));
}

/** Lee un diseño de la URL actual, o null si no hay. */
export async function readSharedDesign() {
  const h = window.location.hash;
  if (!h.startsWith(PREFIX)) return null;
  try {
    return JSON.parse(await decompress(h.slice(PREFIX.length)));
  } catch {
    return null;
  }
}

export function clearSharedDesign() {
  history.replaceState(null, '', window.location.pathname + window.location.search);
}

export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
