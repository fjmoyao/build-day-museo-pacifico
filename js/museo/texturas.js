// Texturas pintadas por código en un canvas. No se descarga ninguna imagen.
//
// Cada material de la casa trae, además de su color, un mapa de relieve: así
// la luz del sol resalta la veta de la madera, las ranuras entre tablas y cada
// fibra del tejido, en vez de alumbrar una superficie lisa.

import * as THREE from '../../vendor/three/three.module.js';
import { azarCon } from '../logica/paisaje.js';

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

const TAU = Math.PI * 2;

export function lienzo(ancho, alto, relleno) {
  const c = document.createElement('canvas');
  c.width = ancho;
  c.height = alto;
  const g = c.getContext('2d');
  if (relleno) {
    g.fillStyle = relleno;
    g.fillRect(0, 0, ancho, alto);
  }
  return [c, g];
}

export function comoTextura(c, { color = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (color) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

/**
 * Convierte un canvas de alturas (gris: claro es alto) en un mapa de relieve
 * que se repite sin costura. `fuerza` dice qué tan marcado queda.
 */
export function relieveDe(alturas, fuerza) {
  const w = alturas.width;
  const h = alturas.height;
  const origen = alturas.getContext('2d').getImageData(0, 0, w, h).data;
  const [c, g] = lienzo(w, h);
  const imagen = g.createImageData(w, h);
  const datos = imagen.data;
  const k = fuerza / 255;
  for (let y = 0; y < h; y++) {
    const arriba = ((y + h - 1) % h) * w;
    const abajo = ((y + 1) % h) * w;
    for (let x = 0; x < w; x++) {
      const nx = (origen[(y * w + ((x + w - 1) % w)) * 4] - origen[(y * w + ((x + 1) % w)) * 4]) * k;
      // En el canvas la y baja; en la textura, sube.
      const ny = (origen[(abajo + x) * 4] - origen[(arriba + x) * 4]) * k;
      const largo = Math.hypot(nx, ny, 1);
      const i = (y * w + x) * 4;
      datos[i] = (nx / largo / 2 + 0.5) * 255;
      datos[i + 1] = (ny / largo / 2 + 0.5) * 255;
      datos[i + 2] = (1 / largo / 2 + 0.5) * 255;
      datos[i + 3] = 255;
    }
  }
  g.putImageData(imagen, 0, 0);
  return comoTextura(c, { color: false });
}

/** Vetas: líneas finas a lo largo de la madera, que salen y llegan al mismo sitio. */
export function vetas(g, azar, x, ancho, alto, cuantas, { claras = 'rgba(214, 170, 110, A)', oscuras = 'rgba(30, 16, 8, A)', onda = 7, fuerza = 1 } = {}) {
  for (let v = 0; v < cuantas; v++) {
    const x0 = x + azar() * ancho;
    const d = (azar() - 0.5) * onda;
    const opacidad = (0.04 + azar() * 0.13) * fuerza;
    g.strokeStyle = (azar() > 0.42 ? oscuras : claras).replace('A', opacidad.toFixed(3));
    g.lineWidth = 0.5 + azar() * 1.5;
    g.beginPath();
    g.moveTo(x0, 0);
    g.bezierCurveTo(x0 + d, alto * 0.33, x0 - d, alto * 0.66, x0, alto);
    g.stroke();
  }
}

/** Un nudo de la madera: anillos oscuros alrededor de un ojo. */
function nudo(g, azar, x, y, radio, alto = 1) {
  for (let i = 4; i >= 0; i--) {
    g.strokeStyle = `rgba(28, 14, 6, ${0.12 + (4 - i) * 0.09})`;
    g.lineWidth = 1.2;
    g.beginPath();
    g.ellipse(x, y, radio * (0.3 + i * 0.2), radio * (0.5 + i * 0.36) * alto, 0, 0, TAU);
    g.stroke();
  }
  g.fillStyle = 'rgba(24, 12, 5, 0.75)';
  g.beginPath();
  g.ellipse(x, y, radio * 0.28, radio * 0.42 * alto, 0, 0, TAU);
  g.fill();
}

// ---------- Piso ----------

/**
 * Piso de tablas de madera dura, ya gastadas por el paso de la gente. Una
 * baldosa son 8 tablas a lo ancho y se estira `PISO.estirado` veces a lo
 * largo, así que lo redondo (clavos, nudos) se pinta achatado. Devuelve color,
 * relieve y brillo (`roughnessMap`: lo claro es mate; lo oscuro, pulido).
 */
export const PISO = { tablas: 8, estirado: 3 };

export function texturasDePiso() {
  const lado = 1024;
  const { tablas } = PISO;
  const chato = 1 / PISO.estirado;
  const ancho = lado / tablas;
  const azar = azarCon(7);
  const [c, g] = lienzo(lado, lado);
  const [ca, ga] = lienzo(lado, lado, '#808080');
  const [cb, gb] = lienzo(lado, lado, '#a8a8a8');
  const tonos = ['#916c48', '#7e5c3e', '#9d784c', '#70533b', '#a78357', '#876746', '#93714c', '#7a5a40'];

  for (let i = 0; i < tablas; i++) {
    const x = i * ancho;
    // Cada hilera son dos o tres tablas puestas a tope.
    const cortes = [];
    const cuantos = 2 + Math.floor(azar() * 2);
    for (let k = 0; k < cuantos; k++) cortes.push(Math.floor(((k + azar() * 0.7) / cuantos) * lado));
    cortes.sort((a, b) => a - b);

    cortes.forEach((desde, k) => {
      const hasta = k + 1 < cortes.length ? cortes[k + 1] : cortes[0] + lado;
      const tono = tonos[Math.floor(azar() * tonos.length)];
      const brillo = 140 + Math.floor(azar() * 60);
      // La última tabla de la hilera da la vuelta por el borde de la baldosa.
      for (const dy of [0, -lado]) {
        g.fillStyle = tono;
        g.fillRect(x, desde + dy, ancho, hasta - desde);
        gb.fillStyle = `rgb(${brillo},${brillo},${brillo})`;
        gb.fillRect(x, desde + dy, ancho, hasta - desde);
        // La tabla se comba un poco: el centro queda más alto que los bordes.
        const comba = ga.createLinearGradient(x, 0, x + ancho, 0);
        comba.addColorStop(0, 'rgba(0, 0, 0, 0.16)');
        comba.addColorStop(0.5, 'rgba(255, 255, 255, 0.1)');
        comba.addColorStop(1, 'rgba(0, 0, 0, 0.16)');
        ga.fillStyle = comba;
        ga.fillRect(x, desde + dy, ancho, hasta - desde);
      }
    });

    // Veta a lo largo de toda la hilera.
    g.save();
    g.beginPath();
    g.rect(x, 0, ancho, lado);
    g.clip();
    vetas(g, azar, x, ancho, lado, 90, { onda: 12 });
    // Aguas: la veta ancha que dibuja el corte del tronco.
    for (let k = 0; k < 2; k++) {
      const cx = x + ancho * (0.3 + azar() * 0.4);
      const cy = azar() * lado;
      g.strokeStyle = 'rgba(40, 20, 8, 0.14)';
      g.lineWidth = 1.6;
      for (let r = 1; r < 6; r++) {
        for (const dy of [0, -lado, lado]) {
          g.beginPath();
          g.ellipse(cx, cy + dy, r * 5.5, r * 22, 0, 0, TAU);
          g.stroke();
        }
      }
    }
    if (azar() < 0.75) nudo(g, azar, x + 22 + azar() * (ancho - 44), 60 + azar() * (lado - 120), 7 + azar() * 7, chato * 1.6);
    g.restore();
    ga.save();
    ga.beginPath();
    ga.rect(x, 0, ancho, lado);
    ga.clip();
    vetas(ga, azar, x, ancho, lado, 46, { claras: 'rgba(255, 255, 255, A)', oscuras: 'rgba(0, 0, 0, A)', onda: 12, fuerza: 0.4 });
    ga.restore();

    // Uniones a tope, con sus clavos.
    for (const y of cortes) {
      g.fillStyle = 'rgba(20, 10, 4, 0.85)';
      g.fillRect(x, y - 1, ancho, 3);
      ga.fillStyle = '#000';
      ga.fillRect(x, y - 1, ancho, 3);
      gb.fillStyle = '#fff';
      gb.fillRect(x, y - 1, ancho, 3);
      for (const dy of [-7, 7]) {
        for (const dx of [ancho * 0.24, ancho * 0.76]) {
          g.fillStyle = 'rgba(60, 28, 10, 0.3)';
          g.beginPath();
          g.ellipse(x + dx, y + dy, 6, 6 * chato, 0, 0, TAU);
          g.fill();
          g.fillStyle = '#1b130e';
          g.beginPath();
          g.ellipse(x + dx, y + dy, 2.8, 2.8 * chato, 0, 0, TAU);
          g.fill();
          ga.fillStyle = '#202020';
          ga.beginPath();
          ga.ellipse(x + dx, y + dy, 3.2, 3.2 * chato, 0, 0, TAU);
          ga.fill();
        }
      }
    }
  }

  // Manchas del uso: zonas pulidas por el paso y sombras de humedad.
  for (let i = 0; i < 26; i++) {
    const x = azar() * lado;
    const y = azar() * lado;
    const r = 60 + azar() * 150;
    const clara = azar() > 0.45;
    for (const [dx, dy] of [[0, 0], [lado, 0], [-lado, 0], [0, lado], [0, -lado]]) {
      const d = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      d.addColorStop(0, clara ? 'rgba(226, 190, 140, 0.11)' : 'rgba(24, 12, 4, 0.14)');
      d.addColorStop(1, 'rgba(0, 0, 0, 0)');
      g.fillStyle = d;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
      if (!clara) continue;
      const p = gb.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      p.addColorStop(0, 'rgba(70, 70, 70, 0.5)');
      p.addColorStop(1, 'rgba(70, 70, 70, 0)');
      gb.fillStyle = p;
      gb.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }

  // Ranuras entre tablas, al final para que queden limpias.
  for (let i = 0; i < tablas; i++) {
    const x = i * ancho;
    for (const [lienzoG, oscuro, sombra] of [[g, '#150c06', 'rgba(20, 10, 4, 0.34)'], [ga, '#000', 'rgba(0, 0, 0, 0.5)'], [gb, '#fff', 'rgba(255, 255, 255, 0.4)']]) {
      const d = lienzoG.createLinearGradient(x - 7, 0, x + 7, 0);
      d.addColorStop(0, 'rgba(0, 0, 0, 0)');
      d.addColorStop(0.5, sombra);
      d.addColorStop(1, 'rgba(0, 0, 0, 0)');
      lienzoG.fillStyle = d;
      lienzoG.fillRect(x - 7, 0, 14, lado);
      if (i === 0) lienzoG.fillRect(lado - 7, 0, 7, lado);
      lienzoG.fillStyle = oscuro;
      lienzoG.fillRect(x - 1.5, 0, 3, lado);
      if (i === 0) lienzoG.fillRect(lado - 1.5, 0, 1.5, lado);
    }
  }

  return { map: comoTextura(c), normalMap: relieveDe(ca, 3.2), roughnessMap: comoTextura(cb, { color: false }) };
}

// ---------- Tejido ----------

/**
 * Estera tejida en zigzag, inspirada en la cestería de werregue del pueblo
 * Wounaan: cada fibra pasa por encima y por debajo de las que cruza.
 * `paleta[0]` es el color del fondo y el resto, los hilos. Devuelve el color;
 * el relieve es el mismo para todas las paletas (`relieveDeTejido`).
 */
export function texturaTejido(paleta, repX = 1, repY = 1) {
  const celda = 8;
  const celdas = 64;
  const [c, g] = lienzo(celda * celdas, celda * celdas);
  const azar = azarCon(13);
  const [fondo, ...hilos] = paleta;
  // Bandas de dos fibras de alto: hilo, fondo, hilo, fondo...
  const secuencia = [];
  for (let i = 0; i < 4; i++) secuencia.push(hilos[i % hilos.length], fondo);

  for (let j = 0; j < celdas; j++) {
    for (let i = 0; i < celdas; i++) {
      const zig = Math.abs(((i + 4) % 8) - 4);
      g.fillStyle = secuencia[Math.floor((j + zig) / 2) % secuencia.length];
      g.fillRect(i * celda, j * celda, celda, celda);
      // Ninguna fibra tiñe igual: unas quedan más claras y otras más oscuras.
      g.fillStyle = azar() > 0.5 ? `rgba(255, 240, 210, ${azar() * 0.1})` : `rgba(20, 10, 0, ${azar() * 0.16})`;
      g.fillRect(i * celda, j * celda, celda, celda);
    }
  }
  sombrearFibras(g, celda, celdas, 'rgba(18, 9, 2, 0.46)', 'rgba(255, 244, 220, 0.14)');
  const t = comoTextura(c);
  t.repeat.set(repX, repY);
  return t;
}

/** Cada celda es un tramo de fibra: redonda a lo ancho y hundida en las puntas. */
function sombrearFibras(g, celda, celdas, sombra, luz) {
  for (let j = 0; j < celdas; j++) {
    for (let i = 0; i < celdas; i++) {
      const x = i * celda;
      const y = j * celda;
      const acostada = (i + j) % 2 === 0;
      // A lo ancho de la fibra: bordes en sombra y lomo con luz.
      const ancho = acostada ? g.createLinearGradient(0, y, 0, y + celda) : g.createLinearGradient(x, 0, x + celda, 0);
      ancho.addColorStop(0, sombra);
      ancho.addColorStop(0.3, 'rgba(0, 0, 0, 0)');
      ancho.addColorStop(0.5, luz);
      ancho.addColorStop(0.7, 'rgba(0, 0, 0, 0)');
      ancho.addColorStop(1, sombra);
      g.fillStyle = ancho;
      g.fillRect(x, y, celda, celda);
      // A lo largo: las puntas se meten por debajo de la fibra vecina.
      const largo = acostada ? g.createLinearGradient(x, 0, x + celda, 0) : g.createLinearGradient(0, y, 0, y + celda);
      largo.addColorStop(0, sombra);
      largo.addColorStop(0.28, 'rgba(0, 0, 0, 0)');
      largo.addColorStop(0.72, 'rgba(0, 0, 0, 0)');
      largo.addColorStop(1, sombra);
      g.fillStyle = largo;
      g.fillRect(x, y, celda, celda);
    }
  }
}

let relieveTejido = null;

/** El relieve del tejido: el lomo de cada fibra. */
export function relieveDeTejido() {
  if (!relieveTejido) {
    const celda = 8;
    const celdas = 64;
    const [c, g] = lienzo(celda * celdas, celda * celdas, '#b0b0b0');
    sombrearFibras(g, celda, celdas, 'rgba(0, 0, 0, 0.75)', 'rgba(255, 255, 255, 0.3)');
    relieveTejido = relieveDe(c, 2.6);
  }
  return relieveTejido;
}

// ---------- Techo de palma ----------

const PAJIZOS = ['#b79a60', '#a3844a', '#8c6e3c', '#c8ad74', '#6e5631', '#94834c', '#d6bf8a', '#7d6238'];

/**
 * El techo de palma visto desde adentro: hileras de hojas secas amarradas a
 * las varas, cada hilera montada sobre la de abajo. Devuelve color y relieve.
 */
export function texturasDePaja() {
  const lado = 512;
  const hileras = 4;
  const alto = lado / hileras;
  const azar = azarCon(21);
  const [c, g] = lienzo(lado, lado, '#84683a');
  const [ca, ga] = lienzo(lado, lado, '#707070');

  // De abajo hacia arriba no importa: cada hilera tapa el comienzo de la que
  // le sigue, y la última da la vuelta sobre la primera.
  for (let h = 0; h <= hileras; h++) {
    const y0 = h * alto;
    for (let i = 0; i < 520; i++) {
      const x = azar() * lado;
      const largo = alto * (0.95 + azar() * 0.5);
      const desvio = (azar() - 0.5) * 16;
      const grosor = 0.8 + azar() * 2.2;
      const gris = 70 + Math.floor(azar() * 150);
      g.strokeStyle = PAJIZOS[Math.floor(azar() * PAJIZOS.length)];
      g.globalAlpha = 0.55 + azar() * 0.45;
      g.lineWidth = grosor;
      ga.strokeStyle = `rgb(${gris},${gris},${gris})`;
      ga.lineWidth = grosor;
      for (const dx of [0, -lado, lado]) {
        for (const lienzoG of [g, ga]) {
          lienzoG.beginPath();
          lienzoG.moveTo(x + dx, y0 - lado);
          lienzoG.lineTo(x + dx + desvio, y0 - lado + largo);
          lienzoG.stroke();
          lienzoG.beginPath();
          lienzoG.moveTo(x + dx, y0);
          lienzoG.lineTo(x + dx + desvio, y0 + largo);
          lienzoG.stroke();
        }
      }
    }
    g.globalAlpha = 1;
  }

  // Donde empieza cada hilera: la sombra de la de arriba y el amarre a la vara.
  for (let h = 0; h < hileras; h++) {
    const y = h * alto;
    for (const [lienzoG, color] of [[g, 'rgba(34, 20, 6, A)'], [ga, 'rgba(0, 0, 0, A)']]) {
      const sombra = lienzoG.createLinearGradient(0, y, 0, y + 30);
      sombra.addColorStop(0, color.replace('A', '0.78'));
      sombra.addColorStop(1, color.replace('A', '0'));
      lienzoG.fillStyle = sombra;
      lienzoG.fillRect(0, y, lado, 30);
    }
    // Los cabos de las hojas, doblados sobre la vara.
    for (let x = 0; x < lado; x += 5 + azar() * 6) {
      g.strokeStyle = PAJIZOS[Math.floor(azar() * PAJIZOS.length)];
      g.lineWidth = 2 + azar() * 2;
      g.beginPath();
      g.moveTo(x, y + 30 + azar() * 6);
      g.lineTo(x + (azar() - 0.5) * 5, y + 42 + azar() * 10);
      g.stroke();
    }
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 1.6) };
}

/**
 * El fleco del alero: las puntas de las hojas de palma colgando del borde del
 * techo, recortadas contra el cielo. Se repite a lo ancho.
 */
export function texturaDeFleco() {
  const ancho = 512;
  const alto = 128;
  const [c, g] = lienzo(ancho, alto);
  const azar = azarCon(33);
  // Arriba, el grueso del techo.
  g.fillStyle = '#7b6036';
  g.fillRect(0, 0, ancho, 30);
  for (let i = 0; i < 900; i++) {
    const x = azar() * ancho;
    const largo = 34 + azar() ** 2 * 90;
    const desvio = (azar() - 0.5) * 22;
    g.strokeStyle = PAJIZOS[Math.floor(azar() * PAJIZOS.length)];
    g.lineWidth = 1.2 + azar() * 2.6;
    for (const dx of [0, -ancho, ancho]) {
      g.beginPath();
      g.moveTo(x + dx, 0);
      g.lineTo(x + dx + desvio, largo);
      g.stroke();
    }
  }
  const t = comoTextura(c);
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

// ---------- Maderas ----------

/**
 * Madera rolliza para postes y varas: un tronco descortezado, con la veta a lo
 * alto, grietas de secado y nudos. Devuelve color y relieve.
 */
export function texturasDeTronco() {
  const ancho = 256;
  const alto = 512;
  const azar = azarCon(3);
  const [c, g] = lienzo(ancho, alto, '#5b4130');
  const [ca, ga] = lienzo(ancho, alto, '#808080');

  // Franjas anchas de tono: la madera no envejece pareja.
  for (let i = 0; i < 14; i++) {
    const x = azar() * ancho;
    const w = 14 + azar() * 40;
    g.fillStyle = azar() > 0.5 ? `rgba(120, 92, 62, ${0.1 + azar() * 0.14})` : `rgba(28, 16, 8, ${0.1 + azar() * 0.16})`;
    for (const dx of [0, -ancho, ancho]) g.fillRect(x + dx, 0, w, alto);
  }
  vetas(g, azar, -10, ancho + 20, alto, 240, { claras: 'rgba(190, 150, 104, A)', onda: 10, fuerza: 1.2 });
  vetas(ga, azar, -10, ancho + 20, alto, 120, { claras: 'rgba(255, 255, 255, A)', oscuras: 'rgba(0, 0, 0, A)', onda: 10, fuerza: 1.6 });

  // Grietas de secado.
  for (let i = 0; i < 9; i++) {
    const x = azar() * ancho;
    const y = azar() * alto;
    const largo = 60 + azar() * 170;
    for (const [lienzoG, color] of [[g, 'rgba(14, 7, 3, 0.8)'], [ga, '#000']]) {
      lienzoG.strokeStyle = color;
      lienzoG.lineWidth = 1 + azar() * 1.4;
      for (const dy of [0, -alto]) {
        lienzoG.beginPath();
        lienzoG.moveTo(x, y + dy);
        lienzoG.quadraticCurveTo(x + 4, y + dy + largo / 2, x - 2, y + dy + largo);
        lienzoG.stroke();
      }
    }
  }
  for (let i = 0; i < 4; i++) nudo(g, azar, 20 + azar() * (ancho - 40), 30 + azar() * (alto - 60), 8 + azar() * 8);
  return { map: comoTextura(c), normalMap: relieveDe(ca, 2.4) };
}

/**
 * Madera aserrada para vigas, pasamanos y marcos: la veta corre a lo largo
 * (a lo ancho de la textura). Devuelve color y relieve.
 */
export function texturasDeViga() {
  const ancho = 512;
  const alto = 256;
  const azar = azarCon(11);
  const [c, g] = lienzo(ancho, alto, '#4c3324');
  const [ca, ga] = lienzo(ancho, alto, '#808080');
  // Se pinta de pie y se acuesta: así sirve la misma veta de siempre.
  for (const [lienzoG, opciones, cuantas] of [
    [g, { claras: 'rgba(170, 126, 84, A)', onda: 8, fuerza: 1.25 }, 260],
    [ga, { claras: 'rgba(255, 255, 255, A)', oscuras: 'rgba(0, 0, 0, A)', onda: 8, fuerza: 1.5 }, 130],
  ]) {
    lienzoG.save();
    lienzoG.translate(0, alto);
    lienzoG.rotate(-Math.PI / 2);
    vetas(lienzoG, azar, -8, alto + 16, ancho, cuantas, opciones);
    lienzoG.restore();
  }
  // Marcas de la sierra: rayas finas atravesadas.
  for (let x = 0; x < ancho; x += 7 + azar() * 9) {
    g.fillStyle = `rgba(20, 10, 4, ${0.03 + azar() * 0.06})`;
    g.fillRect(x, 0, 1.5, alto);
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 2) };
}

/**
 * Pared de tablas de pie, clavadas a tope. Una baldosa son 4 tablas a lo ancho
 * y la pared entera a lo alto. Devuelve color y relieve.
 */
export function texturasDePared() {
  const lado = 512;
  const tablas = 4;
  const ancho = lado / tablas;
  const azar = azarCon(29);
  const [c, g] = lienzo(lado, lado);
  const [ca, ga] = lienzo(lado, lado, '#909090');
  const tonos = ['#7c5c41', '#6e513a', '#866747', '#745538'];

  for (let i = 0; i < tablas; i++) {
    const x = i * ancho;
    g.fillStyle = tonos[i];
    g.fillRect(x, 0, ancho, lado);
    g.save();
    g.beginPath();
    g.rect(x, 0, ancho, lado);
    g.clip();
    vetas(g, azar, x, ancho, lado, 80, { onda: 9, fuerza: 1.1 });
    if (azar() < 0.8) nudo(g, azar, x + 24 + azar() * (ancho - 48), 60 + azar() * (lado - 120), 7 + azar() * 6);
    g.restore();
    ga.save();
    ga.beginPath();
    ga.rect(x, 0, ancho, lado);
    ga.clip();
    vetas(ga, azar, x, ancho, lado, 40, { claras: 'rgba(255, 255, 255, A)', oscuras: 'rgba(0, 0, 0, A)', onda: 9 });
    ga.restore();

    // La humedad oscurece el pie de la tabla.
    const humedad = g.createLinearGradient(0, lado * 0.72, 0, lado);
    humedad.addColorStop(0, 'rgba(20, 12, 6, 0)');
    humedad.addColorStop(1, 'rgba(20, 12, 6, 0.42)');
    g.fillStyle = humedad;
    g.fillRect(x, 0, ancho, lado);

    // Ranura y clavos.
    for (const [lienzoG, oscuro] of [[g, '#120a05'], [ga, '#000']]) {
      lienzoG.fillStyle = oscuro;
      lienzoG.fillRect(x - 1.5, 0, 3, lado);
      if (i === 0) lienzoG.fillRect(lado - 1.5, 0, 1.5, lado);
      for (const y of [lado * 0.07, lado * 0.5, lado * 0.93]) {
        for (const dx of [ancho * 0.25, ancho * 0.75]) {
          lienzoG.beginPath();
          lienzoG.arc(x + dx, y, 2.4, 0, TAU);
          lienzoG.fill();
        }
      }
    }
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 2.6) };
}

/**
 * Pilote: el mismo tronco, pero mojado. Abajo, donde sube y baja el río, la
 * madera se oscurece y cría verdín.
 */
export function texturaDePilote() {
  const ancho = 128;
  const alto = 512;
  const azar = azarCon(17);
  const [c, g] = lienzo(ancho, alto, '#4a3628');
  vetas(g, azar, -8, ancho + 16, alto, 130, { claras: 'rgba(150, 118, 84, A)', onda: 8, fuerza: 1.2 });
  // La textura va de abajo (el agua) hacia arriba.
  const mojado = g.createLinearGradient(0, alto, 0, alto * 0.25);
  mojado.addColorStop(0, 'rgba(10, 16, 8, 0.86)');
  mojado.addColorStop(0.35, 'rgba(34, 52, 22, 0.62)');
  mojado.addColorStop(0.62, 'rgba(60, 70, 34, 0.26)');
  mojado.addColorStop(1, 'rgba(60, 70, 34, 0)');
  g.fillStyle = mojado;
  g.fillRect(0, 0, ancho, alto);
  // Lapas y manchas de verdín.
  for (let i = 0; i < 70; i++) {
    g.fillStyle = azar() > 0.5 ? 'rgba(92, 112, 52, 0.4)' : 'rgba(190, 186, 160, 0.3)';
    g.beginPath();
    g.arc(azar() * ancho, alto * (0.55 + azar() * 0.42), 1.5 + azar() * 4, 0, TAU);
    g.fill();
  }
  const t = comoTextura(c);
  t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}

/** Una sombra blanda: oscura en un borde y transparente en el otro. */
export function texturaDeSombra() {
  const [c, g] = lienzo(8, 64);
  const d = g.createLinearGradient(0, 0, 0, 64);
  d.addColorStop(0, 'rgba(14, 7, 2, 0.62)');
  d.addColorStop(0.4, 'rgba(14, 7, 2, 0.24)');
  d.addColorStop(1, 'rgba(14, 7, 2, 0)');
  g.fillStyle = d;
  g.fillRect(0, 0, 8, 64);
  return new THREE.CanvasTexture(c);
}

/**
 * Madera pintada, para los pedestales: clara, para teñirla con el color de la
 * pintura, con la veta asomando y los bordes gastados por el uso.
 */
export function texturaDePintura() {
  const lado = 256;
  const azar = azarCon(47);
  const [c, g] = lienzo(lado, lado, '#f1efea');
  vetas(g, azar, -8, lado + 16, lado, 150, { claras: 'rgba(255, 255, 255, A)', oscuras: 'rgba(40, 30, 20, A)', onda: 6, fuerza: 0.9 });
  // Pintura saltada y rozaduras.
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(52, 36, 22, ${0.04 + azar() * 0.1})`;
    g.beginPath();
    g.ellipse(azar() * lado, azar() * lado, 1 + azar() * 5, 1 + azar() * 2.5, azar() * TAU, 0, TAU);
    g.fill();
  }
  // El filo de arriba y el de abajo, más gastados.
  for (const [desde, hasta] of [[0, 26], [lado, lado - 26]]) {
    const d = g.createLinearGradient(0, desde, 0, hasta);
    d.addColorStop(0, 'rgba(46, 32, 20, 0.34)');
    d.addColorStop(1, 'rgba(46, 32, 20, 0)');
    g.fillStyle = d;
    g.fillRect(0, Math.min(desde, hasta), lado, 26);
  }
  return comoTextura(c);
}
