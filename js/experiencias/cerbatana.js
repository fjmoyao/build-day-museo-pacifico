// Experiencia de la cerbatana: soplar hacia el celular lanza un dardo a una
// diana de werregue. Entre más largo el soplo, más fuerza y más alto llega el
// dardo, que sale al dejar de soplar. La cerbatana se mece de lado a lado: el
// momento en que se suelta decide el lado.

import { audio, iniciarAudio, modoMicrofono, modoParlante, rafagaDeRuido, tocarMadera } from '../audio.js';
import { SOPLO, calcularUmbral, crearDetectorDeSoplo } from '../logica/soplo.js';
import { DIANA, vaiven, resultadoDelTiro } from '../logica/diana.js';

const SVG = 'http://www.w3.org/2000/svg';

// Medidas del dibujo, en unidades del viewBox.
const V = { ancho: 360, alto: 520, cx: 180, cy: 190, radio: 100, bocaY: 398, suelo: 372 };
const MEDIDOR = { x: 328, y: 96, ancho: 14, alto: 200 };
// Barra pequeña que muestra lo que oye el micrófono. La raya marca el umbral.
const OIDO = { x: 268, y: 336, ancho: 76, alto: 10, raya: 0.4 };

const MS_CALIBRACION = 900;
const MS_VUELO = 430;
// Después de lanzar no se escucha el micrófono un rato: así los sonidos del
// propio juego, que salen por el parlante, no lanzan otro dardo.
const MS_SORDERA = 1250;
// El botón carga la fuerza al mismo ritmo que un soplo.
const MS_CARGA_BOTON = SOPLO.duracionCompleta;
const DARDOS_CLAVADOS = 8;

function pedirMicrofono() {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.resolve(null);
  modoMicrofono();
  return navigator.mediaDevices
    .getUserMedia({
      // El soplo tiene que llegar crudo: sin filtros de llamada.
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
      video: false,
    })
    .catch(() => null);
}

