// Texturas pintadas por código en un canvas. No se descarga ninguna imagen.

import * as THREE from '../../vendor/three/three.module.js';

export const COLORES = {
  selva: '#0f3d2e',
  hoja: '#2f7d4f',
  ocre: '#d99a2b',
  chontaduro: '#f2b01e',
  terracota: '#c4512d',
  rio: '#1fa6a0',
  crema: '#fbf1dc',
  chonta: '#2a1a12',
  horizonte: '#ffe7b0',
};

/** Azar con semilla, para que la sala se vea igual en cada visita. */
function azarCon(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lienzo(ancho, alto) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  return [c, c.getContext('2d')];
}

function comoTextura(c, repX = 1, repY = 1) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repX, repY);
  t.anisotropy = 4;
  return t;
}

/** Piso de tablas. Una baldosa de textura equivale a 8 tablas. */
export function texturaTablas(repX, repY) {
  const [c, g] = lienzo(512, 512);
  const azar = azarCon(7);
  const tonos = ['#8f5e36', '#7d4f2c', '#9a683c', '#734828', '#a57445', '#86572f'];
  const anchoTabla = 64;

  for (let i = 0; i < 8; i++) {
    const x = i * anchoTabla;
    g.fillStyle = tonos[Math.floor(azar() * tonos.length)];
    g.fillRect(x, 0, anchoTabla, 512);

    // Vetas: salen y llegan al mismo x para que la textura se repita sin costura.
    for (let v = 0; v < 26; v++) {
      const x0 = x + 3 + azar() * (anchoTabla - 6);
      const d = (azar() - 0.5) * 9;
      g.strokeStyle = `rgba(45, 22, 8, ${0.06 + azar() * 0.16})`;
      g.lineWidth = 0.6 + azar() * 1.6;
      g.beginPath();
      g.moveTo(x0, 0);
      g.bezierCurveTo(x0 + d, 170, x0 - d, 340, x0, 512);
      g.stroke();
    }

    // Uniones entre tablas a lo largo.
    const uniones = 1 + Math.floor(azar() * 2);
    for (let u = 0; u < uniones; u++) {
      g.fillStyle = 'rgba(30, 15, 6, 0.75)';
      g.fillRect(x, Math.floor(azar() * 500), anchoTabla, 2);
    }

    // Ranura entre tablas.
    g.fillStyle = '#24130a';
    g.fillRect(x, 0, 2, 512);
    g.fillStyle = 'rgba(255, 225, 170, 0.10)';
    g.fillRect(x + 2, 0, 2, 512);
  }
  return comoTextura(c, repX, repY);
}

/** Tejido en zigzag, inspirado en la cestería de werregue del pueblo Wounaan. */
export function texturaTejido(paleta, repX = 1, repY = 1) {
  const [c, g] = lienzo(256, 256);
  const fondo = paleta[0];
  const hilos = paleta.slice(1);
  g.fillStyle = fondo;
  g.fillRect(0, 0, 256, 256);

  const altoBanda = 32;
  const paso = 16;
  g.lineJoin = 'miter';
  g.lineCap = 'butt';
  for (let banda = -1; banda < 9; banda++) {
    const y = banda * altoBanda;
    g.strokeStyle = hilos[((banda % hilos.length) + hilos.length) % hilos.length];
    g.lineWidth = 11;
    g.beginPath();
    for (let x = -paso, k = 0; x <= 256 + paso; x += paso, k++) {
      const yy = y + (k % 2 === 0 ? 4 : altoBanda - 4);
      if (k === 0) g.moveTo(x, yy);
      else g.lineTo(x, yy);
    }
    g.stroke();
  }

  // Trama fina encima, para que parezca fibra y no pintura.
  g.globalAlpha = 0.16;
  g.fillStyle = '#1b0f08';
  for (let x = 0; x < 256; x += 4) g.fillRect(x, 0, 1, 256);
  for (let y = 0; y < 256; y += 4) g.fillRect(0, y, 256, 1);
  g.globalAlpha = 1;

  return comoTextura(c, repX, repY);
}

