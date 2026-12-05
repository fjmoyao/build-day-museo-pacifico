// Motor de sonido del museo. Todo se sintetiza con Web Audio: no hay archivos.

let ctx = null;
let salida = null;
let ruidoCorto = null;

/**
 * Crea y desbloquea el audio. iOS solo lo permite dentro de un toque del
 * usuario, así que se llama desde el botón "Entrar al museo".
 */
export function iniciarAudio() {
  if (!ctx) {
    const Clase = window.AudioContext || window.webkitAudioContext;
    if (!Clase) return null;
    ctx = new Clase({ latencyHint: 'interactive' });

    const compresor = ctx.createDynamicsCompressor();
    salida = ctx.createGain();
    salida.gain.value = 0.9;
    salida.connect(compresor);
    compresor.connect(ctx.destination);

    // Al volver de segundo plano iOS deja el audio suspendido.
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && ctx.state !== 'running') ctx.resume().catch(() => {});
    });
  }

  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  // El modo de la sesión de audio (parlante o micrófono) no se toca aquí: lo
  // decide quien llama. Si esta función lo pusiera en parlante, apagaría el
  // micrófono de la cerbatana justo después de abrirlo.
  return ctx;
}

/** Pide a iOS que el sonido salga aunque el interruptor de silencio esté puesto. */
export function modoParlante() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch {
    // Navegadores sin audioSession: no hay nada que hacer.
  }
}

/**
 * Prepara a iOS para grabar y sonar a la vez. Se llama justo antes de pedir el
 * micrófono; al terminar hay que volver a modoParlante().
 */
export function modoMicrofono() {
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'play-and-record';
  } catch {
    // Navegadores sin audioSession: no hay nada que hacer.
  }
}

/** Devuelve el contexto y el nodo de salida, o null si el audio no ha iniciado. */
export function audio() {
  return ctx ? { ctx, salida } : null;
}

function bufferDeRuido() {
  if (!ruidoCorto) {
    const largo = Math.floor(ctx.sampleRate * 0.25);
    ruidoCorto = ctx.createBuffer(1, largo, ctx.sampleRate);
    const datos = ruidoCorto.getChannelData(0);
    for (let i = 0; i < largo; i++) datos[i] = Math.random() * 2 - 1;
  }
  return ruidoCorto;
}

/** Una ráfaga corta de ruido filtrado. Sirve para golpes, semillas y soplidos. */
export function rafagaDeRuido({ retraso = 0, duracion = 0.05, frecuencia = 3000, q = 1, volumen = 0.3 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + retraso;
  const fuente = ctx.createBufferSource();
  fuente.buffer = bufferDeRuido();
  fuente.loop = true;

  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = frecuencia;
  filtro.Q.value = q;

  const ganancia = ctx.createGain();
  ganancia.gain.setValueAtTime(0.0001, t);
  ganancia.gain.exponentialRampToValueAtTime(Math.max(volumen, 0.0002), t + 0.004);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, t + duracion);

  fuente.connect(filtro).connect(ganancia).connect(salida);
  fuente.start(t, Math.random() * 0.15);
  fuente.stop(t + duracion + 0.02);
}

/** Una tecla de madera: la voz de la marimba de chonta. */
export function tocarMadera(frecuencia, { retraso = 0, volumen = 0.7 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + retraso;

  // Cuerpo de la nota.
  const cuerpo = ctx.createOscillator();
  cuerpo.type = 'sine';
  cuerpo.frequency.value = frecuencia;
  const gCuerpo = ctx.createGain();
  gCuerpo.gain.setValueAtTime(0.0001, t);
  gCuerpo.gain.exponentialRampToValueAtTime(volumen, t + 0.004);
  gCuerpo.gain.exponentialRampToValueAtTime(0.0001, t + 0.85);
  cuerpo.connect(gCuerpo).connect(salida);
  cuerpo.start(t);
  cuerpo.stop(t + 0.9);

  // Armónico agudo que se apaga rápido: le da el timbre de madera.
  const brillo = ctx.createOscillator();
  brillo.type = 'sine';
  brillo.frequency.value = frecuencia * 4;
  const gBrillo = ctx.createGain();
  gBrillo.gain.setValueAtTime(0.0001, t);
  gBrillo.gain.exponentialRampToValueAtTime(volumen * 0.28, t + 0.003);
  gBrillo.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
  brillo.connect(gBrillo).connect(salida);
  brillo.start(t);
  brillo.stop(t + 0.2);

  // El golpe del mazo.
  rafagaDeRuido({ retraso, duracion: 0.03, frecuencia: 2200, q: 0.8, volumen: volumen * 0.22 });
}

/** Saludo al entrar: una subida corta de marimba. */
export function sonarBienvenida() {
  const notas = [293.66, 349.23, 392.0, 440.0, 523.25, 587.33];
  notas.forEach((nota, i) => {
    tocarMadera(nota, { retraso: 0.05 + i * 0.11, volumen: 0.55 });
  });
}
