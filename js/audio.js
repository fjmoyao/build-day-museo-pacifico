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

/** Una chispa de metal: el oro que aparece en la batea. */
export function tocarOro(frecuencia = 1760, { retraso = 0, volumen = 0.4 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + retraso;
  // Dos parciales que no son armónicos entre sí suenan a metal pequeño.
  for (const [multiplo, fuerza, cola] of [[1, 1, 0.7], [2.76, 0.45, 0.35], [5.4, 0.2, 0.16]]) {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = frecuencia * multiplo;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(volumen * fuerza, 0.0002), t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + cola);
    osc.connect(g).connect(salida);
    osc.start(t);
    osc.stop(t + cola + 0.05);
  }
}

/** Un chapoteo: la pala del canalete al entrar al agua, o el agua que se riega. */
export function sonarChapoteo(fuerza = 0.6, retraso = 0) {
  if (!ctx) return;
  chapoteo(salida, ctx.currentTime + retraso, fuerza);
}

/** Una gota que cae al agua. */
export function sonarGota(frecuencia = 600, volumen = 0.1, retraso = 0) {
  if (!ctx) return;
  burbuja(salida, ctx.currentTime + retraso, frecuencia, volumen);
}

// ---------- Selva y río: el sonido de la entrada ----------

let ruidoLargo = null;
function bufferDeRuidoLargo() {
  if (!ruidoLargo) {
    const largo = Math.floor(ctx.sampleRate * 2);
    ruidoLargo = ctx.createBuffer(1, largo, ctx.sampleRate);
    const datos = ruidoLargo.getChannelData(0);
    for (let i = 0; i < largo; i++) datos[i] = Math.random() * 2 - 1;
  }
  return ruidoLargo;
}

/** Envolvente simple: sube rápido, se sostiene y cae. */
function envolvente(ganancia, t, subida, tope, duracion) {
  ganancia.gain.setValueAtTime(0.0001, t);
  ganancia.gain.exponentialRampToValueAtTime(Math.max(tope, 0.0002), t + subida);
  ganancia.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
}

/** Una burbuja: un tono corto que sube, como una gota al caer al agua. */
function burbuja(destino, t, frecuencia, volumen) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frecuencia, t);
  osc.frequency.exponentialRampToValueAtTime(frecuencia * 2.3, t + 0.07);
  const g = ctx.createGain();
  envolvente(g, t, 0.008, volumen, 0.11);
  osc.connect(g).connect(destino);
  osc.start(t);
  osc.stop(t + 0.13);
}

/** Un chapoteo: golpe de agua que se apaga, seguido de burbujas. */
function chapoteo(destino, t, fuerza) {
  const fuente = ctx.createBufferSource();
  fuente.buffer = bufferDeRuidoLargo();
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.Q.value = 0.9;
  filtro.frequency.setValueAtTime(2800, t);
  filtro.frequency.exponentialRampToValueAtTime(520, t + 0.42);
  const g = ctx.createGain();
  envolvente(g, t, 0.012, fuerza * 0.55, 0.5);
  fuente.connect(filtro).connect(g).connect(destino);
  fuente.start(t, Math.random());
  fuente.stop(t + 0.55);

  const burbujas = 3 + Math.round(fuerza * 4);
  for (let i = 0; i < burbujas; i++) {
    burbuja(destino, t + 0.05 + Math.random() * 0.38, 320 + Math.random() * 620, fuerza * (0.1 + Math.random() * 0.14));
  }
}

/** El canto de un pájaro: varias notas cortas que caen de tono. */
function pajaro(destino, t, base, notas, volumen) {
  for (let i = 0; i < notas; i++) {
    const tn = t + i * (0.1 + Math.random() * 0.04);
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base * (1.22 + Math.random() * 0.1), tn);
    osc.frequency.exponentialRampToValueAtTime(base * 0.84, tn + 0.075);
    const g = ctx.createGain();
    envolvente(g, tn, 0.01, volumen, 0.095);
    osc.connect(g).connect(destino);
    osc.start(tn);
    osc.stop(tn + 0.11);
  }
}

/** Un trino largo y tembloroso, como el de un ave entre las palmas. */
function trino(destino, t, frecuencia, duracion, volumen) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(frecuencia, t);
  osc.frequency.linearRampToValueAtTime(frecuencia * 1.12, t + duracion);
  const temblor = ctx.createOscillator();
  temblor.frequency.value = 27;
  const hondo = ctx.createGain();
  hondo.gain.value = frecuencia * 0.07;
  temblor.connect(hondo).connect(osc.frequency);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volumen, t + 0.05);
  g.gain.setValueAtTime(volumen, t + duracion - 0.12);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  osc.connect(g).connect(destino);
  osc.start(t);
  temblor.start(t);
  osc.stop(t + duracion + 0.02);
  temblor.stop(t + duracion + 0.02);
}

