// Experiencia del guasá: agitar el celular hace sonar las semillas. Si el
// sensor de movimiento no está disponible, tocar el guasá en pantalla suena igual.

import { iniciarAudio, rafagaDeRuido } from '../audio.js';
import { crearDetectorDeAgitacion } from '../logica/agitacion.js';

/**
 * Pide el sensor de movimiento. En iOS hay que pedirlo dentro de un toque; en
 * otros navegadores no hace falta permiso.
 */
function pedirMovimiento() {
  if (typeof DeviceMotionEvent === 'undefined') return Promise.resolve(false);
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    return DeviceMotionEvent.requestPermission()
      .then((respuesta) => respuesta === 'granted')
      .catch(() => false);
  }
  return Promise.resolve(true);
}

/** Las semillas cayendo dentro de la guadua: varios granos de ruido agudo. */
function sonarSemillas(intensidad) {
  const granos = 2 + Math.round(intensidad * 3);
  for (let i = 0; i < granos; i++) {
    rafagaDeRuido({
      retraso: i * 0.016 + Math.random() * 0.012,
      duracion: 0.05 + intensidad * 0.07,
      frecuencia: 4200 + Math.random() * 2600,
      q: 0.8,
      volumen: (0.12 + intensidad * 0.42) * (i === 0 ? 1 : 0.6),
    });
  }
}

function dibujo() {
  const nudos = [70, 150, 230]
    .map((x) => `<rect x="${x}" y="-36" width="9" height="72" rx="4" fill="#8f7a3a"/>`)
    .join('');
  // Las cabezas de los clavos de chonta que atraviesan el tubo.
  const clavos = Array.from({ length: 22 }, (_, i) => {
    const x = 26 + i * 12.4;
    const y = Math.sin(i * 1.9) * 22;
    return `<circle cx="${x}" cy="${y}" r="3.2" fill="#3a2416"/>`;
  }).join('');

  return `
  <svg class="guasa-dibujo" viewBox="0 0 360 360" preserveAspectRatio="xMidYMid meet" role="button" aria-label="Guasá: tócalo para que suene">
    <!-- Rayas de movimiento: aparecen con cada sacudida -->
    <g class="guasa-rayas" fill="none" stroke="#f2b01e" stroke-width="6" stroke-linecap="round" opacity="0">
      <path d="M36 96 q-22 24 -8 52"/>
      <path d="M62 70 q-16 14 -14 34"/>
      <path d="M324 264 q22 -24 8 -52"/>
      <path d="M298 290 q16 -14 14 -34"/>
    </g>
    <g class="guasa-tubo" transform="translate(180 180) rotate(-24)">
      <g transform="translate(-150 0)">
        <rect x="0" y="-36" width="300" height="72" rx="14" fill="#cdb86c" stroke="#2a1a12" stroke-width="4"/>
        <rect x="6" y="-30" width="288" height="16" rx="8" fill="#e6d595" opacity="0.7"/>
        <rect x="6" y="14" width="288" height="16" rx="8" fill="#a8934d" opacity="0.55"/>
        ${nudos}${clavos}
        <rect x="-4" y="-39" width="18" height="78" rx="7" fill="#3a2416"/>
        <rect x="286" y="-39" width="18" height="78" rx="7" fill="#3a2416"/>
      </g>
    </g>
  </svg>`;
}

