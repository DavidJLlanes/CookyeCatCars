// Avisos breves en pantalla (arriba, centrados).

let el = null;
let timer = null;

export function toast(text, ms = 2600) {
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = text;
  el.classList.add('visible');
  clearTimeout(timer);
  timer = setTimeout(() => el.classList.remove('visible'), ms);
}
