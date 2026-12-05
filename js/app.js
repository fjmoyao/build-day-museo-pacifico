// Arranque del museo: portada, entrada a la sala y cambio entre museo y
// experiencias.

import { iniciarAudio, sonarBienvenida } from './audio.js';

const portada = document.getElementById('portada');
const botonEntrar = document.getElementById('entrar');
const aviso = document.getElementById('aviso');
const lienzo = document.getElementById('lienzo');
const pista = document.getElementById('pista');

const enDesarrollo = new URLSearchParams(location.search).has('sala');

// La sala se prepara mientras el visitante mira la portada, para que entrar sea
// inmediato. Si algo falla (por ejemplo, un navegador sin WebGL) se avisa en la
// portada en vez de dejar un botón que no hace nada.
const salaLista = Promise.all([import('./museo/escena.js'), import('./museo/recorrido.js')])
  .then(([{ crearEscena, SALA, ENTRADA }, { crearRecorrido }]) => {
    const museo = crearEscena(lienzo);

    // La pista enseña los dos gestos y se va cuando el visitante ya hizo ambos.
    const aprendido = { mirar: false, caminar: false };
    const recorrido = crearRecorrido(museo, {
      sala: SALA,
      entrada: ENTRADA,
      alMoverse(gesto) {
        if (aprendido[gesto]) return;
        aprendido[gesto] = true;
        if (aprendido.mirar && aprendido.caminar) pista.textContent = '';
        else if (aprendido.mirar) pista.textContent = 'Toca el piso para caminar';
        else pista.textContent = 'Arrastra para mirar alrededor';
      },
    });

    museo.dibujarUnaVez();
    if (enDesarrollo) window.museo = { museo, recorrido };
    return { museo, recorrido };
  })
  .catch((error) => {
    console.error('No se pudo preparar la sala:', error);
    aviso.textContent = 'No se pudo preparar la sala. Recarga la página.';
    aviso.classList.add('error');
    return null;
  });

let entrando = false;

async function entrar({ conSonido = true } = {}) {
  if (entrando) return;
  entrando = true;

  // El audio se desbloquea aquí, dentro del toque: iOS no lo permite después.
  if (conSonido) {
    try {
      iniciarAudio();
      sonarBienvenida();
    } catch (error) {
      console.warn('El audio no pudo iniciar:', error);
    }
  }

  const sala = await salaLista;
  if (!sala) {
    entrando = false;
    return;
  }

  sala.museo.reanudar();
  pista.textContent = 'Arrastra para mirar · toca el piso para caminar';
  document.body.classList.add('en-museo');
  setTimeout(() => {
    portada.hidden = true;
  }, 800);
}

botonEntrar.addEventListener('click', () => entrar());

// Atajo para desarrollo: abrir con ?sala entra directo, sin sonido.
if (enDesarrollo) entrar({ conSonido: false });

// iOS: sin zoom por pellizco ni por doble toque, que estorban al recorrer.
for (const evento of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(evento, (e) => e.preventDefault());
}
document.addEventListener('dblclick', (e) => e.preventDefault());
lienzo.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
