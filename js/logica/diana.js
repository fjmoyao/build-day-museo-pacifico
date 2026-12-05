// Lógica pura del tiro a la diana. La fuerza del soplo (que crece con su
// duración) decide la altura a la que llega el dardo; el vaivén de la cerbatana
// en el momento de soltar decide qué tan a un lado cae.
//
// Las posiciones se miden en radios de la diana: (0, 0) es el centro y el borde
// está a distancia 1. La y positiva es hacia arriba.

export const DIANA = {
  anillos: 5,
  puntajeMaximo: 10,
  // Con menos fuerza que esta el dardo cae antes de llegar.
  fuerzaMinima: 0.15,
  // La fuerza que deja el dardo a la altura del centro. Soplar más fuerte lo
  // sube un poco, pero no lo saca de la diana.
  fuerzaIdeal: 0.75,
  // Cuánto se aleja hacia los lados la cerbatana al mecerse, en radios.
  alcanceLateral: 1.15,
  // Segundos de un vaivén completo.
  periodoVaiven: 2.8,
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Vaivén de la cerbatana en el tiempo: va y vuelve entre -1 y 1. */
export function vaiven(segundos, periodo = DIANA.periodoVaiven) {
  return Math.sin((segundos / periodo) * Math.PI * 2);
}

/** Puntos según la distancia al centro, en radios. Fuera de la diana, cero. */
export function puntosPorDistancia(distancia, opciones = DIANA) {
  if (!(distancia >= 0) || distancia > 1) return 0;
  const anillo = Math.min(Math.floor(distancia * opciones.anillos), opciones.anillos - 1);
  return Math.round(((opciones.anillos - anillo) / opciones.anillos) * opciones.puntajeMaximo);
}

/**
 * Resultado de un tiro.
 * - fuerza: de 0 a 1, la fuerza del soplo.
 * - desvio: de -1 a 1, el vaivén de la cerbatana al soplar.
 * Devuelve dónde cae el dardo, si llegó y cuántos puntos hizo.
 */
export function resultadoDelTiro({ fuerza, desvio = 0 }, opciones = DIANA) {
  const f = limitar(fuerza || 0, 0, 1);
  const d = limitar(desvio || 0, -1, 1);

  const x = d * opciones.alcanceLateral;
  const y = (f - opciones.fuerzaIdeal) / (opciones.fuerzaIdeal - opciones.fuerzaMinima);

  if (f < opciones.fuerzaMinima) {
    return { llega: false, zona: 'corto', x, y: -1.6, distancia: Infinity, puntos: 0 };
  }

  const distancia = Math.hypot(x, y);
  const puntos = puntosPorDistancia(distancia, opciones);
  let zona = 'fuera';
  if (puntos === opciones.puntajeMaximo) zona = 'centro';
  else if (puntos > 0) zona = 'diana';

  return { llega: true, zona, x, y, distancia, puntos };
}
