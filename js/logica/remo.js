// Lógica pura del viaje en potrillo: cómo responde la canoa a cada palada, por
// dónde la lleva la corriente, dónde están las palizadas y el muelle, y cómo
// se reconoce una palada en el ladeo del celular. No toca la pantalla ni los
// sensores: se prueba con Node.
//
// Las medidas van en metros y segundos, en el mismo mapa del paisaje: x corre
// río abajo y z cruza el río. El rumbo es el de la mirada del museo: con rumbo
// 0 se va hacia -z y un rumbo que crece gira a la izquierda.

import { azarCon, ejeDelRio, tierraAdentro, orilla } from './paisaje.js';

export const REMO = {
  // Lo que gana la canoa con cada palada, y su tope.
  impulso: 0.95,
  velocidadMaxima: 3.4,
  // En cuántos segundos el agua le quita casi toda la velocidad y el giro.
  frenoAgua: 2.4,
  frenoGiro: 0.55,
  // Cuánto gira con una palada (radianes por segundo, que luego se apagan).
  torque: 0.5,
  // Lo que empuja el río, río abajo.
  corriente: 0.55,
  // La canoa no se acerca a la orilla más que esto.
  margenOrilla: 2.2,
  // Medio ancho de la canoa, para los choques.
  radioCanoa: 0.6,
  // Cuánto se adelanta la proa y se atrasa la popa desde el centro, y su grosor.
  eslora: 1.75,
  radioPunta: 0.3,
  // A esta distancia del muelle ya se llegó.
  radioMeta: 5.5,
};

/** Hacia dónde avanza la canoa con ese rumbo. */
export function proa(rumbo) {
  return { x: -Math.sin(rumbo), z: -Math.cos(rumbo) };
}

/** Hacia dónde empuja el río a la altura de x: sigue sus meandros. */
export function corrienteEn(x) {
  const paso = 0.5;
  const dz = (ejeDelRio(x + paso) - ejeDelRio(x - paso)) / (paso * 2);
  const largo = Math.hypot(1, dz);
  return { x: 1 / largo, z: dz / largo };
}

/** De dónde sale la canoa: del muelle de la casa, mirando río abajo. */
export const SALIDA = { x: 7, z: 15, rumbo: -Math.PI / 2 };

/** La casa del museo y su muelle: la canoa los rodea, no los atraviesa. */
export const CASA = { x: 0, z: 1.5, radio: 11.5 };

/**
 * El muelle de llegada: sale de la orilla derecha, río abajo. Devuelve su
 * punta ({ x, z }, a donde hay que llegar), dónde nace en la orilla y hacia
 * dónde mira.
 */
export function muelleDeLlegada(x = 84, largo = 7) {
  const borde = orilla(x, 1);
  return {
    x,
    z: borde - largo,
    raiz: { x, z: borde + 1.5 },
    largo: largo + 1.5,
  };
}

/**
 * Las palizadas: troncos que el río trae y deja atravesados. Van sembradas
 * entre la salida y el muelle, a un lado y al otro del camino recto, para que
 * haya que esquivarlas. Cada una es { x, z, giro, largo, radio }: su centro,
 * hacia dónde apunta, cuánto mide y qué tan gruesa es.
 */
export function sembrarPalizadas({ semilla = 7, cuantas = 7, salida = SALIDA, meta = muelleDeLlegada() } = {}) {
  const azar = azarCon(semilla);
  const dx = meta.x - salida.x;
  const dz = meta.z - salida.z;
  const largoCamino = Math.hypot(dx, dz);
  // Hacia la izquierda de quien va de la salida al muelle.
  const lado = { x: dz / largoCamino, z: -dx / largoCamino };
  const palizadas = [];
  for (let i = 0; i < cuantas; i++) {
    const avance = 0.2 + (0.66 * (i + azar() * 0.5)) / cuantas;
    // Se alternan a un lado y al otro, y siempre pisan el camino recto.
    const corrida = (i % 2 ? 1 : -1) * (0.6 + azar() * 2.2);
    const largo = 3.6 + azar() * 2.2;
    palizadas.push({
      x: salida.x + dx * avance + lado.x * corrida,
      z: salida.z + dz * avance + lado.z * corrida,
      // Atravesadas al camino, cada una con su descuadre.
      giro: Math.atan2(lado.z, lado.x) + (azar() - 0.5) * 0.9,
      largo,
      radio: 0.24 + azar() * 0.12,
    });
  }
  return palizadas.filter((p) => tierraAdentro(p.x, p.z) < -4);
}

