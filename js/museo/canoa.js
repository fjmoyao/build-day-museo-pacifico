// La canoa del Pacífico y su remo, modelados por código: el casco de un solo
// tronco (potrillo) y el canalete. Los usan la obra del potrillo en la sala y
// la experiencia de remar.

import * as THREE from '../../vendor/three/three.module.js';
import { escalarUV } from './taller.js';

/** Medidas de un potrillo: largo, manga (medio ancho), puntal (hondo) y arrufo (lo que suben las puntas). */
export const POTRILLO = { largo: 4.4, manga: 0.34, puntal: 0.27, arrufo: 0.13 };

/** A qué altura queda la borda del casco, medida desde su origen. */
export function alturaDeBorda(t, { puntal, arrufo } = POTRILLO) {
  return arrufo * t * t + puntal * 0.55;
}

/** Medio ancho del casco a lo largo: `t` va de -1 (popa) a 1 (proa). */
export function mangaEn(t, { manga } = POTRILLO) {
  return manga * (1 - Math.abs(t) ** 2.4) ** 0.7;
}

/**
 * El casco: va a lo largo de z, ancho al centro y afilado en las puntas, que
 * además se levantan. El fondo queda un poco por debajo del origen. Es una
 * sola lámina: su material debe dibujarse por las dos caras.
 */
export function cascoDeCanoa(medidas = POTRILLO, { cuadernas = 18, puntos = 8 } = {}) {
  const { largo, puntal } = medidas;
  const posiciones = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= cuadernas; i++) {
    const t = (i / cuadernas) * 2 - 1;
    const manga = mangaEn(t, medidas);
    const hondo = puntal * (1 - Math.abs(t) ** 3.2) ** 0.5;
    const borda = alturaDeBorda(t, medidas);
    for (let j = 0; j <= puntos; j++) {
      const a = (j / puntos) * Math.PI;
      posiciones.push(-manga * Math.cos(a), borda - hondo * Math.sin(a) ** 0.75, (t * largo) / 2);
      uvs.push(j / puntos, (i / cuadernas) * (largo / 1.76));
    }
  }
  for (let i = 0; i < cuadernas; i++) {
    for (let j = 0; j < puntos; j++) {
      const a = i * (puntos + 1) + j;
      const b = a + puntos + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Por dónde pasa la borda de un lado (-1 o 1): una lista de puntos [x, y, z]. */
export function bordaDeCanoa(lado, medidas = POTRILLO, tramos = 14) {
  const puntos = [];
  for (let i = 0; i <= tramos; i++) {
    const t = ((i / tramos) * 2 - 1) * 0.985;
    puntos.push([lado * mangaEn(t, medidas), alturaDeBorda(t, medidas), (t * medidas.largo) / 2]);
  }
  return puntos;
}

/**
 * El canalete, de pie: la pala abajo, con su punta en el origen, y arriba la
 * muleta por donde se agarra. Devuelve sus partes como geometrías sueltas.
 */
export function partesDeCanalete(largo = 1.5) {
  const pala = { largo: largo * 0.36, ancho: 0.15 };
  const partes = [];

  // La pala: una hoja ancha que termina en punta.
  const hoja = new THREE.Shape();
  const m = pala.ancho / 2;
  hoja.moveTo(0, 0);
  hoja.bezierCurveTo(m * 0.55, pala.largo * 0.1, m, pala.largo * 0.34, m, pala.largo * 0.6);
  hoja.bezierCurveTo(m, pala.largo * 0.86, m * 0.3, pala.largo * 0.96, 0.016, pala.largo);
  hoja.lineTo(-0.016, pala.largo);
  hoja.bezierCurveTo(-m * 0.3, pala.largo * 0.96, -m, pala.largo * 0.86, -m, pala.largo * 0.6);
  hoja.bezierCurveTo(-m, pala.largo * 0.34, -m * 0.55, pala.largo * 0.1, 0, 0);
  const geoPala = new THREE.ExtrudeGeometry(hoja, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1, curveSegments: 8 });
  geoPala.translate(0, 0, -0.004);
  partes.push(escalarUV(geoPala, 1 / 0.3, 1 / 0.6));

  // El palo, que se adelgaza hacia la mano.
  const altoPalo = largo - pala.largo * 0.8 - 0.03;
  const palo = new THREE.CylinderGeometry(0.014, 0.018, altoPalo, 8);
  palo.translate(0, pala.largo * 0.8 + altoPalo / 2, 0);
  partes.push(escalarUV(palo, 1, altoPalo / 0.6));

  // La muleta: el travesaño donde descansa la palma de la mano.
  const muleta = new THREE.CylinderGeometry(0.016, 0.016, 0.11, 8);
  muleta.rotateZ(Math.PI / 2);
  muleta.translate(0, largo - 0.016, 0);
  partes.push(muleta);
  return partes;
}
