// Los materiales de las obras, pintados por código: la chonta oscura y
// veteada, la guadua seca, la cabuya torcida, la tela de fique, el balso, el
// tejido de werregue. Cada uno trae su relieve, para que la luz de la lámpara
// los haga brillar como en una vitrina.

import { azarCon } from '../logica/paisaje.js';
import { lienzo, comoTextura, relieveDe, vetas } from './texturas.js';
import { TINTES, enFigura } from '../logica/tejido.js';

const TAU = Math.PI * 2;

/**
 * Chonta: madera de palma casi negra, sembrada de fibras claras a lo largo.
 * Es la madera de las teclas de la marimba y de la cerbatana.
 */
export function texturasDeChonta() {
  const ancho = 256;
  const alto = 512;
  const azar = azarCon(51);
  const [c, g] = lienzo(ancho, alto, '#321a10');
  const [ca, ga] = lienzo(ancho, alto, '#808080');

  // El fondo: franjas rojizas y casi negras.
  for (let i = 0; i < 18; i++) {
    const x = azar() * ancho;
    const w = 8 + azar() * 30;
    g.fillStyle = azar() > 0.5 ? `rgba(96, 44, 22, ${0.12 + azar() * 0.2})` : `rgba(10, 5, 3, ${0.18 + azar() * 0.25})`;
    for (const dx of [0, -ancho, ancho]) g.fillRect(x + dx, 0, w, alto);
  }
  // Las fibras: rayitas cortas y claras, todas a lo largo.
  for (let i = 0; i < 1500; i++) {
    const x = azar() * ancho;
    const y = azar() * alto;
    const largo = 14 + azar() ** 2 * 110;
    const grosor = 0.6 + azar() * 1.5;
    const clara = azar() > 0.25;
    g.strokeStyle = clara ? `rgba(${150 + azar() * 50}, ${98 + azar() * 40}, ${56 + azar() * 30}, ${0.14 + azar() * 0.34})` : `rgba(8, 4, 2, ${0.3 + azar() * 0.4})`;
    g.lineWidth = grosor;
    ga.strokeStyle = clara ? 'rgba(255, 255, 255, 0.5)' : 'rgba(0, 0, 0, 0.5)';
    ga.lineWidth = grosor;
    for (const lienzoG of [g, ga]) {
      for (const dy of [0, -alto]) {
        lienzoG.beginPath();
        lienzoG.moveTo(x, y + dy);
        lienzoG.lineTo(x + (azar() - 0.5) * 2, y + dy + largo);
        lienzoG.stroke();
      }
    }
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 1.6) };
}

/**
 * Guadua seca: amarilla, con sus fibras finas a lo largo, manchas de hongo y
 * rayones. Los nudos no van pintados: se modelan en la pieza.
 */
