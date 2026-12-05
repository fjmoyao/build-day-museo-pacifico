// Sonido de ambiente de la sala: el río pasando bajo la casa. Se sintetiza con
// Web Audio, como todo lo demás, y suena bajito para no tapar las obras.

import { audio } from '../audio.js';
import { siguienteGota } from '../logica/rio.js';

const VOLUMEN = 0.6;

let rumor = null;
let retiro = 0;

/** Enciende el río de fondo. No hace nada si el audio todavía no ha iniciado. */
export function encenderRio() {
  const a = audio();
  if (!a) return;
  clearTimeout(retiro);
  if (!rumor) rumor = crearRumor(a.ctx, a.salida);
  // Entra despacio, para dejarle el primer plano al saludo de selva y río.
  rumor.volumen.setTargetAtTime(VOLUMEN, a.ctx.currentTime, 1.2);
}

/**
 * Apaga el río. Se usa al salir de la sala: las experiencias necesitan
 * silencio (la cerbatana escucha el micrófono).
 */
export function apagarRio() {
  const a = audio();
  if (!a || !rumor) return;
  rumor.volumen.setTargetAtTime(0, a.ctx.currentTime, 0.12);
  clearTimeout(retiro);
  // Ya en silencio se desmonta, para no gastar batería.
  retiro = setTimeout(() => {
    rumor.cerrar();
    rumor = null;
  }, 1200);
}

/**
 * Arma el rumor del río y lo conecta a `destino`. Empieza en silencio:
 * `volumen` es el parámetro que lo sube y lo baja.
 */
export function crearRumor(ctx, destino) {
  const salida = ctx.createGain();
  salida.gain.value = 0;
  salida.connect(destino);

  const ruido = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 4), ctx.sampleRate);
  const datos = ruido.getChannelData(0);
  for (let i = 0; i < datos.length; i++) datos[i] = Math.random() * 2 - 1;

  const fuentes = [];

  function haciaUnLado(nodo, lado) {
    if (!ctx.createStereoPanner) return nodo.connect(salida);
    const paneo = ctx.createStereoPanner();
    paneo.pan.value = lado;
    return nodo.connect(paneo).connect(salida);
  }

  // Una capa de agua: ruido filtrado cuyo volumen sube y baja muy despacio.
  function capa({ filtros, nivel, lado, vaivenes }) {
    const fuente = ctx.createBufferSource();
    fuente.buffer = ruido;
    fuente.loop = true;

    let nodo = fuente;
    for (const [tipo, frecuencia, q] of filtros) {
      const filtro = ctx.createBiquadFilter();
      filtro.type = tipo;
      filtro.frequency.value = frecuencia;
      filtro.Q.value = q;
      nodo = nodo.connect(filtro);
    }

    const ganancia = ctx.createGain();
    ganancia.gain.value = nivel;
    haciaUnLado(nodo.connect(ganancia), lado);

    for (const [segundos, hondura] of vaivenes) {
      const vaiven = ctx.createOscillator();
      vaiven.frequency.value = 1 / segundos;
      const cuanto = ctx.createGain();
      cuanto.gain.value = nivel * hondura;
      vaiven.connect(cuanto).connect(ganancia.gain);
      vaiven.start();
      fuentes.push(vaiven);
    }

    // Cada capa arranca en un punto distinto del ruido, para que no suenen igual.
    fuente.start(0, Math.random() * ruido.duration);
    fuentes.push(fuente);
  }

  // La corriente: un rumor grave y parejo.
  capa({
    filtros: [['bandpass', 430, 0.45], ['lowpass', 1100, 0.5]],
    nivel: 0.5,
    lado: 0,
    vaivenes: [[11, 0.18], [6.3, 0.1]],
  });
  // El agua contra los pilotes: va y viene.
  capa({
    filtros: [['bandpass', 1050, 0.8]],
    nivel: 0.15,
    lado: -0.35,
    vaivenes: [[4.7, 0.45], [7.9, 0.3]],
  });
  // El chispeo fino de la superficie.
  capa({
    filtros: [['bandpass', 2700, 1.1]],
    nivel: 0.045,
    lado: 0.4,
    vaivenes: [[3.1, 0.5], [5.3, 0.3]],
  });

  // ----- Gotas sueltas: un tono corto que sube, como una burbuja -----
  function gota(g, cuando) {
    const tono = ctx.createOscillator();
    tono.frequency.setValueAtTime(g.frecuencia, cuando);
    tono.frequency.exponentialRampToValueAtTime(g.frecuencia * g.subida, cuando + g.duracion);

    const ganancia = ctx.createGain();
    ganancia.gain.setValueAtTime(0.0001, cuando);
    ganancia.gain.exponentialRampToValueAtTime(g.volumen * 0.07, cuando + 0.008);
    ganancia.gain.exponentialRampToValueAtTime(0.0001, cuando + g.duracion);

    haciaUnLado(tono.connect(ganancia), g.lado);
    tono.start(cuando);
    tono.stop(cuando + g.duracion + 0.02);
  }

  // Las gotas se programan con unos segundos de adelanto.
  let proxima = ctx.currentTime + 1.5;
  function programarGotas() {
    const ahora = ctx.currentTime;
    if (proxima < ahora) proxima = ahora + 0.2;
    while (proxima < ahora + 3) {
      const g = siguienteGota();
      gota(g, proxima);
      proxima += g.espera;
    }
  }
  programarGotas();
  const reloj = setInterval(programarGotas, 1500);

  return {
    volumen: salida.gain,
    cerrar() {
      clearInterval(reloj);
      for (const fuente of fuentes) fuente.stop();
      salida.disconnect();
    },
  };
}
