// Experiencia de la marimba de chonta: teclas táctiles que suenan a madera.
// Se puede tocar con varios dedos a la vez y deslizar el dedo para recorrerlas.

import { iniciarAudio, tocarMadera } from '../audio.js';
import { TECLAS, largoDeTecla, TOQUE_DE_MUESTRA } from '../logica/marimba.js';

export const marimba = {
  montar(cuerpo) {
    // Por si el audio quedó suspendido: este código corre dentro del toque que
    // abrió la experiencia.
    iniciarAudio();

    const raiz = document.createElement('div');
    raiz.className = 'marimba';

    const texto = document.createElement('p');
    texto.className = 'marimba-texto';
    texto.textContent = 'Toca las teclas de chonta. Desliza el dedo para recorrerlas.';

    const tablero = document.createElement('div');
    tablero.className = 'marimba-teclas';

    // Las agudas (cortas) van arriba y las graves (largas) abajo.
    const teclas = TECLAS.map((tecla, indice) => {
      const e = document.createElement('div');
      e.className = 'tecla';
      e.dataset.indice = indice;
      e.style.setProperty('--largo', largoDeTecla(indice));
      const nombre = document.createElement('span');
      nombre.textContent = tecla.nombre;
      e.append(nombre);
      return e;
    });
    tablero.append(...[...teclas].reverse());

    const muestra = document.createElement('button');
    muestra.type = 'button';
    muestra.className = 'boton boton-claro boton-chico';
    muestra.textContent = 'Escuchar un toque';

    raiz.append(texto, tablero, muestra);
    cuerpo.append(raiz);

    // ----- Sonar una tecla -----
    const apagados = new Map();

    function iluminar(indice) {
      const e = teclas[indice];
      e.classList.remove('sonando');
      // Leer el ancho obliga al navegador a reiniciar la animación.
      void e.offsetWidth;
      e.classList.add('sonando');
      clearTimeout(apagados.get(indice));
      apagados.set(indice, setTimeout(() => e.classList.remove('sonando'), 260));
    }

    function tocar(indice, volumen = 0.8) {
      tocarMadera(TECLAS[indice].frecuencia, { volumen });
      iluminar(indice);
    }

    // ----- Dedos -----
    // Cada dedo recuerda sobre qué tecla está, para sonar solo al cambiar.
    const dedos = new Map();

    function teclaBajo(x, y) {
      const e = document.elementFromPoint(x, y);
      const tecla = e && e.closest ? e.closest('.tecla') : null;
      return tecla && tablero.contains(tecla) ? Number(tecla.dataset.indice) : null;
    }

    function alBajar(e) {
      e.preventDefault();
      const indice = teclaBajo(e.clientX, e.clientY);
      dedos.set(e.pointerId, indice);
      if (indice !== null) tocar(indice);
    }

    function alMover(e) {
      if (!dedos.has(e.pointerId)) return;
      const indice = teclaBajo(e.clientX, e.clientY);
      if (indice === dedos.get(e.pointerId)) return;
      dedos.set(e.pointerId, indice);
      // Al deslizar suena un poco más suave que al golpear.
      if (indice !== null) tocar(indice, 0.65);
    }

    function alSubir(e) {
      dedos.delete(e.pointerId);
    }

    tablero.addEventListener('pointerdown', alBajar);
    tablero.addEventListener('pointermove', alMover);
    tablero.addEventListener('pointerup', alSubir);
    tablero.addEventListener('pointercancel', alSubir);
    tablero.addEventListener('pointerleave', alSubir);

    // ----- Toque de muestra -----
    // Temporizadores de las notas del toque de muestra que faltan por sonar.
    let luces = [];

    function detenerMuestra() {
      luces.forEach(clearTimeout);
      luces = [];
      muestra.disabled = false;
    }

    muestra.addEventListener('click', () => {
      detenerMuestra();
      muestra.disabled = true;
      let fin = 0;
      // Cada nota se dispara con su propio temporizador y no en el reloj de
      // audio: así, al salir a mitad del toque, las que faltan se cancelan.
      for (const [indice, cuando] of TOQUE_DE_MUESTRA) {
        luces.push(setTimeout(() => tocar(indice, 0.6), cuando * 1000));
        fin = Math.max(fin, cuando);
      }
      luces.push(setTimeout(detenerMuestra, fin * 1000 + 500));
    });

    return function desmontar() {
      detenerMuestra();
      apagados.forEach(clearTimeout);
      dedos.clear();
    };
  },
};
