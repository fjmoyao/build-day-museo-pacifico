// Lógica pura del barequeo: qué pasa con la arena y el oro dentro de la batea
// según cómo se menea. Recibe la inclinación de la batea ({ x, y }, de largo
// entre 0 y 1) y el tiempo; no toca la pantalla ni los sensores, así que se
// prueba con Node.
//
// Cómo funciona: al menear la batea en círculos el agua da vueltas. Ese
// remolino lleva hacia el borde lo liviano, la arena, que se va con el agua; el
// oro pesa más y se queda en el fondo. Pero si el meneo es brusco, el agua se
// riega y se lleva también el oro. La batea se mide como un círculo de radio 1.

import { azarCon } from './paisaje.js';

export const BATEA = {
  granos: 420,
  pepitas: 6,
  // Remolino mínimo para que el agua arrastre arena, y con cuánto rinde del todo.
  suave: 0.35,
  pleno: 1.6,
  // Remolino con el que el agua ya se riega y empieza a llevarse el oro.
  brusco: 5.5,
  // Qué tan rápido puede cambiar la inclinación, sostenido, antes de que
  // cuente como sacudir la batea. Un solo golpe no alcanza a pasar de aquí.
  sacudon: 7,
  // Qué tan rápido sale la arena y qué tan rápido se riega el oro.
  arrastre: 0.065,
  riego: 0.9,
  // Segundos que tarda el agua en seguir a la batea, y la batea a la mano.
  inerciaDelAgua: 0.25,
  inerciaDeLaMano: 0.05,
  // Con esta fracción de arena, o menos, la batea ya está lavada.
  limpia: 0.08,
  // Cada pepita aparece cuando queda esta fracción de arena, o menos.
  hondura: [0.74, 0.62, 0.5, 0.4, 0.3, 0.2],
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

/**
 * Una batea con arena y oro. Se le pasa la inclinación en cada cuadro con
 * avanzar(dt, inclinacion), que devuelve lo que pasó:
 *  - lavados: granos de arena que se llevó el agua,
 *  - aparecidas: pepitas que quedaron a la vista,
 *  - perdidas: pepitas que se regaron,
 *  - brusco: si el meneo está regando el agua.
 */
export function crearBatea({ semilla = 3, opciones = {} } = {}) {
  const o = { ...BATEA, ...opciones };
  const azar = azarCon(semilla);

  // La arena cubre el fondo; lo más liviano es lo primero que se va.
  const granos = Array.from({ length: o.granos }, () => ({
    r: 0.06 + Math.sqrt(azar()) * 0.78,
    angulo: azar() * Math.PI * 2,
    ligereza: 0.45 + azar() * 1.1,
    tamano: 0.6 + azar() * 0.8,
    dentro: true,
  }));
  // El oro está en el fondo, bajo la arena.
  const pepitas = Array.from({ length: o.pepitas }, (_, i) => ({
    r: 0.1 + azar() * 0.34,
    angulo: (i / o.pepitas) * Math.PI * 2 + azar() * 0.8,
    tamano: 0.75 + azar() * 0.6,
    hondura: o.hondura[i % o.hondura.length],
    dentro: true,
    vista: false,
  }));
  // Cada pepita tiene su sitio en el fondo: allá vuelve cuando el agua se calma.
  for (const p of pepitas) p.asiento = p.r;

  let mano = { x: 0, y: 0 };
  let remolino = 0;
  let agitacion = 0;
  let quedan = o.granos;
  let tiempo = 0;

  const batea = {
    granos,
    pepitas,

    avanzar(dt, inclinacion) {
      const resultado = { lavados: 0, aparecidas: 0, perdidas: 0, brusco: false };
      if (dt <= 0) return resultado;
      tiempo += dt;

      // La batea sigue a la mano con un poco de retraso: así el temblor del
      // sensor no se confunde con un sacudón.
      const objetivo = inclinacion || { x: 0, y: 0 };
      const k = 1 - Math.exp(-dt / o.inerciaDeLaMano);
      const nueva = { x: mano.x + (objetivo.x - mano.x) * k, y: mano.y + (objetivo.y - mano.y) * k };
      const vx = (nueva.x - mano.x) / dt;
      const vy = (nueva.y - mano.y) / dt;
      // Dar vueltas: la inclinación gira alrededor del centro.
      const giro = nueva.x * vy - nueva.y * vx;
      const cambio = Math.hypot(vx, vy);
      mano = nueva;

      remolino += (giro - remolino) * (1 - Math.exp(-dt / o.inerciaDelAgua));
      const fuerza = Math.abs(remolino);
      const sentido = Math.sign(remolino) || 1;

      const arrastre = limitar((fuerza - o.suave) / (o.pleno - o.suave), 0, 1);
      agitacion += (cambio - agitacion) * (1 - Math.exp(-dt / 0.3));
      const riego = Math.max(limitar((fuerza - o.brusco) / o.brusco, 0, 1.5), limitar((agitacion - o.sacudon) / o.sacudon, 0, 1.5));
      resultado.brusco = riego > 0.05;

      const vuelta = sentido * Math.min(fuerza, o.pleno * 2) * 0.8;
      for (const g of granos) {
        if (!g.dentro) continue;
        g.angulo += vuelta * (0.55 + 0.45 * g.ligereza) * dt;
        g.r += g.ligereza * (arrastre * o.arrastre + riego * o.riego * 0.25) * (0.35 + g.r) * dt;
        if (g.r >= 1) {
          g.dentro = false;
          quedan -= 1;
          resultado.lavados += 1;
        }
      }

      const arena = quedan / o.granos;
      for (const p of pepitas) {
        if (!p.dentro) continue;
        p.angulo += vuelta * 0.25 * dt;
        // Cuando el agua se riega, el oro se va antes que la arena del fondo.
        if (riego > 0.05) p.r += riego * o.riego * (0.4 + p.r) * dt;
        // Con el agua mansa, el oro vuelve al fondo.
        else p.r = Math.max(p.asiento, p.r - 0.18 * p.r * dt);
        if (p.r >= 1) {
          p.dentro = false;
          p.vista = false;
          resultado.perdidas += 1;
          continue;
        }
        if (!p.vista && arena <= p.hondura) {
          p.vista = true;
          resultado.aparecidas += 1;
        }
      }
      return resultado;
    },

    /** Fracción de arena que queda, de 1 a 0. */
    get arena() {
      return quedan / o.granos;
    },
    /** Pepitas que siguen en la batea. */
    get oro() {
      return pepitas.filter((p) => p.dentro).length;
    },
    /** Pepitas que ya se ven. */
    get oroALaVista() {
      return pepitas.filter((p) => p.dentro && p.vista).length;
    },
    /** Qué tan fuerte da vueltas el agua, con su sentido. */
    get remolino() {
      return remolino;
    },
    /** Hacia dónde está inclinada la batea, ya suavizada. */
    get inclinacion() {
      return { ...mano };
    },
    /** La batea está lavada: no queda arena, o ya no queda oro que cuidar. */
    get terminada() {
      return quedan / o.granos <= o.limpia || pepitas.every((p) => !p.dentro);
    },
    get tiempo() {
      return tiempo;
    },
  };
  return batea;
}
