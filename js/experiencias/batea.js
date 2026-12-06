// Experiencia de la batea de barequeo: con el celular acostado, menearlo suave
// y en círculos hace que el agua se lleve la arena y aparezca el oro. Si el
// meneo es brusco, el agua se riega y se lleva las pepitas. Sin sensor de
// movimiento se juega igual, girando el dedo sobre la batea.

import { iniciarAudio, rafagaDeRuido, tocarOro, tocarMadera, sonarChapoteo, sonarGota } from '../audio.js';
import { BATEA, crearBatea } from '../logica/batea.js';
import { inclinacionAcostado } from '../logica/inclinacion.js';
import { pedirMovimiento, hayMovimiento, escucharMovimiento } from './movimiento.js';

const TAU = Math.PI * 2;

// Colores de la arena: casi toda oscura, con algún grano claro.
const ARENAS = ['#2a2420', '#3a322b', '#1c1815', '#4a4037', '#8d8474', '#231e1a'];
const NOTAS_DE_ORO = [1318.5, 1568, 1760, 2093, 2349.3, 2637];

/** Pinta la madera de la batea, una sola vez, en un lienzo aparte. */
function pintarMadera(lado) {
  const c = document.createElement('canvas');
  c.width = lado;
  c.height = lado;
  const g = c.getContext('2d');
  const m = lado / 2;
  const radio = m * 0.98;

  const madera = g.createRadialGradient(m, m, radio * 0.05, m, m, radio);
  madera.addColorStop(0, '#6f4424');
  madera.addColorStop(0.55, '#8a5a34');
  madera.addColorStop(0.9, '#a06c40');
  madera.addColorStop(0.94, '#5c3819');
  madera.addColorStop(1, '#3d230f');
  g.fillStyle = madera;
  g.beginPath();
  g.arc(m, m, radio, 0, TAU);
  g.fill();

  // Los anillos que deja la gubia al labrarla.
  for (let i = 0; i < 46; i++) {
    const r = radio * (0.06 + (i / 46) * 0.86);
    g.strokeStyle = i % 3 ? `rgba(40, 20, 6, ${0.06 + (i % 5) * 0.02})` : 'rgba(255, 214, 160, 0.07)';
    g.lineWidth = 1 + (i % 4) * 0.6;
    g.beginPath();
    g.arc(m + Math.sin(i * 1.7) * 1.5, m + Math.cos(i * 2.3) * 1.5, r, 0, TAU);
    g.stroke();
  }
  // El canto, con su brillo.
  g.strokeStyle = 'rgba(255, 220, 170, 0.35)';
  g.lineWidth = radio * 0.012;
  g.beginPath();
  g.arc(m, m, radio * 0.955, Math.PI * 1.05, Math.PI * 1.75);
  g.stroke();
  return c;
}

