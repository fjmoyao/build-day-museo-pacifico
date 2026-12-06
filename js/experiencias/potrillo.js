// Experiencia del potrillo: remar río abajo, desde el muelle del museo hasta
// el muelle siguiente, esquivando las palizadas. Ocurre en el río de verdad,
// el del mundo 3D del museo. Con el celular de pie, inclinarlo a un lado da
// una palada de ese lado; sin sensor de movimiento se rema tocando la mitad
// izquierda o la derecha de la pantalla.

import { iniciarAudio, rafagaDeRuido, tocarMadera, sonarChapoteo } from '../audio.js';
import { crearViaje, crearDetectorDePaladas } from '../logica/remo.js';
import { ladeoDePie } from '../logica/inclinacion.js';
import { pedirMovimiento, hayMovimiento, escucharMovimiento } from './movimiento.js';


export const potrillo = {
  // El museo 3D sigue dibujándose: el viaje va por su río.
  enLaSala: true,
  pedirPermiso: pedirMovimiento,

  montar(cuerpo, { permiso, sala }) {
    if (!sala) throw new Error('El viaje en potrillo necesita el mundo 3D del museo.');
    iniciarAudio();

    const raiz = document.createElement('div');
    raiz.className = 'potr';
    raiz.innerHTML = `
      <div class="cerb-marcador potr-marcador">
        <span><b class="potr-falta">–</b>m al muelle</span>
        <span><b class="potr-tiempo">0</b>s</span>
      </div>
      <div class="potr-rumbo" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="40" height="40"><path d="M20 4 L32 30 L20 24 L8 30 Z" fill="#f2b01e" stroke="#2a1a12" stroke-width="2.5" stroke-linejoin="round"/></svg>
        <span>muelle</span>
      </div>
      <p class="potr-mensaje" aria-live="polite"></p>
      <div class="potr-final" hidden>
        <p class="potr-final-titulo">¡Llegaste al muelle!</p>
        <p class="potr-resumen"></p>
        <button class="boton boton-chico potr-otra" type="button">Remar otra vez</button>
      </div>
      <div class="potr-lados">
        <button class="potr-lado" type="button" data-lado="-1" aria-label="Remar a la izquierda"><span>◀</span>Remar a la izquierda</button>
        <button class="potr-lado" type="button" data-lado="1" aria-label="Remar a la derecha"><span>▶</span>Remar a la derecha</button>
      </div>
      <div class="cerb-fila potr-fila">
        <p class="cerb-estado potr-estado"></p>
        <button class="cerb-activar potr-activar" type="button" hidden>Activar</button>
      </div>`;
    cuerpo.append(raiz);

    const $ = (selector) => raiz.querySelector(selector);
    const falta = $('.potr-falta');
    const reloj = $('.potr-tiempo');
    const flecha = $('.potr-rumbo svg');
    const mensaje = $('.potr-mensaje');
    const final = $('.potr-final');
    const resumen = $('.potr-resumen');
    const lados = $('.potr-lados');
    const estado = $('.potr-estado');
    const activar = $('.potr-activar');
    const botones = { '-1': lados.children[0], 1: lados.children[1] };

    let vivo = true;
    let viaje = crearViaje();
    let kit = null;
    let dejarDeDibujar = null;
    let conSensor = false;
    const detector = crearDetectorDePaladas();

    // ----- Mensajes -----
    let mensajeHasta = 0;
    function decir(texto, dura = 2600) {
      mensaje.textContent = texto;
      mensajeHasta = performance.now() + dura;
    }

    function instruccion() {
      return conSensor
        ? 'Inclina el celular a un lado y al otro para remar.'
        : 'Toca a un lado y al otro para remar.';
    }

    // ----- Remar -----
    function remar(lado) {
      if (!kit || !viaje.palada(lado)) return;
      kit.palada(lado);
      sonarChapoteo(0.38);
      const boton = botones[lado];
      boton.classList.remove('remando');
      // Leer el ancho obliga al navegador a reiniciar la animación.
      void boton.offsetWidth;
      boton.classList.add('remando');
    }

    function alTocarLado(e) {
      const boton = e.target.closest('.potr-lado');
      if (!boton) return;
      e.preventDefault();
      remar(Number(boton.dataset.lado));
    }
    lados.addEventListener('pointerdown', alTocarLado);

    function alTeclear(e) {
      if (e.key === 'ArrowLeft') remar(-1);
      else if (e.key === 'ArrowRight') remar(1);
    }
    window.addEventListener('keydown', alTeclear);

    // ----- En cada cuadro del museo -----
    let proximaPista = 0;
    let ultimaFalta = null;
    let ultimoSegundo = null;

    function cuadro(dt, tiempo) {
      if (!vivo || !kit) return;
      const eventos = viaje.avanzar(dt);
      const e = viaje.estado;
      const ahora = performance.now();

      for (const evento of eventos) {
        if (evento === 'choque') {
          kit.golpe();
          tocarMadera(98, { volumen: 0.55 });
          rafagaDeRuido({ duracion: 0.12, frecuencia: 500, q: 0.8, volumen: 0.3 });
          decir('¡Palizada! Rodéala: rema dos veces del mismo lado para girar.');
          proximaPista = ahora + 4000;
        } else if (evento === 'orilla') {
          rafagaDeRuido({ duracion: 0.2, frecuencia: 320, q: 0.7, volumen: 0.22 });
          decir('Encallaste en la orilla. Gira hacia el río y sigue.');
          proximaPista = ahora + 4000;
        } else if (evento === 'llegada') {
          llegar();
        }
      }

      if (!e.llegada) {
        // Si la proa se va lejos del muelle, se dice hacia dónde girar.
        const desvio = viaje.haciaLaMeta;
        if (Math.abs(desvio) > 0.75 && ahora > proximaPista && e.paladas > 2) {
          proximaPista = ahora + 5000;
          const donde = desvio > 0 ? 'izquierda' : 'derecha';
          const remo = desvio > 0 ? 'derecha' : 'izquierda';
          decir(`El muelle queda a tu ${donde}: rema a la ${remo} para girar.`, 3200);
        } else if (ahora > mensajeHasta) {
          mensaje.textContent = e.paladas < 4 ? instruccion() : 'Esquiva las palizadas y llega al muelle de las banderas.';
        }

        const metros = Math.round(viaje.falta);
        if (metros !== ultimaFalta) {
          ultimaFalta = metros;
          falta.textContent = metros;
        }
        const segundos = Math.floor(e.tiempo);
        if (segundos !== ultimoSegundo) {
          ultimoSegundo = segundos;
          reloj.textContent = segundos;
        }
        flecha.style.transform = `rotate(${(-desvio).toFixed(3)}rad)`;
      }

      kit.mostrar(e, dt, tiempo);
    }

    function llegar() {
      const e = viaje.estado;
      falta.textContent = '0';
      flecha.style.transform = '';
      mensaje.textContent = '';
      const palizadas = e.choques === 0 ? 'sin tocar una sola palizada' : e.choques === 1 ? 'con 1 choque' : `con ${e.choques} choques`;
      resumen.textContent = `${Math.floor(e.tiempo)} segundos y ${e.paladas} paladas, ${palizadas}.`;
      final.hidden = false;
      lados.hidden = true;
      raiz.classList.add('en-el-muelle');
      // La marimba recibe a quien llega.
      [392, 523.25, 659.25, 783.99].forEach((nota, i) => tocarMadera(nota, { retraso: 0.1 + i * 0.12, volumen: 0.5 }));
    }

    $('.potr-otra').addEventListener('click', () => {
      viaje = crearViaje();
      final.hidden = true;
      lados.hidden = false;
      raiz.classList.remove('en-el-muelle');
      ultimaFalta = null;
      ultimoSegundo = null;
      proximaPista = 0;
      decir(instruccion(), 0);
    });

    // ----- Sensor de movimiento -----
    let dejarDeEscuchar = null;

    function alLeer(aceleracion, tiempo) {
      const ladeo = ladeoDePie(aceleracion);
      if (ladeo === null) return;
      // Solo cuando llega una lectura de verdad se sabe que hay sensor.
      if (!conSensor) {
        conSensor = true;
        estado.textContent = 'También puedes tocar a los lados para remar.';
      }
      const palada = detector.procesar(ladeo, tiempo);
      if (palada) remar(palada.lado);
    }

    function conectar(concedido) {
      if (!vivo) return;
      if (!concedido) {
        conSensor = false;
        estado.textContent = 'Sin sensor de movimiento: toca a los lados para remar.';
        activar.hidden = !hayMovimiento();
        return;
      }
      if (!dejarDeEscuchar) dejarDeEscuchar = escucharMovimiento(alLeer);
      activar.hidden = true;
      if (!conSensor) estado.textContent = 'O inclina el celular a un lado y al otro, como el canalete.';
    }

    // Reintento del permiso: tiene que pedirse dentro de este toque.
    activar.addEventListener('click', () => {
      activar.hidden = true;
      estado.textContent = 'Pidiendo el sensor…';
      pedirMovimiento().then((concedido) => {
        conectar(concedido);
        if (!concedido && vivo) {
          activar.hidden = true;
          estado.textContent = 'Para remar inclinando, cierra y vuelve a abrir Safari. Mientras, toca a los lados.';
        }
      });
    });

    // ----- Arranque: el río se prepara y la cámara pasa a la canoa -----
    decir('Subiendo al potrillo…', 0);
    import('../museo/viajeEnPotrillo.js')
      .then(({ prepararViaje }) => {
        if (!vivo) return;
        kit = prepararViaje(sala);
        kit.entrar();
        dejarDeDibujar = sala.enCadaCuadro(cuadro);
        decir(instruccion(), 0);
        Promise.resolve(permiso).then(conectar);
      })
      .catch((error) => {
        console.error('No se pudo preparar el viaje en potrillo:', error);
        if (vivo) decir('No se pudo salir al río. Vuelve al museo e inténtalo otra vez.', Infinity);
      });

    return function desmontar() {
      vivo = false;
      if (dejarDeDibujar) dejarDeDibujar();
      if (kit) kit.salir();
      if (dejarDeEscuchar) dejarDeEscuchar();
      lados.removeEventListener('pointerdown', alTocarLado);
      window.removeEventListener('keydown', alTeclear);
    };
  },
};
