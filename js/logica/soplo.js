// Lógica pura para reconocer un soplo en el micrófono. Recibe números de
// volumen (RMS, de 0 a 1) y el tiempo en milisegundos; no toca el micrófono ni
// el DOM, así que se prueba con Node.
//
// La fuerza del dardo depende de cuánto dura el soplo, no de qué tan duro se
// sopla: el volumen que capta el micrófono cambia mucho de un celular a otro,
// la duración no. El dardo sale cuando el visitante deja de soplar.

export const SOPLO = {
  // El umbral se fija por encima del ruido de la sala, pero bajo: en el iPhone
  // un soplo normal llega al micrófono con poco volumen.
  factorAmbiente: 2.2,
  margenAmbiente: 0.015,
  umbralMinimo: 0.025,
  umbralMaximo: 0.2,
  // Un soplo dura; un golpe o una sílaba, no.
  duracionMinima: 120,
  // Soplar este tiempo da toda la fuerza. Al llegar aquí el dardo sale solo.
  duracionCompleta: 1300,
  // El soplo sigue vivo mientras el volumen no baje de esta fracción del umbral.
  fraccionDeSuelta: 0.5,
  // Un soplo real tiembla: se le perdonan bajones más cortos que esto.
  toleranciaDeCorte: 160,
  // Tiempo de descanso después de lanzar.
  pausa: 650,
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

/** Fuerza de un soplo, de 0 a 1, según cuántos milisegundos duró. */
export function fuerzaPorDuracion(milisegundos, opciones = SOPLO) {
  return limitar(milisegundos / opciones.duracionCompleta, 0, 1);
}

/**
 * Detector de soplos. Se le pasa el volumen cuadro a cuadro con procesar();
 * devuelve null casi siempre y { fuerza, duracion } cuando sale un dardo.
 */
export function crearDetectorDeSoplo({ umbral, opciones = SOPLO } = {}) {
  const o = { ...SOPLO, ...opciones };
  let limite = umbral ?? o.umbralMinimo;
  let soplando = false;
  let inicio = 0;
  // Último momento en que el volumen estuvo arriba: ahí termina el soplo.
  let ultimoAire = 0;
  let descansoHasta = -Infinity;
  // Después de lanzar hay que dejar de soplar antes de poder lanzar otra vez:
  // un soplo largo es un solo dardo.
  let esperandoSuelta = false;

  function lanzar(tiempo, duracion) {
    soplando = false;
    descansoHasta = tiempo + o.pausa;
    esperandoSuelta = true;
    return { fuerza: fuerzaPorDuracion(duracion, o), duracion };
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
    /** Qué tan cargado va el soplo actual, de 0 a 1. Crece mientras se sopla. */
    get carga() {
      return soplando ? fuerzaPorDuracion(ultimoAire - inicio, o) : 0;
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
          ultimoAire = tiempo;
        }
        return null;
      }

      if (volumen >= suelta) {
        ultimoAire = tiempo;
        // Se llenó: el dardo sale con toda la fuerza aunque siga soplando.
        if (tiempo - inicio >= o.duracionCompleta) return lanzar(tiempo, tiempo - inicio);
        return null;
      }

      // El volumen bajó. Si el bajón es corto, el soplo sigue.
      if (tiempo - ultimoAire < o.toleranciaDeCorte) return null;

      // Terminó. Si duró lo suficiente fue un soplo; si no, un ruido corto.
      const duracion = ultimoAire - inicio;
      if (duracion >= o.duracionMinima) return lanzar(tiempo, duracion);
      soplando = false;
      return null;
    },
    reiniciar() {
      soplando = false;
      descansoHasta = -Infinity;
      esperandoSuelta = false;
    },
  };
}