export const batea = {
  pedirPermiso: pedirMovimiento,

  montar(cuerpo, { permiso }) {
    iniciarAudio();

    const raiz = document.createElement('div');
    raiz.className = 'batea';
    raiz.innerHTML = `
      <div class="cerb-marcador">
        <span><b class="batea-oro">0</b>pepitas</span>
        <span><b class="batea-arena">100</b>% de arena</span>
      </div>
      <canvas class="batea-lienzo" role="img" aria-label="Batea con arena y oro: menéala en círculos"></canvas>
      <p class="cerb-mensaje batea-mensaje"></p>
      <div class="cerb-controles">
        <button class="boton boton-chico batea-otra" type="button" hidden>Lavar otra batea</button>
        <div class="cerb-fila">
          <p class="cerb-estado batea-estado"></p>
          <button class="cerb-activar batea-activar" type="button" hidden>Activar</button>
        </div>
      </div>`;
    cuerpo.append(raiz);

    const $ = (selector) => raiz.querySelector(selector);
    const lienzo = $('.batea-lienzo');
    const g = lienzo.getContext('2d');
    const marcadorOro = $('.batea-oro');
    const marcadorArena = $('.batea-arena');
    const mensaje = $('.batea-mensaje');
    const estado = $('.batea-estado');
    const activar = $('.batea-activar');
    const otra = $('.batea-otra');

    let vivo = true;
    let conSensor = false;
    let juego = crearBatea({ semilla: 3 });
    let partida = 1;
    let terminada = false;

    // ----- Medidas del dibujo -----
    let medida = { ancho: 0, alto: 0, cx: 0, cy: 0, radio: 0, escala: 1 };
    let madera = null;

    function medir() {
      const caja = lienzo.getBoundingClientRect();
      const escala = Math.min(window.devicePixelRatio || 1, 2);
      const ancho = Math.max(1, Math.round(caja.width * escala));
      const alto = Math.max(1, Math.round(caja.height * escala));
      if (ancho === lienzo.width && alto === lienzo.height && madera) return;
      lienzo.width = ancho;
      lienzo.height = alto;
      const radio = Math.min(ancho, alto) * 0.47;
      medida = { ancho, alto, cx: ancho / 2, cy: alto / 2, radio, escala };
      madera = pintarMadera(Math.ceil(radio * 2));
    }

    // ----- Mensajes -----
    let mensajeHasta = 0;
    function decir(texto, { acierto = false, dura = 2200 } = {}) {
      mensaje.textContent = texto;
      mensaje.classList.toggle('acierto', acierto);
      mensajeHasta = performance.now() + dura;
    }

    function instruccion() {
      return conSensor
        ? 'Acuesta el celular y menéalo suave, en círculos.'
        : 'Gira el dedo sobre la batea, suave y en círculos.';
    }

    // ----- Lo que se va por el borde: arena y, si se riega, oro -----
    const volando = [];
    function soltar(angulo, color, tamano, esOro = false) {
      if (volando.length > 90) return;
      volando.push({ angulo, r: 1, color, tamano, esOro, vida: 1 });
    }

    // ----- Entradas: el dedo manda sobre el sensor -----
    let delSensor = null;
    let delDedo = null;
    let dedo = null;

    function alLeer(aceleracion) {
      delSensor = inclinacionAcostado(aceleracion);
      // Solo cuando llega una lectura de verdad se sabe que hay sensor: en un
      // computador el navegador dice que sí, pero nunca manda nada.
      if (delSensor && !conSensor) {
        conSensor = true;
        estado.textContent = 'También puedes girar el dedo sobre la batea.';
      }
    }

    function inclinacionDelDedo(e) {
      const caja = lienzo.getBoundingClientRect();
      const x = (e.clientX - caja.left - caja.width / 2) / ((medida.radio / medida.escala) * 0.85);
      const y = (e.clientY - caja.top - caja.height / 2) / ((medida.radio / medida.escala) * 0.85);
      const largo = Math.hypot(x, y);
      return largo > 1 ? { x: x / largo, y: y / largo } : { x, y };
    }

    function alBajar(e) {
      if (dedo !== null) return;
      e.preventDefault();
      dedo = e.pointerId;
      delDedo = inclinacionDelDedo(e);
      try {
        lienzo.setPointerCapture(e.pointerId);
      } catch {
        // Sin captura de puntero funciona igual.
      }
    }
    function alMover(e) {
      if (e.pointerId !== dedo) return;
      delDedo = inclinacionDelDedo(e);
    }
    function alSubir(e) {
      if (e.pointerId !== dedo) return;
      dedo = null;
      delDedo = null;
    }
    lienzo.addEventListener('pointerdown', alBajar);
    lienzo.addEventListener('pointermove', alMover);
    lienzo.addEventListener('pointerup', alSubir);
    lienzo.addEventListener('pointercancel', alSubir);

    // ----- Sonidos -----
    let proximoAgua = 0;
    let proximaArena = 0;
    let proximoAviso = 0;

    function sonarAgua(ahora, fuerza) {
      if (ahora < proximoAgua) return;
      proximoAgua = ahora + 240;
      const f = Math.min(fuerza / 3, 1);
      rafagaDeRuido({ duracion: 0.26, frecuencia: 420 + f * 520, q: 0.5, volumen: 0.05 + f * 0.11 });
      if (Math.random() < 0.5) sonarGota(380 + Math.random() * 500, 0.03 + f * 0.05);
    }

    // ----- Dibujo -----
    let giroDelAgua = 0;
    const destellos = new Map();

    function dibujar(ahora, dt) {
      const { ancho, alto, cx, cy, radio } = medida;
      g.clearRect(0, 0, ancho, alto);

      // Sombra bajo la batea.
      g.fillStyle = 'rgba(0, 0, 0, 0.28)';
      g.beginPath();
      g.ellipse(cx + radio * 0.04, cy + radio * 0.07, radio * 1.01, radio * 1.0, 0, 0, TAU);
      g.fill();

      g.drawImage(madera, cx - radio, cy - radio, radio * 2, radio * 2);

      const inclinacion = juego.inclinacion;
      const remolino = juego.remolino;
      const fuerza = Math.abs(remolino);
      const interior = radio * 0.9;

      g.save();
      g.beginPath();
      g.arc(cx, cy, interior, 0, TAU);
      g.clip();

      // El agua se va hacia el lado que baja: allá es más honda y más oscura.
      const ax = cx + inclinacion.x * interior * 0.5;
      const ay = cy + inclinacion.y * interior * 0.5;
      const agua = g.createRadialGradient(ax, ay, interior * 0.1, cx, cy, interior * 1.05);
      agua.addColorStop(0, 'rgba(10, 92, 96, 0.66)');
      agua.addColorStop(0.6, 'rgba(30, 160, 150, 0.4)');
      agua.addColorStop(1, 'rgba(120, 220, 200, 0.14)');
      g.fillStyle = agua;
      g.fillRect(cx - interior, cy - interior, interior * 2, interior * 2);

      // El lecho de arena: tapa el fondo y se va aclarando a medida que el
      // agua se la lleva.
      const corrida = interior * 0.07;
      const lecho = g.createRadialGradient(cx, cy, interior * 0.1, cx, cy, interior * 0.98);
      lecho.addColorStop(0, `rgba(34, 28, 24, ${0.86 * juego.arena})`);
      lecho.addColorStop(0.7, `rgba(40, 33, 28, ${0.74 * juego.arena})`);
      lecho.addColorStop(1, `rgba(46, 38, 32, ${0.3 * juego.arena})`);
      g.fillStyle = lecho;
      g.fillRect(cx - interior, cy - interior, interior * 2, interior * 2);

      // Los granos, pintados por color para no cambiar de pincel en cada uno.
      for (let color = 0; color < ARENAS.length; color++) {
        g.fillStyle = ARENAS[color];
        g.beginPath();
        for (let i = color; i < juego.granos.length; i += ARENAS.length) {
          const grano = juego.granos[i];
          if (!grano.dentro) continue;
          const flojo = 1 - grano.r * 0.6;
          const x = cx + Math.cos(grano.angulo) * grano.r * interior + inclinacion.x * corrida * flojo;
          const y = cy + Math.sin(grano.angulo) * grano.r * interior + inclinacion.y * corrida * flojo;
          const t = radio * 0.016 * grano.tamano;
          g.moveTo(x + t, y);
          g.arc(x, y, t, 0, TAU);
        }
        g.fill();
      }

      // El oro, que aparece cuando la arena lo destapa.
      juego.pepitas.forEach((pepita, i) => {
        if (!pepita.dentro) return;
        const visto = destellos.get(i) || 0;
        const destino = pepita.vista ? 1 : 0;
        const ahoraVisto = visto + (destino - visto) * Math.min(1, dt * 5);
        destellos.set(i, ahoraVisto);
        if (ahoraVisto < 0.02) return;
        const x = cx + Math.cos(pepita.angulo) * pepita.r * interior + inclinacion.x * corrida * 0.4;
        const y = cy + Math.sin(pepita.angulo) * pepita.r * interior + inclinacion.y * corrida * 0.4;
        const t = radio * 0.034 * pepita.tamano;
        g.globalAlpha = ahoraVisto;
        const brillo = g.createRadialGradient(x - t * 0.3, y - t * 0.3, t * 0.1, x, y, t * 1.25);
        brillo.addColorStop(0, '#fff6c8');
        brillo.addColorStop(0.4, '#ffcc3e');
        brillo.addColorStop(1, '#a86a08');
        g.fillStyle = brillo;
        g.beginPath();
        g.ellipse(x, y, t * 1.2, t * 0.9, i * 1.3, 0, TAU);
        g.fill();
        // Un destello que titila.
        const titila = 0.5 + 0.5 * Math.sin(ahora / 170 + i * 2.1);
        g.strokeStyle = `rgba(255, 250, 220, ${0.5 * titila})`;
        g.lineWidth = Math.max(1, radio * 0.006);
        g.beginPath();
        g.moveTo(x - t * 1.9, y);
        g.lineTo(x + t * 1.9, y);
        g.moveTo(x, y - t * 1.9);
        g.lineTo(x, y + t * 1.9);
        g.stroke();
        g.globalAlpha = 1;
      });

      // El remolino: unas estelas claras que dan vueltas con el agua.
      giroDelAgua += remolino * dt * 1.1;
      const estela = Math.min(fuerza / BATEA.pleno, 1);
      if (estela > 0.03) {
        g.lineCap = 'round';
        for (let k = 0; k < 5; k++) {
          const a = giroDelAgua + (k * TAU) / 5;
          const r = interior * (0.3 + k * 0.13);
          g.strokeStyle = `rgba(226, 250, 240, ${0.3 * estela})`;
          g.lineWidth = radio * 0.016;
          g.beginPath();
          g.arc(cx, cy, r, a, a + 0.9 + estela * 0.6);
          g.stroke();
        }
      }

      // El reflejo del cielo en el agua.
      const reflejo = g.createLinearGradient(cx - interior, cy - interior, cx + interior, cy + interior);
      reflejo.addColorStop(0, 'rgba(255, 255, 255, 0.2)');
      reflejo.addColorStop(0.35, 'rgba(255, 255, 255, 0)');
      g.fillStyle = reflejo;
      g.fillRect(cx - interior, cy - interior, interior * 2, interior * 2);
      g.restore();

      // Lo que el agua se llevó, saliendo por el borde.
      for (let i = volando.length - 1; i >= 0; i--) {
        const v = volando[i];
        v.r += dt * (v.esOro ? 0.5 : 0.75);
        v.vida -= dt * (v.esOro ? 1.1 : 2.2);
        if (v.vida <= 0) {
          volando.splice(i, 1);
          continue;
        }
        const x = cx + Math.cos(v.angulo) * v.r * interior;
        const y = cy + Math.sin(v.angulo) * v.r * interior;
        g.globalAlpha = Math.max(0, v.vida);
        g.fillStyle = v.color;
        const t = radio * (v.esOro ? 0.03 : 0.016) * v.tamano;
        g.beginPath();
        g.arc(x, y, t, 0, TAU);
        g.fill();
      }
      g.globalAlpha = 1;
    }

    // ----- Final -----
    function terminar() {
      terminada = true;
      const oro = juego.oro;
      marcadorOro.textContent = oro;
      if (oro === BATEA.pepitas) decir(`¡Batea limpia! Sacaste las ${oro} pepitas.`, { acierto: true, dura: Infinity });
      else if (oro > 0) decir(`Sacaste ${oro} de ${BATEA.pepitas} pepitas. Más suave y no se te va ninguna.`, { acierto: true, dura: Infinity });
      else decir('El agua se llevó todo el oro. Menea más suave.', { dura: Infinity });
      for (let i = 0; i < oro; i++) tocarOro(NOTAS_DE_ORO[i % NOTAS_DE_ORO.length], { retraso: 0.15 + i * 0.11, volumen: 0.3 });
      otra.hidden = false;
    }

    otra.addEventListener('click', () => {
      partida += 1;
      juego = crearBatea({ semilla: 3 + partida * 7 });
      terminada = false;
      destellos.clear();
      volando.length = 0;
      otra.hidden = true;
      marcadorOro.textContent = '0';
      marcadorArena.textContent = '100';
      decir(instruccion(), { dura: 0 });
    });

    // ----- Ciclo -----
    let cuadro = 0;
    let anterior = performance.now();

    function ciclo(ahora) {
      if (!vivo) return;
      const dt = Math.min((ahora - anterior) / 1000, 0.05);
      anterior = ahora;
      medir();

      const inclinacion = delDedo || delSensor || { x: 0, y: 0 };
      if (!terminada) {
        const r = juego.avanzar(dt, inclinacion);

        if (r.lavados) {
          // No todos los granos se dibujan saliendo: bastan unos pocos.
          juego.granos.forEach((grano, i) => {
            if (!grano.dentro && grano.r < 1.5 && !grano.volo) {
              grano.volo = true;
              if (i % 2 === 0) soltar(grano.angulo, ARENAS[i % ARENAS.length], grano.tamano);
            }
          });
          if (ahora > proximaArena) {
            proximaArena = ahora + 90;
            rafagaDeRuido({ duracion: 0.07, frecuencia: 5200 + Math.random() * 1800, q: 0.7, volumen: 0.035 });
          }
          marcadorArena.textContent = Math.round(juego.arena * 100);
        }
        if (r.aparecidas) {
          tocarOro(NOTAS_DE_ORO[(juego.oroALaVista - 1) % NOTAS_DE_ORO.length]);
          marcadorOro.textContent = juego.oroALaVista;
          decir('¡Ahí brilla una pepita!', { acierto: true });
        }
        if (r.perdidas) {
          juego.pepitas.forEach((pepita) => {
            if (!pepita.dentro && !pepita.volo) {
              pepita.volo = true;
              soltar(pepita.angulo, '#ffcc3e', pepita.tamano, true);
            }
          });
          tocarMadera(140, { volumen: 0.4 });
          sonarChapoteo(0.5);
          marcadorOro.textContent = juego.oroALaVista;
          decir('Se te fue una pepita con el agua.', { dura: 2600 });
        } else if (r.brusco && ahora > proximoAviso) {
          proximoAviso = ahora + 1500;
          sonarChapoteo(0.35);
          decir('¡Suave! Así se riega el oro.');
        }

        const fuerza = Math.abs(juego.remolino);
        if (fuerza > BATEA.suave) sonarAgua(ahora, fuerza);

        if (juego.terminada) terminar();
        else if (ahora > mensajeHasta) {
          mensaje.textContent = instruccion();
          mensaje.classList.remove('acierto');
        }
      } else {
        // Ya lavada, el agua se aquieta.
        juego.avanzar(dt, inclinacion);
      }

      dibujar(ahora, dt);
      cuadro = requestAnimationFrame(ciclo);
    }

    // ----- Sensor de movimiento -----
    let dejarDeEscuchar = null;

    function conectar(concedido) {
      if (!vivo) return;
      if (!concedido) {
        conSensor = false;
        estado.textContent = 'Sin sensor de movimiento: gira el dedo sobre la batea.';
        activar.hidden = !hayMovimiento();
        return;
      }
      if (!dejarDeEscuchar) dejarDeEscuchar = escucharMovimiento(alLeer);
      activar.hidden = true;
      if (!conSensor) estado.textContent = 'O acuesta el celular y menéalo como una batea.';
    }

    // Reintento del permiso: tiene que pedirse dentro de este toque. Safari
    // recuerda la negativa y no vuelve a preguntar.
    activar.addEventListener('click', () => {
      activar.hidden = true;
      estado.textContent = 'Pidiendo el sensor…';
      pedirMovimiento().then((concedido) => {
        conectar(concedido);
        if (!concedido && vivo) {
          activar.hidden = true;
          estado.textContent = 'Para menear, cierra y vuelve a abrir Safari. Mientras, gira el dedo.';
        }
      });
    });

    decir(instruccion(), { dura: 0 });
    cuadro = requestAnimationFrame(ciclo);
    Promise.resolve(permiso).then(conectar);

    return function desmontar() {
      vivo = false;
      cancelAnimationFrame(cuadro);
      if (dejarDeEscuchar) dejarDeEscuchar();
      lienzo.removeEventListener('pointerdown', alBajar);
      lienzo.removeEventListener('pointermove', alMover);
      lienzo.removeEventListener('pointerup', alSubir);
      lienzo.removeEventListener('pointercancel', alSubir);
    };
  },
};
