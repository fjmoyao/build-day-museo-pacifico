// Lógica pura para reconocer sacudidas del celular. Recibe lecturas de
// aceleración { x, y, z } en m/s² (con la gravedad incluida) y el tiempo en
// milisegundos; no toca los sensores ni el DOM, así que se prueba con Node.
//
// Cómo funciona: se lleva una estimación lenta de la gravedad y se le resta a
// cada lectura; lo que queda es el movimiento de la mano. Cada vez que ese
// movimiento sube por encima del umbral y empieza a bajar hay una sacudida, y
// su intensidad es qué tan alto llegó. Al agitar de ida y vuelta suena dos
// veces por ciclo, como un guasá de verdad.

export const AGITACION = {
  // Movimiento mínimo de la mano (m/s²) para que cuente como sacudida.
  umbral: 3.5,
  // Movimiento que cuenta como agitar con toda la fuerza.
  fuerte: 20,
  // Tiempo mínimo entre dos sonidos, para que no se amontonen.
  pausa: 70,
  // Antes de contar otra sacudida el movimiento tiene que bajar: o por debajo
  // de esta fracción del umbral, o a menos de la mitad del golpe anterior. Lo
  // segundo hace falta al agitar muy fuerte, cuando el movimiento pasa por cero
  // tan rápido que ninguna lectura alcanza a verlo quieto.
  rearme: 0.6,
  rearmePorGolpe: 0.45,
  // Pasado este tiempo desde el último golpe se puede contar otro aunque el
  // movimiento no haya bajado. Hace falta cuando la mano hace un óvalo en vez
  // de ir y volver en línea recta: ahí el movimiento nunca se acerca a cero y,
  // sin esto, el guasá sonaría una vez y se quedaría mudo.
  rearmePorTiempo: 120,
  // Qué tan rápido sigue la estimación de gravedad a las lecturas (por
  // lectura, a unas 60 por segundo). Lenta, para no confundirla con la mano.
  seguimientoGravedad: 0.08,
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Intensidad de una sacudida, de 0 a 1, según qué tan fuerte fue el movimiento. */
export function intensidadDelMovimiento(movimiento, opciones = AGITACION) {
  return limitar((movimiento - opciones.umbral) / (opciones.fuerte - opciones.umbral), 0, 1);
}

/**
 * Detector de sacudidas. Se le pasa cada lectura del sensor con procesar();
 * devuelve null casi siempre y { intensidad } cuando hay una sacudida.
 */
export function crearDetectorDeAgitacion(opciones = AGITACION) {
  const o = { ...AGITACION, ...opciones };
  let gravedad = null;
  let armado = true;
  let enCresta = false;
  let pico = 0;
  let ultimoGolpe = 0;
  let tiempoDelGolpe = -Infinity;
  let previo = 0;
  let ultimoSonido = -Infinity;

  return {
    procesar(lectura, tiempo) {
      if (!lectura) return null;
      // Sin sensor, algunos navegadores mandan una lectura vacía. Si se tomara
      // como cero, la siguiente lectura real parecería una sacudida.
      if (lectura.x == null && lectura.y == null && lectura.z == null) return null;
      const a = { x: lectura.x || 0, y: lectura.y || 0, z: lectura.z || 0 };

      // La primera lectura fija la gravedad: no hay con qué compararla.
      if (!gravedad) {
        gravedad = a;
        return null;
      }

      const movimiento = Math.hypot(a.x - gravedad.x, a.y - gravedad.y, a.z - gravedad.z);
      gravedad = {
        x: gravedad.x + (a.x - gravedad.x) * o.seguimientoGravedad,
        y: gravedad.y + (a.y - gravedad.y) * o.seguimientoGravedad,
        z: gravedad.z + (a.z - gravedad.z) * o.seguimientoGravedad,
      };

      const subiendo = movimiento > previo;
      previo = movimiento;

      if (!armado) {
        const piso = Math.max(o.umbral * o.rearme, ultimoGolpe * o.rearmePorGolpe);
        const pasoElTiempo = tiempo - tiempoDelGolpe >= o.rearmePorTiempo;
        if (movimiento >= piso && !pasoElTiempo) return null;
        armado = true;
      }

      if (!enCresta) {
        // Solo empieza una sacudida si el movimiento va en aumento: así la
        // bajada del golpe anterior no se cuenta como uno nuevo.
        if (movimiento >= o.umbral && subiendo) {
          enCresta = true;
          pico = movimiento;
        }
        return null;
      }

      // Sigue subiendo: todavía no es el tope de la sacudida.
      if (movimiento >= pico) {
        pico = movimiento;
        return null;
      }

      // Empezó a bajar: este fue el golpe.
      const golpe = pico;
      enCresta = false;
      armado = false;
      pico = 0;
      ultimoGolpe = golpe;
      tiempoDelGolpe = tiempo;
      if (tiempo - ultimoSonido < o.pausa) return null;
      ultimoSonido = tiempo;
      return { intensidad: intensidadDelMovimiento(golpe, o), movimiento: golpe };
    },
    reiniciar() {
      gravedad = null;
      armado = true;
      enCresta = false;
      pico = 0;
      ultimoGolpe = 0;
      tiempoDelGolpe = -Infinity;
      previo = 0;
      ultimoSonido = -Infinity;
    },
  };
}
