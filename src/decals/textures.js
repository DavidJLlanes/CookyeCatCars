import * as THREE from 'three';

// Dibujos de los vinilos, generados en un canvas.
// Cada función recibe las opciones del vinilo ({ color, color2, texto }) y
// devuelve un canvas con fondo transparente.

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

export const DRAW = {
  franjas({ color, color2 }) {
    const [c, g] = canvas(256, 64);
    g.fillStyle = color;
    g.fillRect(0, 0, 100, 64);
    g.fillRect(156, 0, 100, 64);
    g.fillStyle = color2;
    g.fillRect(104, 0, 6, 64);
    g.fillRect(146, 0, 6, 64);
    return c;
  },
  franjaLateral({ color, color2 }) {
    const [c, g] = canvas(1024, 64);
    const grad = g.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(0.12, color);
    grad.addColorStop(1, color);
    g.fillStyle = grad;
    g.fillRect(0, 8, 1024, 34);
    g.fillStyle = color2;
    g.fillRect(140, 50, 884, 6);
    return c;
  },
  dorsal({ color, color2, texto }) {
    const [c, g] = canvas(256, 256);
    g.fillStyle = color2;
    g.beginPath();
    g.arc(128, 128, 120, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 8;
    g.strokeStyle = color;
    g.stroke();
    g.fillStyle = color;
    g.font = 'bold 150px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(String(texto ?? '7').slice(0, 3), 128, 138);
    return c;
  },
  texto({ color, color2, texto }) {
    const t = String(texto || 'CookyeCat');
    const [c, g] = canvas(1024, 192);
    g.font = 'italic 900 130px system-ui, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineWidth = 14;
    g.strokeStyle = color2;
    g.strokeText(t, 512, 100, 980);
    g.fillStyle = color;
    g.fillText(t, 512, 100, 980);
    return c;
  },
  llamas({ color, color2 }) {
    const [c, g] = canvas(1024, 256);
    const grad = g.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, color2);
    grad.addColorStop(0.55, color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(0, 30);
    const tongues = [[380, 40, 210], [560, 90, 300], [820, 120, 460], [640, 150, 340], [900, 190, 560], [520, 220, 260]];
    let y = 30;
    for (const [x, ty, back] of tongues) {
      g.quadraticCurveTo(back, y - 10, x, ty);
      g.quadraticCurveTo(back * 0.9, ty + 10, back * 0.6, ty + 18);
      y = ty + 18;
    }
    g.lineTo(0, 230);
    g.closePath();
    g.fill();
    return c;
  },
  cuadros({ color, color2 }) {
    const [c, g] = canvas(512, 256);
    const s = 32;
    for (let y = 0; y < 256 / s; y++) {
      for (let x = 0; x < 512 / s; x++) {
        const fade = 1 - x / (512 / s);
        g.globalAlpha = Math.min(1, fade * 1.6);
        g.fillStyle = (x + y) % 2 ? color : color2;
        g.fillRect(x * s, y * s, s, s);
      }
    }
    return c;
  },
  rayo({ color, color2 }) {
    const [c, g] = canvas(512, 256);
    const pts = [[20, 60], [250, 20], [230, 100], [490, 70], [210, 236], [250, 150], [10, 190]];
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.lineWidth = 10;
    g.strokeStyle = color2;
    g.stroke();
    g.fillStyle = color;
    g.fill();
    return c;
  },
  estrella({ color, color2 }) {
    const [c, g] = canvas(256, 256);
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 50 : 118;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      g.lineTo(128 + r * Math.cos(a), 132 + r * Math.sin(a));
    }
    g.closePath();
    g.lineWidth = 8;
    g.strokeStyle = color2;
    g.stroke();
    g.fillStyle = color;
    g.fill();
    return c;
  },
  logoGato({ color, color2 }) {
    const [c, g] = canvas(512, 256);
    // Cabeza de gato.
    g.fillStyle = color;
    g.beginPath();
    g.moveTo(40, 70); g.lineTo(70, 20); g.lineTo(100, 60);
    g.lineTo(150, 60); g.lineTo(180, 20); g.lineTo(210, 70);
    g.quadraticCurveTo(240, 200, 125, 215);
    g.quadraticCurveTo(10, 200, 40, 70);
    g.fill();
    g.fillStyle = color2;
    for (const x of [90, 160]) {
      g.beginPath();
      g.ellipse(x, 120, 14, 22, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.font = 'italic 900 64px system-ui, sans-serif';
    g.textBaseline = 'middle';
    g.fillStyle = color;
    g.fillText('Cookye', 240, 100, 260);
    g.fillText('Cat', 240, 165, 260);
    return c;
  },
  imagen({ imagen }, onReady) {
    const [c, g] = canvas(512, 512);
    if (!imagen) return c;
    const img = new Image();
    img.onload = () => {
      const k = Math.min(512 / img.width, 512 / img.height);
      const w = img.width * k, h = img.height * k;
      g.clearRect(0, 0, 512, 512);
      g.drawImage(img, (512 - w) / 2, (512 - h) / 2, w, h);
      onReady?.();
    };
    img.src = imagen;
    return c;
  },
};

/** Textura de un vinilo. onReady se llama si el dibujo termina más tarde (imágenes). */
export function decalTexture(dibujo, opts) {
  let tex = null;
  const c = DRAW[dibujo](opts, () => { if (tex) tex.needsUpdate = true; });
  tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Reduce una imagen subida a un dataURL de como mucho 512 px (para guardarla). */
export function shrinkImage(file, max = 512) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = reject;
    reader.onload = () => {
      const img = new Image();
      img.onerror = reject;
      img.onload = () => {
        const k = Math.min(1, max / Math.max(img.width, img.height));
        const [c, g] = canvas(Math.round(img.width * k), Math.round(img.height * k));
        g.drawImage(img, 0, 0, c.width, c.height);
        resolve({ url: c.toDataURL('image/png'), aspect: img.width / img.height });
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}