export function texturasDeGuadua() {
  const ancho = 256;
  const alto = 512;
  const azar = azarCon(57);
  const [c, g] = lienzo(ancho, alto, '#cdb46e');
  const [ca, ga] = lienzo(ancho, alto, '#808080');

  // Manchas grandes: unas zonas más verdes, otras más tostadas.
  for (let i = 0; i < 26; i++) {
    const x = azar() * ancho;
    const y = azar() * alto;
    const r = 30 + azar() * 80;
    const tono = ['rgba(150, 150, 78, A)', 'rgba(190, 150, 84, A)', 'rgba(228, 208, 150, A)', 'rgba(128, 104, 56, A)'][Math.floor(azar() * 4)];
    for (const [dx, dy] of [[0, 0], [ancho, 0], [-ancho, 0], [0, alto], [0, -alto]]) {
      const d = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      d.addColorStop(0, tono.replace('A', (0.16 + azar() * 0.16).toFixed(2)));
      d.addColorStop(1, tono.replace('A', '0'));
      g.fillStyle = d;
      g.fillRect(x + dx - r, y + dy - r, r * 2, r * 2);
    }
  }
  vetas(g, azar, -6, ancho + 12, alto, 320, { claras: 'rgba(238, 222, 170, A)', oscuras: 'rgba(92, 70, 30, A)', onda: 1.5, fuerza: 1.1 });
  vetas(ga, azar, -6, ancho + 12, alto, 170, { claras: 'rgba(255, 255, 255, A)', oscuras: 'rgba(0, 0, 0, A)', onda: 1.5, fuerza: 1.2 });
  // Pecas de hongo y rayones del uso.
  for (let i = 0; i < 420; i++) {
    g.fillStyle = `rgba(70, 48, 22, ${0.12 + azar() * 0.35})`;
    g.beginPath();
    g.ellipse(azar() * ancho, azar() * alto, 0.5 + azar() * 1.6, 0.6 + azar() * 3, 0, 0, TAU);
    g.fill();
  }
  for (let i = 0; i < 14; i++) {
    const x = azar() * ancho;
    const y = azar() * alto;
    g.strokeStyle = `rgba(80, 56, 26, ${0.2 + azar() * 0.25})`;
    g.lineWidth = 0.8;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (azar() - 0.5) * 30, y + 20 + azar() * 60);
    g.stroke();
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 1.3) };
}

/**
 * Cabuya: cuerda de fique torcida. La textura corre a lo largo de la cuerda
 * (a lo ancho del dibujo) y sus hebras van en diagonal.
 */
export function texturasDeCabuya() {
  const lado = 64;
  const azar = azarCon(61);
  const [c, g] = lienzo(lado, lado, '#b89860');
  const [ca, ga] = lienzo(lado, lado, '#606060');
  for (const [lienzoG, claro, oscuro] of [[g, 'rgba(232, 208, 156, 0.7)', 'rgba(70, 48, 20, 0.75)'], [ga, 'rgba(255, 255, 255, 0.9)', 'rgba(0, 0, 0, 0.9)']]) {
    // Cuatro hebras por baldosa, cada una con su lomo claro y su surco oscuro.
    for (let k = -1; k < 5; k++) {
      const x = k * 16;
      lienzoG.lineWidth = 6;
      lienzoG.strokeStyle = claro;
      lienzoG.beginPath();
      lienzoG.moveTo(x, lado);
      lienzoG.lineTo(x + 32, 0);
      lienzoG.stroke();
      lienzoG.lineWidth = 3;
      lienzoG.strokeStyle = oscuro;
      lienzoG.beginPath();
      lienzoG.moveTo(x + 8, lado);
      lienzoG.lineTo(x + 40, 0);
      lienzoG.stroke();
    }
  }
  // Pelusa: fibras sueltas más claras.
  for (let i = 0; i < 60; i++) {
    g.fillStyle = `rgba(240, 224, 180, ${azar() * 0.35})`;
    g.fillRect(azar() * lado, azar() * lado, 1 + azar() * 3, 1);
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 2.4) };
}

/** Tela de fique: una arpillera de hilos gruesos, color de fibra cruda. */
export function texturasDeFique() {
  const lado = 256;
  const hilo = 4;
  const azar = azarCon(67);
  const [c, g] = lienzo(lado, lado, '#c7b189');
  const [ca, ga] = lienzo(lado, lado, '#707070');
  for (let j = 0; j < lado / hilo; j++) {
    for (let i = 0; i < lado / hilo; i++) {
      const encima = (i + j) % 2 === 0;
      const tono = 150 + azar() * 70;
      g.fillStyle = `rgba(${tono + 30}, ${tono + 8}, ${tono - 38}, 0.55)`;
      ga.fillStyle = encima ? '#c8c8c8' : '#484848';
      // Cada cruce deja ver un hilo: el que pasa por encima.
      const [w, h] = encima ? [hilo, hilo - 1] : [hilo - 1, hilo];
      g.fillRect(i * hilo, j * hilo, w, h);
      ga.fillRect(i * hilo, j * hilo, w, h);
    }
  }
  // Hilos más gruesos y más oscuros de vez en cuando, como en la tela de verdad.
  for (let i = 0; i < 26; i++) {
    g.fillStyle = `rgba(110, 86, 48, ${0.1 + azar() * 0.16})`;
    if (azar() > 0.5) g.fillRect(0, Math.floor(azar() * 64) * hilo, lado, hilo);
    else g.fillRect(Math.floor(azar() * 64) * hilo, 0, hilo, lado);
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 1.8) };
}