/** El croar de una rana: un tren de pulsos graves filtrado. */
function rana(destino, t, frecuencia, volumen) {
  const osc = ctx.createOscillator();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(46, t);
  osc.frequency.linearRampToValueAtTime(64, t + 0.17);
  const filtro = ctx.createBiquadFilter();
  filtro.type = 'bandpass';
  filtro.frequency.value = frecuencia;
  filtro.Q.value = 5;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(volumen, t + 0.02);
  g.gain.setValueAtTime(volumen * 0.8, t + 0.13);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.21);
  osc.connect(filtro).connect(g).connect(destino);
  osc.start(t);
  osc.stop(t + 0.23);
}

/** Grillos: un tono muy agudo que palpita. */
function grillos(destino, t, duracion, frecuencia, ritmo, volumen) {
  const osc = ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.value = frecuencia;
  const pulso = ctx.createOscillator();
  pulso.type = 'square';
  pulso.frequency.value = ritmo;
  const hondo = ctx.createGain();
  hondo.gain.value = volumen;
  const palpito = ctx.createGain();
  palpito.gain.value = volumen;
  pulso.connect(hondo).connect(palpito.gain);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(1, t + 0.6);
  g.gain.setValueAtTime(1, t + duracion - 0.8);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  osc.connect(palpito).connect(g).connect(destino);
  osc.start(t);
  pulso.start(t);
  osc.stop(t + duracion + 0.05);
  pulso.stop(t + duracion + 0.05);
}

/** El río de fondo: ruido grave que va y viene como el oleaje en la orilla. */
function rio(destino, t, duracion) {
  const capas = [
    { tipo: 'lowpass', frecuencia: 650, q: 0.4, volumen: 0.15, oleaje: 0.42, hondo: 0.08 },
    { tipo: 'bandpass', frecuencia: 2300, q: 0.7, volumen: 0.035, oleaje: 0.9, hondo: 0.022 },
  ];
  for (const capa of capas) {
    const fuente = ctx.createBufferSource();
    fuente.buffer = bufferDeRuidoLargo();
    fuente.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = capa.tipo;
    filtro.frequency.value = capa.frecuencia;
    filtro.Q.value = capa.q;
    const g = ctx.createGain();
    g.gain.value = capa.volumen;
    const ola = ctx.createOscillator();
    ola.frequency.value = capa.oleaje;
    const hondo = ctx.createGain();
    hondo.gain.value = capa.hondo;
    ola.connect(hondo).connect(g.gain);
    fuente.connect(filtro).connect(g).connect(destino);
    fuente.start(t, Math.random());
    ola.start(t);
    fuente.stop(t + duracion + 0.1);
    ola.stop(t + duracion + 0.1);
  }
}

/**
 * Saludo al entrar: unos segundos de selva y río. Agua que chapotea en la
 * orilla, pájaros, ranas y grillos. Empieza con un chapoteo para que el toque
 * en "Entrar al museo" se oiga de inmediato, y se desvanece solo.
 */
export function sonarSelvaYRio({ duracion = 8 } = {}) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.03;

  const mezcla = ctx.createGain();
  mezcla.gain.setValueAtTime(1, t);
  mezcla.gain.setValueAtTime(1, t + duracion - 2.4);
  mezcla.gain.exponentialRampToValueAtTime(0.0001, t + duracion);
  mezcla.connect(salida);

  rio(mezcla, t, duracion);

  // Chapoteos: el primero, fuerte, responde al toque.
  [[0, 0.95], [0.42, 0.5], [1.5, 0.6], [2.9, 0.45], [4.3, 0.55], [5.5, 0.38]].forEach(([cuando, fuerza]) => {
    chapoteo(mezcla, t + cuando, fuerza);
  });
  // Gotas sueltas entre chapoteo y chapoteo.
  for (let i = 0; i < 14; i++) {
    burbuja(mezcla, t + 0.3 + Math.random() * (duracion - 2.5), 380 + Math.random() * 700, 0.04 + Math.random() * 0.07);
  }

  // Los animales.
  pajaro(mezcla, t + 0.7, 3200, 4, 0.085);
  rana(mezcla, t + 1.15, 520, 0.17);
  rana(mezcla, t + 1.42, 520, 0.15);
  pajaro(mezcla, t + 2.0, 2600, 3, 0.075);
  rana(mezcla, t + 2.55, 660, 0.14);
  rana(mezcla, t + 2.8, 660, 0.13);
  rana(mezcla, t + 3.05, 640, 0.11);
  trino(mezcla, t + 3.4, 3700, 0.55, 0.06);
  rana(mezcla, t + 4.05, 480, 0.15);
  rana(mezcla, t + 4.33, 480, 0.13);
  pajaro(mezcla, t + 4.8, 4100, 5, 0.07);
  trino(mezcla, t + 5.7, 3100, 0.45, 0.05);
  pajaro(mezcla, t + 6.2, 2900, 3, 0.06);

  grillos(mezcla, t + 0.2, duracion - 0.3, 4700, 17, 0.011);
  grillos(mezcla, t + 1.4, duracion - 1.6, 5400, 23, 0.008);
}
