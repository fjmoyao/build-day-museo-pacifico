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
