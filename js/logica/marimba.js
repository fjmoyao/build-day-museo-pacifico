// Lógica pura de la marimba: qué teclas tiene y cómo suena cada una. No toca el
// DOM ni el audio.

/**
 * Las teclas, de la más grave a la más aguda. Es una escala de do mayor: no es
 * la afinación tradicional de la marimba de chonta, pero permite que cualquiera
 * reconozca y toque una melodía.
 */
export const TECLAS = [
  { nombre: 'Do', frecuencia: 261.63 },
  { nombre: 'Re', frecuencia: 293.66 },
  { nombre: 'Mi', frecuencia: 329.63 },
  { nombre: 'Fa', frecuencia: 349.23 },
  { nombre: 'Sol', frecuencia: 392.0 },
  { nombre: 'La', frecuencia: 440.0 },
  { nombre: 'Si', frecuencia: 493.88 },
  { nombre: 'Do', frecuencia: 523.25 },
];

/**
 * Largo de una tecla como fracción de la más larga. Las graves son largas y las
 * agudas cortas, como en la marimba de verdad.
 */
export function largoDeTecla(indice, total = TECLAS.length, minimo = 0.6) {
  if (total <= 1) return 1;
  const t = Math.min(Math.max(indice / (total - 1), 0), 1);
  return 1 - t * (1 - minimo);
}

/**
 * Un toque corto para escuchar la marimba sola: pares [índice de tecla,
 * segundos desde el inicio]. Es un bordón sencillo en compás de seis.
 */
export const TOQUE_DE_MUESTRA = (() => {
  const compas = [0, 2, 4, 2, 4, 7, 0, 2, 4, 5, 4, 2, 0, 4, 7, 4, 2, 4, 0];
  const pulso = 0.19;
  return compas.map((tecla, i) => [tecla, i * pulso]);
})();

/** Velocidad del sonido en el aire tibio y húmedo de la selva, en metros por segundo. */
const VELOCIDAD_DEL_SONIDO = 346;

/**
 * Largo del canuto de guadua que hace resonar una nota, en metros. El canuto
 * está cerrado abajo por su nudo, así que resuena cuando mide un cuarto de la
 * onda de la nota: entre más grave, más largo.
 */
export function largoDeResonador(frecuencia) {
  return VELOCIDAD_DEL_SONIDO / (4 * frecuencia);
}

/**
 * La marimba que se exhibe en la sala: más teclas que la que se toca en el
 * celular, como las marimbas de verdad. Va de la tecla más grave a la más
 * aguda, con siete teclas por octava. Cada una trae su frecuencia, el largo de
 * la tecla y el de su canuto, en metros.
 *
 * Una tabla suena más agudo entre más corta, y su nota sube con el cuadrado de
 * lo que se acorta: por eso el largo va con la raíz de la frecuencia.
 */
export function marimbaDeExhibicion(cuantas = 18, { grave = 150, largoMayor = 0.56 } = {}) {
  const teclas = [];
  for (let i = 0; i < cuantas; i++) {
    const frecuencia = grave * 2 ** (i / 7);
    teclas.push({
      frecuencia,
      largoTecla: largoMayor * Math.sqrt(grave / frecuencia),
      largoTubo: largoDeResonador(frecuencia),
    });
  }
  return teclas;
}