/** Techo de palma. */
export function texturaPaja(repX, repY) {
  const [c, g] = lienzo(256, 256);
  const azar = azarCon(21);
  g.fillStyle = '#b3843a';
  g.fillRect(0, 0, 256, 256);

  const tonos = ['#d8ab58', '#a4772f', '#8b6224', '#e6c070', '#c2944a'];
  for (let i = 0; i < 1300; i++) {
    const x = azar() * 256;
    const y = azar() * 256;
    const largo = 18 + azar() * 60;
    g.strokeStyle = tonos[Math.floor(azar() * tonos.length)];
    g.globalAlpha = 0.5 + azar() * 0.4;
    g.lineWidth = 0.8 + azar() * 1.6;
    for (const dy of [0, -256]) {
      g.beginPath();
      g.moveTo(x, y + dy);
      g.lineTo(x + (azar() - 0.5) * 6, y + dy + largo);
      g.stroke();
    }
  }
  g.globalAlpha = 1;

  // Capas de palma: una sombra al comienzo de cada hilera.
  for (let y = 0; y < 256; y += 64) {
    const sombra = g.createLinearGradient(0, y, 0, y + 18);
    sombra.addColorStop(0, 'rgba(60, 34, 8, 0.55)');
    sombra.addColorStop(1, 'rgba(60, 34, 8, 0)');
    g.fillStyle = sombra;
    g.fillRect(0, y, 256, 18);
  }
  return comoTextura(c, repX, repY);
}

/** Madera oscura de palma para postes y vigas. */
export function texturaChonta(repX = 1, repY = 1) {
  const [c, g] = lienzo(64, 256);
  const azar = azarCon(3);
  g.fillStyle = '#4b2f1d';
  g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 70; i++) {
    const x = azar() * 64;
    g.strokeStyle = azar() > 0.5 ? 'rgba(20, 10, 5, 0.35)' : 'rgba(170, 120, 70, 0.22)';
    g.lineWidth = 0.6 + azar() * 1.4;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, 256);
    g.stroke();
  }
  return comoTextura(c, repX, repY);
}