function dibujo() {
  const anillos = [
    [1.0, '#fbf1dc'],
    [0.8, '#c4512d'],
    [0.6, '#f2b01e'],
    [0.4, '#1fa6a0'],
    [0.2, '#2a1a12'],
  ]
    .map(([f, color]) => `<circle r="${V.radio * f}" fill="${color}" stroke="#2a1a12" stroke-width="3"/>`)
    .join('');
  // Puntadas del tejido entre anillo y anillo.
  const puntadas = [0.9, 0.7, 0.5, 0.3]
    .map((f) => `<circle r="${V.radio * f}" fill="none" stroke="#2a1a12" stroke-opacity="0.45" stroke-width="5" stroke-dasharray="5 7"/>`)
    .join('');
  const radios = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    return `<line x1="${Math.cos(a) * 20}" y1="${Math.sin(a) * 20}" x2="${Math.cos(a) * V.radio}" y2="${Math.sin(a) * V.radio}" stroke="#2a1a12" stroke-opacity="0.16" stroke-width="1.5"/>`;
  }).join('');

  const yIdeal = MEDIDOR.y + MEDIDOR.alto * (1 - DIANA.fuerzaIdeal);
  const yMinima = MEDIDOR.y + MEDIDOR.alto * (1 - DIANA.fuerzaMinima);

  return `
  <svg class="cerb-escena" viewBox="0 0 ${V.ancho} ${V.alto}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <!-- Rama de la que cuelga la diana -->
    <path d="M18 50 Q120 30 190 44 T346 38" fill="none" stroke="#4b2f1d" stroke-width="13" stroke-linecap="round"/>
    <g fill="#2f7d4f">
      <ellipse cx="46" cy="34" rx="30" ry="11" transform="rotate(-18 46 34)"/>
      <ellipse cx="92" cy="60" rx="26" ry="9" transform="rotate(24 92 60)"/>
      <ellipse cx="300" cy="24" rx="32" ry="11" transform="rotate(14 300 24)"/>
      <ellipse cx="262" cy="58" rx="24" ry="9" transform="rotate(-22 262 58)"/>
    </g>
    <line x1="148" y1="42" x2="${V.cx - 34}" y2="${V.cy - V.radio + 6}" stroke="#d99a2b" stroke-width="3"/>
    <line x1="214" y1="44" x2="${V.cx + 34}" y2="${V.cy - V.radio + 6}" stroke="#d99a2b" stroke-width="3"/>

    <!-- Suelo -->
    <ellipse cx="${V.cx}" cy="${V.suelo + 8}" rx="150" ry="16" fill="#082a1f" opacity="0.7"/>

    <!-- Diana de werregue -->
    <g transform="translate(${V.cx} ${V.cy})">
      ${anillos}${puntadas}${radios}
      <circle r="6" fill="#f2b01e"/>
    </g>

    <g class="cerb-clavados"></g>

    <!-- Mira: por dónde va a pasar el dardo -->
    <g class="cerb-mira" opacity="0.9">
      <line x1="0" y1="${-V.radio - 14}" x2="0" y2="${V.radio + 14}" stroke="#fbf1dc" stroke-width="1.5" stroke-dasharray="4 6" opacity="0.55"/>
      <circle r="11" fill="none" stroke="#fbf1dc" stroke-width="2.5"/>
      <circle r="2.5" fill="#fbf1dc"/>
    </g>

    <!-- Medidor de fuerza -->
    <g font-family="Avenir Next Condensed, Futura, sans-serif" font-weight="700" font-size="11" fill="#fbf1dc" letter-spacing="1">
      <text x="${MEDIDOR.x + MEDIDOR.ancho / 2}" y="${MEDIDOR.y - 10}" text-anchor="middle">FUERZA</text>
      <rect x="${MEDIDOR.x}" y="${MEDIDOR.y}" width="${MEDIDOR.ancho}" height="${MEDIDOR.alto}" rx="7" fill="#082a1f" stroke="#fbf1dc" stroke-width="2"/>
      <rect class="cerb-nivel" x="${MEDIDOR.x + 2}" y="${MEDIDOR.y + MEDIDOR.alto - 2}" width="${MEDIDOR.ancho - 4}" height="0" rx="5" fill="#f2b01e"/>
      <line x1="${MEDIDOR.x - 5}" y1="${yIdeal}" x2="${MEDIDOR.x + MEDIDOR.ancho + 5}" y2="${yIdeal}" stroke="#fbf1dc" stroke-width="2.5"/>
      <text x="${MEDIDOR.x - 9}" y="${yIdeal + 4}" text-anchor="end">CENTRO</text>
      <line x1="${MEDIDOR.x - 3}" y1="${yMinima}" x2="${MEDIDOR.x + MEDIDOR.ancho + 3}" y2="${yMinima}" stroke="#c4512d" stroke-width="2"/>

      <!-- Oído del micrófono: muestra lo que escucha. Pasada la raya, cuenta como soplo. -->
      <g class="cerb-oido" opacity="0">
        <text x="${OIDO.x + OIDO.ancho / 2}" y="${OIDO.y - 7}" text-anchor="middle" font-size="10">MICRÓFONO</text>
        <rect x="${OIDO.x}" y="${OIDO.y}" width="${OIDO.ancho}" height="${OIDO.alto}" rx="5" fill="#082a1f" stroke="#fbf1dc" stroke-width="1.5"/>
        <rect class="cerb-oido-nivel" x="${OIDO.x + 1.5}" y="${OIDO.y + 1.5}" width="0" height="${OIDO.alto - 3}" rx="3.5" fill="#1fa6a0"/>
        <line x1="${OIDO.x + OIDO.ancho * OIDO.raya}" y1="${OIDO.y - 3}" x2="${OIDO.x + OIDO.ancho * OIDO.raya}" y2="${OIDO.y + OIDO.alto + 3}" stroke="#fbf1dc" stroke-width="2"/>
      </g>
    </g>

    <g class="cerb-vuelos"></g>

    <!-- La cerbatana, vista desde quien sopla -->
    <g class="cerb-tubo">
      <polygon class="cerb-tubo-cuerpo" fill="#3a2416" stroke="#1c110a" stroke-width="2"/>
      <line class="cerb-amarre" stroke="#d99a2b" stroke-width="7"/>
      <line class="cerb-amarre" stroke="#d99a2b" stroke-width="5"/>
      <line class="cerb-amarre" stroke="#d99a2b" stroke-width="4"/>
      <ellipse class="cerb-boca" rx="9" ry="4" fill="#0d0704" stroke="#6b4226" stroke-width="2"/>
    </g>
  </svg>`;
}