export const guasa = {
  pedirPermiso: pedirMovimiento,

  montar(cuerpo, { permiso }) {
    iniciarAudio();

    const raiz = document.createElement('div');
    raiz.className = 'guasa';
    raiz.innerHTML = `
      <div class="cerb-marcador guasa-marcador">
        <span><b class="guasa-cuenta">0</b>sacudidas</span>
      </div>
      ${dibujo()}
      <p class="guasa-texto">Agita tu celular como un guasá.<br>Suave suena a llovizna; fuerte, a aguacero.</p>
      <div class="cerb-fila">
        <p class="cerb-estado guasa-estado"></p>
        <button class="cerb-activar guasa-activar" type="button" hidden>Activar</button>
      </div>`;
    cuerpo.append(raiz);

    const $ = (selector) => raiz.querySelector(selector);
    const lienzo = $('.guasa-dibujo');
    const tubo = $('.guasa-tubo');
    const rayas = $('.guasa-rayas');
    const cuenta = $('.guasa-cuenta');
    const estado = $('.guasa-estado');
    const activar = $('.guasa-activar');

    let vivo = true;
    let sacudidas = 0;
    const detector = crearDetectorDeAgitacion();

    // ----- El dibujo se mece como un resorte -----
    const REPOSO = -24;
    let angulo = 0;
    let velocidad = 0;
    let lado = 1;
    let brillo = 0;

    function sonar(intensidad) {
      sonarSemillas(intensidad);
      sacudidas += 1;
      cuenta.textContent = sacudidas;
      // Cada sacudida empuja el tubo hacia el lado contrario a la anterior.
      velocidad += lado * (160 + intensidad * 520);
      lado = -lado;
      brillo = Math.max(brillo, 0.45 + intensidad * 0.55);
    }

    let cuadro = 0;
    let anterior = performance.now();
    function ciclo(ahora) {
      if (!vivo) return;
      const dt = Math.min((ahora - anterior) / 1000, 0.05);
      anterior = ahora;

      // Resorte amortiguado: vuelve al reposo temblando.
      velocidad += (-angulo * 190 - velocidad * 11) * dt;
      angulo += velocidad * dt;
      tubo.setAttribute('transform', `translate(180 180) rotate(${REPOSO + angulo})`);

      brillo = Math.max(0, brillo - dt * 2.4);
      rayas.setAttribute('opacity', brillo.toFixed(2));

      cuadro = requestAnimationFrame(ciclo);
    }
    cuadro = requestAnimationFrame(ciclo);

    // ----- Sensor de movimiento -----
    let escuchando = false;

    function alMoverse(e) {
      const a = e.accelerationIncludingGravity || e.acceleration;
      if (!a) return;
      const sacudida = detector.procesar(a, e.timeStamp || performance.now());
      if (sacudida) sonar(sacudida.intensidad);
    }

    function conectar(concedido) {
      if (!vivo) return;
      if (!concedido) {
        estado.textContent = 'Sin sensor de movimiento: toca el guasá.';
        activar.hidden = typeof DeviceMotionEvent === 'undefined';
        return;
      }
      if (!escuchando) {
        window.addEventListener('devicemotion', alMoverse);
        escuchando = true;
      }
      activar.hidden = true;
      estado.textContent = 'También puedes tocar el guasá con el dedo.';
    }

    // Reintento del permiso: tiene que pedirse dentro de este toque. Safari
    // recuerda la negativa y no vuelve a preguntar, así que tras un reintento
    // fallido se explica cómo salir de ahí en vez de ofrecer el botón sin fin.
    activar.addEventListener('click', () => {
      activar.hidden = true;
      estado.textContent = 'Pidiendo el sensor…';
      pedirMovimiento().then((concedido) => {
        conectar(concedido);
        if (!concedido && vivo) {
          activar.hidden = true;
          estado.textContent = 'Para agitar, cierra y vuelve a abrir Safari. Mientras, toca el guasá.';
        }
      });
    });

    // ----- Plan B: tocar el guasá -----
    function alTocar(e) {
      e.preventDefault();
      sonar(0.7);
    }
    lienzo.addEventListener('pointerdown', alTocar);

    Promise.resolve(permiso).then(conectar);

    return function desmontar() {
      vivo = false;
      cancelAnimationFrame(cuadro);
      if (escuchando) window.removeEventListener('devicemotion', alMoverse);
      lienzo.removeEventListener('pointerdown', alTocar);
    };
  },
};