/** Distancia de un punto al tronco de una palizada, y hacia dónde queda el punto. */
export function distanciaAPalizada(punto, palizada) {
  const ux = Math.cos(palizada.giro);
  const uz = Math.sin(palizada.giro);
  const rx = punto.x - palizada.x;
  const rz = punto.z - palizada.z;
  const medio = palizada.largo / 2;
  const t = Math.min(Math.max(rx * ux + rz * uz, -medio), medio);
  const px = rx - ux * t;
  const pz = rz - uz * t;
  const d = Math.hypot(px, pz);
  return { distancia: d, x: d > 1e-6 ? px / d : -uz, z: d > 1e-6 ? pz / d : ux };
}

/**
 * Un viaje en potrillo. Se le avisa cada palada con palada(lado) y se le hace
 * correr el tiempo con avanzar(dt), que devuelve lo que pasó en ese instante:
 * una lista con 'orilla', 'choque' o 'llegada'.
 */
export function crearViaje({ palizadas = sembrarPalizadas(), meta = muelleDeLlegada(), opciones = {} } = {}) {
  const o = { ...REMO, ...opciones };
  const e = {
    x: SALIDA.x,
    z: SALIDA.z,
    rumbo: SALIDA.rumbo,
    velocidad: 0,
    giro: 0,
    tiempo: 0,
    paladas: 0,
    choques: 0,
    llegada: false,
  };
  const tocando = new Set();
  let enOrilla = false;

  function sacarDe(centroX, centroZ, radio, eventos, clave) {
    const dx = e.x - centroX;
    const dz = e.z - centroZ;
    const d = Math.hypot(dx, dz);
    if (d >= radio) {
      tocando.delete(clave);
      return;
    }
    const nx = d > 1e-6 ? dx / d : 1;
    const nz = d > 1e-6 ? dz / d : 0;
    e.x = centroX + nx * radio;
    e.z = centroZ + nz * radio;
    if (!tocando.has(clave)) {
      tocando.add(clave);
      e.velocidad *= 0.35;
      e.choques += 1;
      eventos.push('choque');
    }
  }

  return {
    estado: e,
    meta,
    palizadas,

    /** Una palada: lado -1 es a la izquierda de la canoa; 1, a la derecha. */
    palada(lado, fuerza = 1) {
      if (e.llegada) return false;
      e.velocidad = Math.min(o.velocidadMaxima, e.velocidad + o.impulso * fuerza);
      // Remar a la derecha empuja la proa hacia la izquierda, y al revés.
      e.giro += lado * o.torque * fuerza;
      e.paladas += 1;
      return true;
    },

    avanzar(dt) {
      const eventos = [];
      if (!e.llegada) e.tiempo += dt;

      e.rumbo += e.giro * dt;
      e.giro *= Math.exp(-dt / o.frenoGiro);
      e.velocidad *= Math.exp(-dt / o.frenoAgua);

      const adelante = proa(e.rumbo);
      const rio = corrienteEn(e.x);
      // Ya en el muelle, la corriente no se la lleva.
      const corriente = e.llegada ? 0 : o.corriente;
      e.x += (adelante.x * e.velocidad + rio.x * corriente) * dt;
      e.z += (adelante.z * e.velocidad + rio.z * corriente) * dt;

      // La orilla: la canoa encalla en el bajo y vuelve hacia el agua.
      const sobra = tierraAdentro(e.x, e.z) + o.margenOrilla;
      if (sobra > 0) {
        const haciaElRio = Math.sign(ejeDelRio(e.x) - e.z) || 1;
        e.z += haciaElRio * sobra;
        if (!enOrilla) {
          enOrilla = true;
          e.velocidad *= 0.4;
          eventos.push('orilla');
        }
      } else if (sobra < -1) {
        enOrilla = false;
      }

      // La casa, río arriba, y las palizadas.
      sacarDe(CASA.x, CASA.z, CASA.radio, eventos, 'casa');
      // La canoa es larga: chocan el centro, la proa y la popa.
      const puntos = [
        { adelante: 0, radio: o.radioCanoa },
        { adelante: o.eslora, radio: o.radioPunta },
        { adelante: -o.eslora, radio: o.radioPunta },
      ];
      palizadas.forEach((p, i) => {
        let toca = false;
        let holgura = Infinity;
        for (const punto of puntos) {
          const c = distanciaAPalizada({ x: e.x + adelante.x * punto.adelante, z: e.z + adelante.z * punto.adelante }, p);
          const radio = p.radio + punto.radio;
          holgura = Math.min(holgura, c.distancia - radio);
          if (c.distancia >= radio) continue;
          toca = true;
          e.x += c.x * (radio - c.distancia);
          e.z += c.z * (radio - c.distancia);
        }
        if (!toca) {
          // Solo cuando la canoa se aparta del todo cuenta como otro choque:
          // si no, rozar el tronco sonaría a golpe en cada cuadro.
          if (holgura > 0.6) tocando.delete(i);
          return;
        }
        if (!tocando.has(i)) {
          tocando.add(i);
          e.velocidad *= 0.35;
          e.choques += 1;
          eventos.push('choque');
        }
      });

      if (!e.llegada && Math.hypot(e.x - meta.x, e.z - meta.z) < o.radioMeta) {
        e.llegada = true;
        eventos.push('llegada');
      }
      return eventos;
    },

    /** Cuántos metros faltan para el muelle. */
    get falta() {
      return Math.hypot(e.x - meta.x, e.z - meta.z);
    },

    /**
     * Hacia dónde queda el muelle, visto desde la canoa: 0 es justo adelante;
     * positivo, a la izquierda; negativo, a la derecha. En radianes.
     */
    get haciaLaMeta() {
      const rumboMeta = Math.atan2(-(meta.x - e.x), -(meta.z - e.z));
      let d = (rumboMeta - e.rumbo) % (Math.PI * 2);
      if (d > Math.PI) d -= Math.PI * 2;
      if (d < -Math.PI) d += Math.PI * 2;
      return d;
    },
  };
}