function crearDardo(capa) {
  const g = document.createElementNS(SVG, 'g');
  g.innerHTML =
    // La punta del dardo está en el origen: así queda clavada justo en el punto
    // de impacto, con la mota de algodón hacia quien sopla.
    '<line x1="0" y1="0" x2="0" y2="24" stroke="#e2cc98" stroke-width="2.6" stroke-linecap="round"/>' +
    '<circle cx="0" cy="26" r="5.5" fill="#faf6ea" stroke="#2a1a12" stroke-width="1.2"/>';
  capa.append(g);
  return g;
}

export const cerbatana = {
  pedirPermiso: pedirMicrofono,

  montar(cuerpo, { permiso }) {
    // Dentro del toque que abrió la experiencia: si el audio quedó suspendido,
    // se reanuda aquí. Sin esto, el modo botón podría quedar mudo.
    iniciarAudio();

    const raiz = document.createElement('div');
    raiz.className = 'cerb';
    raiz.innerHTML = `
      <div class="cerb-marcador">
        <span><b class="cerb-puntos">0</b>puntos</span>
        <span><b class="cerb-tiros">0</b>dardos</span>
      </div>
      ${dibujo()}
      <p class="cerb-mensaje" aria-live="polite"></p>
      <div class="cerb-controles">
        <button class="boton cerb-soplar" type="button">Mantén para soplar</button>
        <div class="cerb-fila">
          <p class="cerb-estado"></p>
          <button class="cerb-activar" type="button" hidden>Activar</button>
        </div>
      </div>`;
    cuerpo.append(raiz);

    const $ = (selector) => raiz.querySelector(selector);
    const mensaje = $('.cerb-mensaje');
    const estado = $('.cerb-estado');
    const botonSoplar = $('.cerb-soplar');
    const botonActivar = $('.cerb-activar');
    const mira = $('.cerb-mira');
    const nivel = $('.cerb-nivel');
    const oido = $('.cerb-oido');
    const oidoNivel = $('.cerb-oido-nivel');
    const tuboCuerpo = $('.cerb-tubo-cuerpo');
    const amarres = [...raiz.querySelectorAll('.cerb-amarre')];
    const boca = $('.cerb-boca');
    const capaVuelos = $('.cerb-vuelos');
    const capaClavados = $('.cerb-clavados');

    let vivo = true;
    let puntos = 0;
    let tiros = 0;
    let desvio = 0;
    let nivelMostrado = 0;
    let sordoHasta = 0;
    // Tras lanzar hay que oír silencio antes de aceptar otro soplo: si no, quien
    // sigue soplando de largo lanzaría un segundo dardo con el mismo aire.
    let esperandoSilencio = false;
    let silencioDesde = null;
    let desvioConAire = 0;
    let cargaBoton = null;
    let soplandoAhora = false;
    const vuelos = [];
    const clavados = [];

    // ----- Micrófono -----
    let flujo = null;
    let fuente = null;
    let analizador = null;
    let muestras = null;
    let detector = null;
    let calibracion = null;

    function decir(texto, acierto = false) {
      mensaje.textContent = texto;
      mensaje.classList.toggle('acierto', acierto);
    }

    function conectarMicrofono(nuevoFlujo) {
      if (!vivo) {
        if (nuevoFlujo) nuevoFlujo.getTracks().forEach((pista) => pista.stop());
        return;
      }
      if (!nuevoFlujo) {
        modoParlante();
        estado.textContent = 'Sin micrófono: juega con el botón.';
        botonActivar.hidden = false;
        decir('Mantén presionado el botón y suelta para lanzar.');
        return;
      }

      const ctx = iniciarAudio();
      if (!ctx) {
        nuevoFlujo.getTracks().forEach((pista) => pista.stop());
        estado.textContent = 'Sin micrófono: juega con el botón.';
        return;
      }
      flujo = nuevoFlujo;
      // Si iOS corta la captura (una llamada, otra app), se avisa en vez de
      // seguir diciendo que el micrófono está listo.
      for (const pista of flujo.getAudioTracks()) pista.addEventListener('ended', alCortarseElMicrofono);
      fuente = ctx.createMediaStreamSource(flujo);
      analizador = ctx.createAnalyser();
      analizador.fftSize = 1024;
      analizador.smoothingTimeConstant = 0;
      // El micrófono solo se analiza; no se conecta a la salida para no acoplar.
      fuente.connect(analizador);
      muestras = new Float32Array(analizador.fftSize);

      botonActivar.hidden = true;
      estado.textContent = 'Escuchando la sala…';
      decir('Un momento de silencio…');
      calibracion = { hasta: performance.now() + MS_CALIBRACION, lecturas: [] };
    }

    function alCortarseElMicrofono() {
      if (!vivo) return;
      if (fuente) fuente.disconnect();
      fuente = null;
      analizador = null;
      detector = null;
      calibracion = null;
      flujo = null;
      soplandoAhora = false;
      oido.setAttribute('opacity', '0');
      modoParlante();
      estado.textContent = 'El micrófono se cortó: usa el botón.';
      botonActivar.hidden = false;
    }

    function volumen() {
      if (analizador.getFloatTimeDomainData) {
        analizador.getFloatTimeDomainData(muestras);
      } else {
        const bytes = new Uint8Array(analizador.fftSize);
        analizador.getByteTimeDomainData(bytes);
        for (let i = 0; i < bytes.length; i++) muestras[i] = (bytes[i] - 128) / 128;
      }
      let suma = 0;
      for (let i = 0; i < muestras.length; i++) suma += muestras[i] * muestras[i];
      return Math.sqrt(suma / muestras.length);
    }

    function escuchar(ahora) {
      if (!analizador) return;
      const v = volumen();

      if (calibracion) {
        calibracion.lecturas.push(v);
        if (ahora >= calibracion.hasta) {
          detector = crearDetectorDeSoplo({ umbral: calcularUmbral(calibracion.lecturas) });
          calibracion = null;
          estado.textContent = 'Micrófono listo. También puedes usar el botón.';
          oido.setAttribute('opacity', '1');
          decir('Sopla largo hacia la parte de abajo de tu celular y suelta.');
        }
        return;
      }
      if (!detector) return;

      // El oído se llena hasta la raya justo cuando el volumen llega al umbral.
      const lleno = Math.min((v / detector.umbral) * OIDO.raya, 1);
      oidoNivel.setAttribute('width', Math.max(0, lleno * (OIDO.ancho - 3)));
      oidoNivel.setAttribute('fill', v >= detector.umbral ? '#f2b01e' : '#1fa6a0');

      const hayAire = v >= detector.umbral * SOPLO.fraccionDeSuelta;

      // Durante la sordera, o mientras se carga un tiro con el botón, el
      // micrófono no cuenta: un ruido no debe lanzar un dardo por su cuenta.
      if (ahora < sordoHasta || cargaBoton) {
        detector.reiniciar();
        soplandoAhora = false;
        silencioDesde = null;
        return;
      }
      if (esperandoSilencio) {
        // No basta una lectura baja: un soplo real tiembla. Tiene que haber
        // silencio sostenido para dar por terminado el soplo anterior.
        if (hayAire) {
          silencioDesde = null;
          detector.reiniciar();
          return;
        }
        if (silencioDesde === null) silencioDesde = ahora;
        if (ahora - silencioDesde < SOPLO.toleranciaDeCorte) return;
        esperandoSilencio = false;
        silencioDesde = null;
      }

      const tiro = detector.procesar(v, ahora);
      if (detector.soplando) {
        // Mientras se sopla, el medidor sube con la duración del soplo.
        nivelMostrado = detector.carga;
        soplandoAhora = true;
        // El dardo sale un instante después de que el aire para. Se recuerda a
        // dónde apuntaba la cerbatana mientras todavía había aire, para que
        // dejar de soplar con la mira en el centro dé en el centro.
        if (hayAire) desvioConAire = desvio;
      } else {
        soplandoAhora = false;
      }
      if (tiro) lanzar(tiro.fuerza, { desvioDelTiro: desvioConAire });
    }

    // ----- Sonidos -----
    function sonarSoplido(fuerza) {
      rafagaDeRuido({ duracion: 0.2, frecuencia: 900 + fuerza * 900, q: 0.7, volumen: 0.25 + fuerza * 0.25 });
    }

    function sonarResultado(tiro) {
      if (tiro.zona === 'corto') {
        rafagaDeRuido({ duracion: 0.09, frecuencia: 300, q: 1.2, volumen: 0.35 });
      } else if (tiro.zona === 'fuera') {
        rafagaDeRuido({ duracion: 0.16, frecuencia: 2600, q: 2, volumen: 0.12 });
      } else {
        // El golpe seco del dardo en la fibra.
        tocarMadera(170, { volumen: 0.6 });
        if (tiro.zona === 'centro') {
          [523.25, 659.25, 783.99].forEach((nota, i) => tocarMadera(nota, { retraso: 0.08 + i * 0.09, volumen: 0.45 }));
        }
      }
    }

    // ----- Lanzar -----
    function lanzar(fuerza, { desvioDelTiro = desvio, delBoton = false } = {}) {
      const ahora = performance.now();
      // La sordera protege al micrófono de los sonidos del juego. El botón no
      // la necesita: cada vez que se suelta, sale un dardo.
      if (!delBoton && ahora < sordoHasta) return;
      sordoHasta = ahora + MS_SORDERA;
      esperandoSilencio = true;
      silencioDesde = null;

      const tiro = resultadoDelTiro({ fuerza, desvio: desvioDelTiro });
      tiros += 1;
      $('.cerb-tiros').textContent = tiros;
      nivelMostrado = fuerza;
      sonarSoplido(fuerza);

      const origen = { x: xDeLaBoca(desvioDelTiro), y: V.bocaY };
      const destino = tiro.llega
        ? { x: V.cx + tiro.x * V.radio, y: V.cy - tiro.y * V.radio }
        : { x: V.cx + tiro.x * V.radio * 0.7, y: V.suelo };
      vuelos.push({ tiro, origen, destino, inicio: ahora, dardo: crearDardo(capaVuelos) });
    }

    function aterrizar(vuelo) {
      const { tiro, destino, dardo } = vuelo;
      sonarResultado(tiro);

      if (tiro.zona === 'centro' || tiro.zona === 'diana') {
        puntos += tiro.puntos;
        $('.cerb-puntos').textContent = puntos;
        capaClavados.append(dardo);
        dardo.setAttribute('transform', `translate(${destino.x} ${destino.y}) scale(0.62)`);
        clavados.push(dardo);
        if (clavados.length > DARDOS_CLAVADOS) clavados.shift().remove();
        decir(tiro.zona === 'centro' ? `¡Al centro! +${tiro.puntos}` : `¡En la diana! +${tiro.puntos}`, true);
        return;
      }

      // Los que no dan en la diana se desvanecen.
      dardo.style.transition = 'opacity 0.9s ease 0.5s';
      dardo.style.opacity = '0';
      setTimeout(() => dardo.remove(), 1500);
      if (tiro.zona === 'corto') {
        dardo.setAttribute('transform', `translate(${destino.x} ${destino.y}) rotate(78) scale(0.8)`);
        decir('Se quedó corto. Sopla por más tiempo.');
      } else {
        decir('Pasó por un lado. Deja de soplar cuando la mira cruce el centro.');
      }
    }

    function moverVuelos(ahora) {
      for (let i = vuelos.length - 1; i >= 0; i--) {
        const vuelo = vuelos[i];
        const t = Math.min((ahora - vuelo.inicio) / MS_VUELO, 1);
        const { origen, destino, tiro } = vuelo;
        const x = origen.x + (destino.x - origen.x) * t;
        // El dardo sube un poco y cae: más arco cuando el soplo fue corto.
        const arco = Math.sin(t * Math.PI) * (tiro.llega ? 26 : 70);
        const y = origen.y + (destino.y - origen.y) * t - arco;
        const escala = 1.7 - t * (tiro.zona === 'fuera' ? 1.3 : 1.08);
        vuelo.dardo.setAttribute('transform', `translate(${x} ${y}) scale(${escala})`);
        if (t >= 1) {
          vuelos.splice(i, 1);
          aterrizar(vuelo);
        }
      }
    }

    // ----- Dibujo en cada cuadro -----
    function xDeLaBoca(d) {
      return V.cx + d * DIANA.alcanceLateral * V.radio * 0.5;
    }

    function moverCerbatana(d) {
      const xMira = V.cx + d * DIANA.alcanceLateral * V.radio;
      mira.setAttribute('transform', `translate(${xMira} ${V.cy})`);

      const xBoca = xDeLaBoca(d);
      const xBase = V.cx + d * 24;
      const yBase = V.alto + 24;
      tuboCuerpo.setAttribute(
        'points',
        `${xBase - 34},${yBase} ${xBase + 34},${yBase} ${xBoca + 9},${V.bocaY} ${xBoca - 9},${V.bocaY}`
      );
      boca.setAttribute('cx', xBoca);
      boca.setAttribute('cy', V.bocaY);
      // Amarres de fibra a lo largo del tubo, más angostos hacia la punta.
      [0.3, 0.58, 0.82].forEach((f, i) => {
        const x = xBase + (xBoca - xBase) * f;
        const y = yBase + (V.bocaY - yBase) * f;
        const medio = 34 - (34 - 9) * f;
        amarres[i].setAttribute('x1', x - medio);
        amarres[i].setAttribute('x2', x + medio);
        amarres[i].setAttribute('y1', y);
        amarres[i].setAttribute('y2', y);
      });
    }

    let cuadro = 0;
    let anterior = performance.now();
    const arranque = anterior;

    function ciclo(ahora) {
      if (!vivo) return;
      const dt = Math.min((ahora - anterior) / 1000, 0.1);
      anterior = ahora;

      desvio = vaiven((ahora - arranque) / 1000);
      moverCerbatana(desvio);

      escuchar(ahora);

      if (cargaBoton) {
        nivelMostrado = Math.min((ahora - cargaBoton.inicio) / MS_CARGA_BOTON, 1);
      } else if (!soplandoAhora) {
        nivelMostrado = Math.max(0, nivelMostrado - dt * 1.6);
      }
      const altoNivel = Math.max(0, nivelMostrado * (MEDIDOR.alto - 4));
      nivel.setAttribute('height', altoNivel);
      nivel.setAttribute('y', MEDIDOR.y + MEDIDOR.alto - 2 - altoNivel);

      moverVuelos(ahora);
      cuadro = requestAnimationFrame(ciclo);
    }

    // ----- Plan B: el botón -----
    function empezarCarga(e) {
      e.preventDefault();
      if (cargaBoton) return;
      cargaBoton = { inicio: performance.now() };
      botonSoplar.classList.add('cargando');
      try {
        botonSoplar.setPointerCapture(e.pointerId);
      } catch {
        // Sin captura de puntero el botón funciona igual.
      }
    }

    function soltarCarga() {
      if (!cargaBoton) return;
      const fuerza = Math.min((performance.now() - cargaBoton.inicio) / MS_CARGA_BOTON, 1);
      cargaBoton = null;
      botonSoplar.classList.remove('cargando');
      lanzar(fuerza, { delBoton: true });
    }

    function cancelarCarga() {
      cargaBoton = null;
      botonSoplar.classList.remove('cargando');
    }

    botonSoplar.addEventListener('pointerdown', empezarCarga);
    botonSoplar.addEventListener('pointerup', soltarCarga);
    botonSoplar.addEventListener('pointercancel', cancelarCarga);
    botonSoplar.addEventListener('contextmenu', (e) => e.preventDefault());

    // Reintento del permiso: tiene que pedirse dentro de este toque.
    botonActivar.addEventListener('click', () => {
      botonActivar.hidden = true;
      estado.textContent = 'Pidiendo el micrófono…';
      pedirMicrofono().then(conectarMicrofono);
    });

    // ----- Arranque -----
    decir('Preparando el micrófono…');
    moverCerbatana(0);
    cuadro = requestAnimationFrame(ciclo);
    Promise.resolve(permiso).then(conectarMicrofono);

    // ----- Salida: apagar todo -----
    return function desmontar() {
      vivo = false;
      cancelAnimationFrame(cuadro);
      if (fuente) fuente.disconnect();
      if (flujo) flujo.getTracks().forEach((pista) => pista.stop());
      fuente = null;
      analizador = null;
      flujo = null;
      // Sin micrófono, iOS vuelve a sonar con todo el volumen.
      modoParlante();
      const a = audio();
      if (a && a.ctx.state !== 'running') a.ctx.resume().catch(() => {});
    };
  },
};