/**
 * El cuerpo de la cerbatana: la madera va forrada de punta a punta con una
 * tira de bejuco enrollada y sellada con cera negra. Se ven las vueltas.
 */
export function texturasDeCera() {
  const ancho = 64;
  const alto = 256;
  const azar = azarCon(71);
  const [c, g] = lienzo(ancho, alto, '#1d1410');
  const [ca, ga] = lienzo(ancho, alto, '#808080');
  for (let y = 0; y < alto; y += 4) {
    const tono = 20 + azar() * 26;
    g.fillStyle = `rgb(${tono + 14}, ${tono + 4}, ${tono - 4})`;
    g.fillRect(0, y, ancho, 3);
    g.fillStyle = 'rgba(0, 0, 0, 0.7)';
    g.fillRect(0, y + 3, ancho, 1);
    ga.fillStyle = '#d0d0d0';
    ga.fillRect(0, y, ancho, 3);
    ga.fillStyle = '#202020';
    ga.fillRect(0, y + 3, ancho, 1);
  }
  // Goterones de cera y zonas gastadas donde se agarra.
  for (let i = 0; i < 30; i++) {
    g.fillStyle = azar() > 0.5 ? `rgba(90, 58, 32, ${0.1 + azar() * 0.2})` : `rgba(0, 0, 0, ${0.15 + azar() * 0.25})`;
    g.beginPath();
    g.ellipse(azar() * ancho, azar() * alto, 4 + azar() * 12, 3 + azar() * 16, 0, 0, TAU);
    g.fill();
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 1.5) };
}

/** Balso: madera blanda y muy clara, de veta apenas marcada. */
export function texturaDeBalso() {
  const lado = 128;
  const azar = azarCon(73);
  const [c, g] = lienzo(lado, lado, '#e8dcbb');
  vetas(g, azar, -4, lado + 8, lado, 80, { claras: 'rgba(255, 250, 232, A)', oscuras: 'rgba(150, 120, 80, A)', onda: 3, fuerza: 1.1 });
  return comoTextura(c);
}

/** Una hoja ancha de la selva: verde, con su nervio y sus venas. */
export function texturaDeHoja() {
  const ancho = 128;
  const alto = 256;
  const [c, g] = lienzo(ancho, alto);
  const fondo = g.createLinearGradient(0, 0, ancho, 0);
  fondo.addColorStop(0, '#2f6d2c');
  fondo.addColorStop(0.5, '#4f9338');
  fondo.addColorStop(1, '#2a6428');
  g.fillStyle = fondo;
  g.fillRect(0, 0, ancho, alto);
  g.strokeStyle = 'rgba(190, 224, 120, 0.5)';
  g.lineWidth = 1.2;
  for (let y = -40; y < alto; y += 9) {
    for (const lado of [-1, 1]) {
      g.beginPath();
      g.moveTo(ancho / 2, y + 40);
      g.quadraticCurveTo(ancho / 2 + lado * 30, y + 26, ancho / 2 + lado * 64, y);
      g.stroke();
    }
  }
  g.strokeStyle = '#cfe59a';
  g.lineWidth = 4;
  g.beginPath();
  g.moveTo(ancho / 2, 0);
  g.lineTo(ancho / 2, alto);
  g.stroke();
  return comoTextura(c);
}

