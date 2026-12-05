// Lógica pura para reconocer un soplo en el micrófono. Recibe números de
// volumen (RMS, de 0 a 1) y el tiempo en milisegundos; no toca el micrófono ni
// el DOM, así que se prueba con Node.

export const SOPLO = {
  // El umbral se fija por encima del ruido de la sala.
  factorAmbiente: 3.5,
  margenAmbiente: 0.04,
  umbralMinimo: 0.1,
  umbralMaximo: 0.4,
  // Un soplo dura; un golpe o una sílaba, no.
  duracionMinima: 120,
  // Si el soplo sigue, el dardo sale igual pasado este tiempo.
  duracionMaxima: 380,
  // Tiempo de descanso después de lanzar.
  pausa: 650,
  // Volumen que cuenta como soplar con toda la fuerza.
  volumenFuerte: 0.75,
  // Bajo esta fracción del umbral se considera que el soplo terminó.
  fraccionDeSuelta: 0.7,
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Umbral de soplo a partir de unas muestras de ruido ambiente. */
export function calcularUmbral(muestrasAmbiente, opciones = SOPLO) {
  if (!muestrasAmbiente || muestrasAmbiente.length === 0) return opciones.umbralMinimo;
  // Se descartan los picos sueltos (una voz, un golpe) usando un percentil alto
  // en lugar del máximo.
  const ordenadas = [...muestrasAmbiente].sort((a, b) => a - b);
  const ambiente = ordenadas[Math.floor((ordenadas.length - 1) * 0.8)];
  const umbral = Math.max(ambiente * opciones.factorAmbiente, ambiente + opciones.margenAmbiente);
  return limitar(umbral, opciones.umbralMinimo, opciones.umbralMaximo);
}

/** Fuerza de un soplo, de 0 a 1, según su volumen más alto. */
export function fuerzaDelSoplo(pico, umbral, opciones = SOPLO) {
  const techo = Math.max(opciones.volumenFuerte, umbral + 0.05);
  return limitar((pico - umbral) / (techo - umbral), 0, 1);
}

/**
 * Detector de soplos. Se le pasa el volumen cuadro a cuadro con procesar();
 * devuelve null casi siempre y { fuerza } en el momento en que sale un dardo.
 */
export function crearDetectorDeSoplo({ umbral, opciones = SOPLO } = {}) {
  const o = { ...SOPLO, ...opciones };
  let limite = umbral ?? o.umbralMinimo;
  let soplando = false;
  let inicio = 0;
  let pico = 0;
  let descansoHasta = -Infinity;
  // Después de lanzar hay que dejar de soplar antes de poder lanzar otra vez:
  // un soplo largo es un solo dardo.
  let esperandoSuelta = false;

  function lanzar(tiempo) {
    const fuerza = fuerzaDelSoplo(pico, limite, o);
    soplando = false;
    pico = 0;
    descansoHasta = tiempo + o.pausa;
    esperandoSuelta = true;
    return { fuerza };
  }

  return {
    get umbral() {
      return limite;
    },
    fijarUmbral(valor) {
      limite = valor;
    },
    /** ¿Hay un soplo en curso? Sirve para animar la pantalla. */
    get soplando() {
      return soplando;
    },
    /** Qué tan lleno va el soplo actual, de 0 a 1. */
    get carga() {
      return soplando ? fuerzaDelSoplo(pico, limite, o) : 0;
    },
    procesar(volumen, tiempo) {
      const suelta = limite * o.fraccionDeSuelta;

      if (esperandoSuelta) {
        if (volumen < suelta) esperandoSuelta = false;
        return null;
      }
      if (tiempo < descansoHasta) return null;

      if (!soplando) {
        if (volumen >= limite) {
          soplando = true;
          inicio = tiempo;
          pico = volumen;
        }
        return null;
      }

      pico = Math.max(pico, volumen);
      const duracion = tiempo - inicio;

      if (volumen < suelta) {
        // Terminó. Si duró lo suficiente fue un soplo; si no, un ruido corto.
        if (duracion >= o.duracionMinima) return lanzar(tiempo);
        soplando = false;
        pico = 0;
        return null;
      }

      if (duracion >= o.duracionMaxima) return lanzar(tiempo);
      return null;
    },
    reiniciar() {
      soplando = false;
      pico = 0;
      descansoHasta = -Infinity;
      esperandoSuelta = false;
    },
  };
}
