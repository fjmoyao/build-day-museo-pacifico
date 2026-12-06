// Experiencia del canasto de werregue: girar el dedo alrededor del centro teje
// el canasto en espiral, puntada a puntada. Se elige el tinte y el dibujo se
// repite solo alrededor. Al terminar, el tejido plano se levanta y queda el
// canasto de pie. Es táctil: no necesita sensores.

import { iniciarAudio, rafagaDeRuido, tocarMadera } from '../audio.js';
import { TEJIDO, TINTES, barrido, crearTejido, formaDelCanasto } from '../logica/tejido.js';

const TAU = Math.PI * 2;
// Una nota de marimba por cada vuelta que se cierra, subiendo.
const NOTAS = [196, 220, 261.63, 293.66, 329.63, 392, 440, 523.25, 587.33, 659.25, 783.99, 880];
const MS_LEVANTAR = 2000;
// Desde qué altura se mira el canasto ya levantado, en radianes.
const MIRADA_FINAL = 0.5;

function mezclar(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (v) => Math.round(Math.min(255, Math.max(0, v * factor)));
  return `rgb(${canal((n >> 16) & 255)}, ${canal((n >> 8) & 255)}, ${canal(n & 255)})`;
}

export const werregue = {
  montar(cuerpo) {
    iniciarAudio();

    const raiz = document.createElement('div');
    raiz.className = 'werr';
    raiz.innerHTML = `
      <div class="cerb-marcador werr-marcador">
        <span><b class="werr-vuelta">0</b>de ${TEJIDO.vueltas} vueltas</span>
      </div>
      <canvas class="werr-lienzo" role="img" aria-label="Tejido de werregue: gira el dedo alrededor del centro para tejer"></canvas>
      <p class="cerb-mensaje werr-mensaje"></p>
      <div class="werr-tintes" role="group" aria-label="Tinte de la fibra"></div>
      <button class="boton boton-chico werr-otro" type="button" hidden>Tejer otro canasto</button>`;
    cuerpo.append(raiz);

    const $ = (selector) => raiz.querySelector(selector);
    const lienzo = $('.werr-lienzo');
    const g = lienzo.getContext('2d');
    const marcador = $('.werr-vuelta');
    const mensaje = $('.werr-mensaje');
    const cajaTintes = $('.werr-tintes');
    const otro = $('.werr-otro');

    // ----- Los tintes -----
    const botones = TINTES.map((tinte) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'werr-tinte';
      b.dataset.tinte = tinte.id;
      b.setAttribute('aria-pressed', 'false');
      const muestra = document.createElement('span');
      muestra.className = 'werr-muestra';
      muestra.style.background = tinte.color;
      const nombre = document.createElement('span');
      nombre.textContent = tinte.nombre;
      b.append(muestra, nombre);
      cajaTintes.append(b);
      return b;
    });

    let vivo = true;
    let tejido = crearTejido();
    // Dónde empezó el dedo y hacia qué lado gira: por ahí crece la espiral.
    let inicio = -Math.PI / 2;
    let sentido = 1;
    let sentidoFijo = false;
    let giroAcumulado = 0;
    let levantado = 0;
    let levantarDesde = 0;
    let vuelta = 0;
    let sucio = true;
    let avisoDeTinte = false;

    function marcarTinte() {
      for (const b of botones) b.setAttribute('aria-pressed', String(b.dataset.tinte === tejido.tinte));
    }

    function decir(texto, acierto = false) {
      mensaje.textContent = texto;
      mensaje.classList.toggle('acierto', acierto);
    }

    function alElegir(e) {
      const boton = e.target.closest('.werr-tinte');
      if (!boton || tejido.terminado) return;
      if (tejido.elegir(boton.dataset.tinte)) {
        rafagaDeRuido({ duracion: 0.05, frecuencia: 1800, q: 1.2, volumen: 0.12 });
        marcarTinte();
        avisoDeTinte = true;
        if (tejido.tinte === 'crudo') decir('Fibra cruda: unas vueltas lisas, sin dibujo.');
        else decir(`Con ${boton.textContent.toLowerCase()}: sigue girando y mira aparecer el dibujo.`);
      }
    }
    cajaTintes.addEventListener('click', alElegir);

    // ----- Medidas -----
    let medida = { ancho: 0, alto: 0, cx: 0, cy: 0, radio: 0, escala: 1 };
    function medir() {
      const caja = lienzo.getBoundingClientRect();
      const escala = Math.min(window.devicePixelRatio || 1, 2);
      const ancho = Math.max(1, Math.round(caja.width * escala));
      const alto = Math.max(1, Math.round(caja.height * escala));
      if (ancho === lienzo.width && alto === lienzo.height) return;
      lienzo.width = ancho;
      lienzo.height = alto;
      medida = { ancho, alto, cx: ancho / 2, cy: alto / 2, radio: Math.min(ancho, alto) * 0.46, escala };
      sucio = true;
    }

    // ----- Dibujo -----
    /** Dónde cae en la pantalla el punto del tejido que está a `u` vueltas del centro, en ese ángulo. */
    function proyectar(u, angulo, vista) {
      const { radio, alto } = formaDelCanasto(u, levantado);
      return [
        vista.cx + Math.cos(angulo) * radio * vista.radio,
        vista.cy + (Math.sin(angulo) * radio * vista.seno - alto * vista.coseno) * vista.radio,
      ];
    }

    function dibujar(ahora) {
      const { ancho, alto, cx, cy, radio } = medida;
      g.clearRect(0, 0, ancho, alto);

      // Desde arriba cuando está plano; de lado cuando se levanta.
      const elevacion = Math.PI / 2 + (MIRADA_FINAL - Math.PI / 2) * levantado;
      const vista = {
        cx,
        // De pie se ve más pequeño que tendido: se acerca para que llene la pantalla.
        cy: cy + radio * 0.62 * levantado,
        radio: radio * (1 + 0.6 * levantado),
        seno: Math.sin(elevacion),
        coseno: Math.cos(elevacion),
      };
      const paso = TAU / tejido.sectores;
      const total = tejido.puntadas.length;

      // La estera donde se teje, y la guía de hasta dónde llega el canasto.
      if (levantado < 1) {
        g.globalAlpha = 1 - levantado;
        g.fillStyle = 'rgba(8, 42, 31, 0.55)';
        g.beginPath();
        g.arc(cx, cy, radio * 1.04, 0, TAU);
        g.fill();
        g.strokeStyle = 'rgba(251, 241, 220, 0.28)';
        g.lineWidth = Math.max(1, radio * 0.006);
        g.setLineDash([radio * 0.03, radio * 0.04]);
        g.beginPath();
        g.arc(cx, cy, radio, 0, TAU);
        g.stroke();
        g.setLineDash([]);
        g.globalAlpha = 1;
      } else {
        // Sombra del canasto en el suelo.
        g.fillStyle = 'rgba(0, 0, 0, 0.3)';
        g.beginPath();
        g.ellipse(vista.cx, vista.cy + vista.radio * 0.03, vista.radio * 0.62, vista.radio * 0.2, 0, 0, TAU);
        g.fill();
      }

      // El nudo del centro, de donde arranca la espiral.
      const nudo = formaDelCanasto(0, levantado).radio * vista.radio;
      g.fillStyle = TINTES[0].sombra;
      g.beginPath();
      g.ellipse(vista.cx, vista.cy, nudo, nudo * vista.seno, 0, 0, TAU);
      g.fill();

      // De pie, primero la pared de atrás (se le ve el revés) y después la de
      // adelante, cada una de abajo hacia arriba: así lo cercano tapa lo lejano.
      const pasadas = levantado > 0.02 ? [false, true] : [null];
      g.lineJoin = 'round';
      g.lineWidth = Math.max(0.6, radio * 0.004);
      for (const adelante of pasadas) {
        for (let n = 0; n < total; n++) {
          const a0 = inicio + sentido * n * paso;
          const a1 = a0 + sentido * paso;
          const medio = (a0 + a1) / 2;
          const cerca = Math.sin(medio) >= 0;
          if (adelante !== null && cerca !== adelante) continue;

          const u = n / tejido.sectores;
          const du = 1 / tejido.sectores;
          const p1 = proyectar(u, a0, vista);
          const p2 = proyectar(u + du, a1, vista);
          const p3 = proyectar(u + 1 + du, a1, vista);
          const p4 = proyectar(u + 1, a0, vista);

          const tinte = TINTES[tejido.puntadas[n]];
          // La luz viene de arriba a la izquierda; el revés queda en sombra.
          let luz = 0.86 + 0.14 * Math.cos(medio + 2.2);
          if (adelante === false) luz *= 1 - 0.42 * levantado;
          // Cada puntada cambia apenas de tono, como la fibra de verdad.
          luz *= 0.95 + 0.1 * (((n * 7919) % 13) / 13);
          g.fillStyle = mezclar(tinte.color, luz);
          g.strokeStyle = mezclar(tinte.sombra, luz * 0.9);
          g.beginPath();
          g.moveTo(p1[0], p1[1]);
          g.lineTo(p2[0], p2[1]);
          g.lineTo(p3[0], p3[1]);
          g.lineTo(p4[0], p4[1]);
          g.closePath();
          g.fill();
          g.stroke();
        }
      }

      // La punta de la fibra: por donde sigue el tejido.
      if (!tejido.terminado) {
        const u = total / tejido.sectores;
        const angulo = inicio + sentido * total * paso;
        const [x, y] = proyectar(u + 0.5, angulo, vista);
        const late = 0.5 + 0.5 * Math.sin(ahora / 260);
        g.fillStyle = TINTES.find((t) => t.id === tejido.tinte).color;
        g.strokeStyle = `rgba(251, 241, 220, ${0.55 + 0.45 * late})`;
        g.lineWidth = Math.max(2, radio * 0.012);
        g.beginPath();
        g.arc(x, y, radio * (0.03 + 0.008 * late), 0, TAU);
        g.fill();
        g.stroke();
      }
    }

    // ----- El dedo -----
    let dedo = null;
    let anguloAnterior = 0;

    function anguloDe(e) {
      const caja = lienzo.getBoundingClientRect();
      const x = e.clientX - caja.left - caja.width / 2;
      const y = e.clientY - caja.top - caja.height / 2;
      // Muy cerca del centro el ángulo salta: no se toma en cuenta.
      if (Math.hypot(x, y) < 14) return null;
      return Math.atan2(y, x);
    }

    function alBajar(e) {
      if (dedo !== null || tejido.terminado) return;
      e.preventDefault();
      dedo = e.pointerId;
      const angulo = anguloDe(e);
      anguloAnterior = angulo;
      if (angulo !== null && tejido.puntadas.length === 0) {
        inicio = angulo;
        sucio = true;
      }
      try {
        lienzo.setPointerCapture(e.pointerId);
      } catch {
        // Sin captura de puntero funciona igual.
      }
    }

    function alMover(e) {
      if (e.pointerId !== dedo || tejido.terminado) return;
      const angulo = anguloDe(e);
      if (angulo === null) return;
      if (anguloAnterior === null) {
        anguloAnterior = angulo;
        return;
      }
      const giro = barrido(anguloAnterior, angulo);
      anguloAnterior = angulo;

      // La espiral crece hacia donde el dedo empezó a girar.
      if (!sentidoFijo) {
        giroAcumulado += giro;
        if (Math.abs(giroAcumulado) > 0.25) {
          sentido = Math.sign(giroAcumulado);
          sentidoFijo = true;
        } else if (tejido.puntadas.length === 0) {
          sentido = Math.sign(giroAcumulado) || 1;
        }
      }

      const nuevas = tejido.tejer(giro);
      if (!nuevas.length) return;
      sucio = true;
      alTejer(nuevas);
    }

    function alSubir(e) {
      if (e.pointerId !== dedo) return;
      dedo = null;
    }

    lienzo.addEventListener('pointerdown', alBajar);
    lienzo.addEventListener('pointermove', alMover);
    lienzo.addEventListener('pointerup', alSubir);
    lienzo.addEventListener('pointercancel', alSubir);

    // ----- Tejer -----
    let proximoRoce = 0;

    function alTejer(nuevas) {
      const ahora = performance.now();
      // El roce de la fibra al pasar la aguja.
      if (ahora > proximoRoce) {
        proximoRoce = ahora + 55;
        rafagaDeRuido({ duracion: 0.035, frecuencia: 3400 + Math.random() * 1600, q: 1.4, volumen: 0.06 });
      }

      const vueltaAhora = Math.floor(tejido.avance + 1e-9);
      if (vueltaAhora !== vuelta) {
        vuelta = vueltaAhora;
        marcador.textContent = vuelta;
        tocarMadera(NOTAS[(vuelta - 1) % NOTAS.length], { volumen: 0.5 });
        if (!tejido.terminado) {
          if (vuelta === 2 && !avisoDeTinte) decir('Ahora elige un tinte, achiote o barro, y sigue girando.');
          else if (vuelta === Math.ceil(TEJIDO.asiento)) decir('El asiento ya está. Las vueltas que siguen levantan la pared.');
          else if (vuelta === TEJIDO.vueltas - 2) decir('Faltan dos vueltas para cerrar la boca.');
        }
      }

      if (tejido.terminado) terminar(ahora);
    }

    function terminar(ahora) {
      levantarDesde = ahora;
      dedo = null;
      decir('¡Terminaste! Mira cómo se levanta tu canasto.', true);
      cajaTintes.hidden = true;
      [0, 2, 4, 7].forEach((salto, i) => tocarMadera(NOTAS[salto] * 2, { retraso: 0.25 + i * 0.13, volumen: 0.45 }));
    }

    otro.addEventListener('click', () => {
      tejido = crearTejido();
      inicio = -Math.PI / 2;
      sentido = 1;
      sentidoFijo = false;
      giroAcumulado = 0;
      levantado = 0;
      levantarDesde = 0;
      vuelta = 0;
      avisoDeTinte = false;
      sucio = true;
      marcador.textContent = '0';
      otro.hidden = true;
      cajaTintes.hidden = false;
      marcarTinte();
      decir('Gira el dedo alrededor del centro para tejer.');
    });

    // ----- Ciclo: solo se redibuja cuando algo cambia -----
    let cuadro = 0;
    let anterior = performance.now();

    function ciclo(ahora) {
      if (!vivo) return;
      const dt = Math.min((ahora - anterior) / 1000, 0.05);
      anterior = ahora;
      medir();

      if (levantarDesde) {
        const t = Math.min((ahora - levantarDesde) / MS_LEVANTAR, 1);
        const nuevo = t * t * (3 - 2 * t);
        if (nuevo >= 1 && levantado < 1) {
          decir('Así se levanta un werregue: vuelta sobre vuelta.', true);
          otro.hidden = false;
        }
        levantado = nuevo;
        // Ya de pie, gira despacio para verle el dibujo por todos lados.
        if (t >= 1) inicio += dt * 0.5;
        sucio = true;
      }

      // La punta de la fibra late: mientras se teje hay que redibujarla.
      if (sucio || !tejido.terminado) {
        dibujar(ahora);
        sucio = false;
      }
      cuadro = requestAnimationFrame(ciclo);
    }

    marcarTinte();
    decir('Gira el dedo alrededor del centro para tejer.');
    cuadro = requestAnimationFrame(ciclo);

    return function desmontar() {
      vivo = false;
      cancelAnimationFrame(cuadro);
      cajaTintes.removeEventListener('click', alElegir);
      lienzo.removeEventListener('pointerdown', alBajar);
      lienzo.removeEventListener('pointermove', alMover);
      lienzo.removeEventListener('pointerup', alSubir);
      lienzo.removeEventListener('pointercancel', alSubir);
    };
  },
};
