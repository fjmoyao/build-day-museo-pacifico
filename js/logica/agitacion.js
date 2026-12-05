// Lógica pura para reconocer sacudidas del celular. Recibe lecturas de
// aceleración { x, y, z } en m/s² y el tiempo en milisegundos; no toca los
// sensores ni el DOM, así que se prueba con Node.
//
// Se compara cada lectura con la anterior. Con el celular quieto la gravedad
// es la misma en las dos y se cancela; al agitarlo, el salto entre lecturas es
// grande.

export const AGITACION = {
  // Salto mínimo entre dos lecturas para contar como sacudida.
  umbral: 5,
  // Salto que cuenta como agitar con toda la fuerza.
  fuerte: 28,
  // Tiempo mínimo entre dos sonidos, para que no se amontonen.
  pausa: 70,
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Intensidad de una sacudida, de 0 a 1, según el salto de aceleración. */
export function intensidadDelSalto(salto, opciones = AGITACION) {
  return limitar((salto - opciones.umbral) / (opciones.fuerte - opciones.umbral), 0, 1);
}

/**
 * Detector de sacudidas. Se le pasa cada lectura del sensor con procesar();
 * devuelve null casi siempre y { intensidad } cuando hay una sacudida.
 */
export function crearDetectorDeAgitacion(opciones = AGITACION) {
  const o = { ...AGITACION, ...opciones };
  let anterior = null;
  let ultimoSonido = -Infinity;

  return {
    procesar(lectura, tiempo) {
      if (!lectura) return null;
      // Sin sensor, algunos navegadores mandan una lectura vacía. Si se tomara
      // como cero, la siguiente lectura real parecería una sacudida.
      if (lectura.x == null && lectura.y == null && lectura.z == null) return null;
      const actual = { x: lectura.x || 0, y: lectura.y || 0, z: lectura.z || 0 };
      const previa = anterior;
      anterior = actual;
      if (!previa) return null;

      const salto = Math.hypot(actual.x - previa.x, actual.y - previa.y, actual.z - previa.z);
      if (salto < o.umbral) return null;
      if (tiempo - ultimoSonido < o.pausa) return null;

      ultimoSonido = tiempo;
      return { intensidad: intensidadDelSalto(salto, o), salto };
    },
    reiniciar() {
      anterior = null;
      ultimoSonido = -Infinity;
    },
  };
}