/** Cielo cálido: turquesa arriba, dorado en el horizonte. */
export function texturaCielo() {
  const [c, g] = lienzo(8, 256);
  const d = g.createLinearGradient(0, 0, 0, 256);
  d.addColorStop(0.0, '#1787a6');
  d.addColorStop(0.3, '#55b9c0');
  d.addColorStop(0.44, '#bfe6c9');
  d.addColorStop(0.5, COLORES.horizonte);
  d.addColorStop(1.0, COLORES.horizonte);
  g.fillStyle = d;
  g.fillRect(0, 0, 8, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Río visto desde la casa: turquesa con destellos. */
export function texturaRio(rep) {
  const [c, g] = lienzo(256, 256);
  const azar = azarCon(11);
  g.fillStyle = '#1b9a97';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 90; i++) {
    const x = azar() * 256;
    const y = azar() * 256;
    const largo = 14 + azar() * 46;
    g.strokeStyle = azar() > 0.4 ? 'rgba(190, 245, 230, 0.35)' : 'rgba(8, 80, 85, 0.35)';
    g.lineWidth = 1 + azar() * 2;
    g.lineCap = 'round';
    for (const dx of [0, -256]) {
      g.beginPath();
      g.moveTo(x + dx, y);
      g.lineTo(x + dx + largo, y);
      g.stroke();
    }
  }
  return comoTextura(c, rep, rep);
}

/**
 * Silueta de selva con palmas, para rodear la casa. Se repite sin costura a lo
 * ancho: cada árbol se dibuja también corrido un ancho completo.
 */
export function texturaSelva(color, semilla, rep) {
  const ancho = 1024;
  const alto = 512;
  const [c, g] = lienzo(ancho, alto);
  const azar = azarCon(semilla);
  g.fillStyle = color;
  g.strokeStyle = color;
  g.lineCap = 'round';

  const repetido = (dibujar) => {
    for (const dx of [-ancho, 0, ancho]) {
      g.save();
      g.translate(dx, 0);
      dibujar();
      g.restore();
    }
  };

  // Monte bajo: una franja continua para que no se vea el horizonte entre árboles.
  const matas = [];
  for (let x = 0; x < ancho; x += 26) {
    matas.push([x + azar() * 20, alto - 110 - azar() * 70, 46 + azar() * 40]);
  }
  repetido(() => {
    g.fillRect(0, alto - 120, ancho, 120);
    for (const [x, y, r] of matas) {
      g.beginPath();
      g.arc(x, y, r, 0, Math.PI * 2);
      g.fill();
    }
  });

  // Árboles de copa redonda.
  for (let i = 0; i < 9; i++) {
    const x = azar() * ancho;
    const altura = 200 + azar() * 130;
    const copas = [];
    for (let k = 0; k < 7; k++) {
      copas.push([(azar() - 0.5) * 120, (azar() - 0.5) * 70, 38 + azar() * 34]);
    }
    repetido(() => {
      g.lineWidth = 12;
      g.beginPath();
      g.moveTo(x, alto);
      g.lineTo(x, alto - altura);
      g.stroke();
      for (const [dx, dy, r] of copas) {
        g.beginPath();
        g.arc(x + dx, alto - altura + dy, r, 0, Math.PI * 2);
        g.fill();
      }
    });
  }

  // Palmas, más altas que el resto.
  for (let i = 0; i < 8; i++) {
    const x = azar() * ancho;
    const altura = 300 + azar() * 170;
    const inclinacion = (azar() - 0.5) * 70;
    const hojas = [];
    for (let k = 0; k < 9; k++) {
      const angulo = Math.PI * (1.08 + (k / 8) * 0.84) + (azar() - 0.5) * 0.15;
      hojas.push([angulo, 80 + azar() * 50]);
    }
    repetido(() => {
      const cx = x + inclinacion;
      const cy = alto - altura;
      g.lineWidth = 9;
      g.beginPath();
      g.moveTo(x, alto);
      g.quadraticCurveTo(x, alto - altura * 0.5, cx, cy);
      g.stroke();
      g.lineWidth = 10;
      for (const [angulo, largo] of hojas) {
        const px = cx + Math.cos(angulo) * largo;
        const py = cy + Math.sin(angulo) * largo * 0.75;
        g.beginPath();
        g.moveTo(cx, cy);
        // La hoja sube y luego cae por su propio peso.
        g.quadraticCurveTo((cx + px) / 2, cy - 55, px, py + 45);
        g.stroke();
      }
      g.beginPath();
      g.arc(cx, cy, 13, 0, Math.PI * 2);
      g.fill();
    });
  }

  // Luz y sombra sobre la silueta, para que no se vea como un color plano:
  // más clara en las copas, más oscura abajo, con manchas de hojas al sol.
  g.globalCompositeOperation = 'source-atop';
  const luz = g.createLinearGradient(0, 0, 0, alto);
  luz.addColorStop(0, 'rgba(190, 230, 120, 0.30)');
  luz.addColorStop(0.55, 'rgba(190, 230, 120, 0.05)');
  luz.addColorStop(1, 'rgba(0, 20, 15, 0.45)');
  g.fillStyle = luz;
  g.fillRect(0, 0, ancho, alto);
  for (let i = 0; i < 260; i++) {
    const x = azar() * ancho;
    const y = azar() * alto;
    const r = 8 + azar() * 26;
    g.fillStyle = azar() > 0.45 ? 'rgba(200, 235, 110, 0.13)' : 'rgba(0, 25, 18, 0.16)';
    for (const dx of [-ancho, 0, ancho]) {
      g.beginPath();
      g.arc(x + dx, y, r, 0, Math.PI * 2);
      g.fill();
    }
  }
  g.globalCompositeOperation = 'source-over';

  const t = comoTextura(c, rep, 1);
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