export const PALADA = {
  // Ladeo del celular (radianes) que cuenta como palada: unos 13 grados.
  umbral: 0.23,
  // Antes de otra palada del mismo lado hay que volver casi al centro.
  rearme: 0.1,
  // Tiempo mínimo entre dos paladas, en milisegundos.
  pausa: 260,
  // Qué tanto se suaviza el ladeo para no confundirlo con el temblor.
  suavizado: 0.35,
};

/**
 * Reconoce paladas en el ladeo del celular. Se le pasa cada lectura con
 * procesar(ladeo, tiempo); devuelve null casi siempre y { lado } cuando el
 * celular se recuesta a un lado: -1 a la izquierda, 1 a la derecha.
 */
export function crearDetectorDePaladas(opciones = {}) {
  const o = { ...PALADA, ...opciones };
  let suave = null;
  let ultimoLado = 0;
  let ultima = -Infinity;

  return {
    procesar(ladeo, tiempo) {
      if (ladeo == null || Number.isNaN(ladeo)) return null;
      suave = suave === null ? ladeo : suave + (ladeo - suave) * o.suavizado;

      // De vuelta al centro: se puede remar otra vez del mismo lado.
      if (Math.abs(suave) < o.rearme) ultimoLado = 0;
      if (Math.abs(suave) < o.umbral) return null;

      const lado = Math.sign(suave);
      if (lado === ultimoLado || tiempo - ultima < o.pausa) return null;
      ultimoLado = lado;
      ultima = tiempo;
      return { lado };
    },
    get ladeo() {
      return suave || 0;
    },
  };
}