/**
 * Tejido de werregue: rollos de fibra cosidos puntada a puntada, uno sobre
 * otro, con sus figuras teñidas. `franjas` dice qué se teje de abajo hacia
 * arriba: [{ tinte, figura, hileras }], con el tinte como índice de TINTES y
 * la figura como la entiende `enFigura`. La textura da la vuelta entera al
 * canasto: la figura se repite seis veces.
 */
export function texturasDeWerregue(franjas, semilla = 83) {
  const columnas = 48;
  const anchoFigura = 8;
  const puntada = 16;
  const hileras = franjas.reduce((suma, f) => suma + f.hileras, 0);
  const azar = azarCon(semilla);
  const [c, g] = lienzo(columnas * puntada, hileras * puntada, '#201610');
  const [ca, ga] = lienzo(columnas * puntada, hileras * puntada, '#101010');

  let fila = 0;
  for (const franja of franjas) {
    for (let h = 0; h < franja.hileras; h++, fila++) {
      // En el canvas la primera hilera queda abajo.
      const y = (hileras - 1 - fila) * puntada;
      for (let col = 0; col < columnas; col++) {
        const tenida = franja.tinte > 0 && enFigura(franja.figura, col % anchoFigura, h, anchoFigura);
        const tinte = TINTES[tenida ? franja.tinte : 0];
        const x = col * puntada;
        g.fillStyle = tinte.color;
        g.fillRect(x, y + 1, puntada, puntada - 2);
        // Cada puntada son varias hebras que abrazan el rollo.
        for (let k = 0; k < 4; k++) {
          const claro = azar() > 0.5;
          g.fillStyle = claro ? `rgba(255, 244, 214, ${0.05 + azar() * 0.14})` : `rgba(20, 10, 4, ${0.06 + azar() * 0.16})`;
          g.fillRect(x + k * 4 + (azar() > 0.5 ? 1 : 0), y + 1, 2, puntada - 2);
        }
        g.fillStyle = 'rgba(20, 10, 4, 0.34)';
        g.fillRect(x + puntada - 1, y + 1, 1, puntada - 2);
      }
      // El rollo es redondo: brilla al medio y se oscurece en las juntas.
      const lomo = g.createLinearGradient(0, y, 0, y + puntada);
      lomo.addColorStop(0, 'rgba(0, 0, 0, 0.42)');
      lomo.addColorStop(0.3, 'rgba(255, 240, 210, 0.1)');
      lomo.addColorStop(0.55, 'rgba(0, 0, 0, 0)');
      lomo.addColorStop(1, 'rgba(0, 0, 0, 0.5)');
      g.fillStyle = lomo;
      g.fillRect(0, y, columnas * puntada, puntada);

      const bulto = ga.createLinearGradient(0, y, 0, y + puntada);
      bulto.addColorStop(0, '#181818');
      bulto.addColorStop(0.5, '#e8e8e8');
      bulto.addColorStop(1, '#181818');
      ga.fillStyle = bulto;
      ga.fillRect(0, y, columnas * puntada, puntada);
      ga.fillStyle = 'rgba(0, 0, 0, 0.3)';
      for (let col = 0; col < columnas; col++) ga.fillRect(col * puntada + puntada - 2, y, 2, puntada);
    }
  }
  return { map: comoTextura(c), normalMap: relieveDe(ca, 2.2), hileras };
}

/** Arena negra de río: de cerca, granos de todos los grises. */
export function texturaDeArena() {
  const lado = 128;
  const azar = azarCon(89);
  const [c, g] = lienzo(lado, lado, '#2b2622');
  for (let i = 0; i < 2600; i++) {
    const tono = 20 + azar() * 90;
    g.fillStyle = `rgba(${tono + 12}, ${tono + 6}, ${tono}, ${0.35 + azar() * 0.5})`;
    g.fillRect(azar() * lado, azar() * lado, 1 + azar() * 1.6, 1 + azar() * 1.6);
  }
  return comoTextura(c);
}
