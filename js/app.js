// Arranque del museo: portada, entrada a la sala y cambio entre museo y
// experiencias.

import { iniciarAudio, sonarBienvenida } from './audio.js';

const portada = document.getElementById('portada');
const botonEntrar = document.getElementById('entrar');
const aviso = document.getElementById('aviso');
const lienzo = document.getElementById('lienzo');

// La sala se prepara mientras el visitante mira la portada, para que entrar sea
// inmediato. Si algo falla (por ejemplo, un navegador sin WebGL) se avisa en la
// portada en vez de dejar un botón que no hace nada.
const salaLista = import('./museo/escena.js')
  .then(({ crearEscena }) => {
    const museo = crearEscena(lienzo);

    // Provisional hasta T02: un vaivén suave de la mirada para sentir el
    // espacio. El recorrido real (arrastrar y caminar) lo reemplaza.
    museo.enCadaCuadro((dt, t) => {
      museo.camara.rotation.y = Math.sin(t * 0.25) * 0.5;
    });

    museo.dibujarUnaVez();
    return museo;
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

  const museo = await salaLista;
  if (!museo) {
    entrando = false;
    return;
  }

  museo.reanudar();
  document.body.classList.add('en-museo');
  setTimeout(() => {
    portada.hidden = true;
  }, 800);
}

botonEntrar.addEventListener('click', () => entrar());

// Atajo para desarrollo: abrir con ?sala entra directo, sin sonido.
if (new URLSearchParams(location.search).has('sala')) {
  entrar({ conSonido: false });
}

// iOS: sin zoom por pellizco ni por doble toque, que estorban al recorrer.
for (const evento of ['gesturestart', 'gesturechange', 'gestureend']) {
  document.addEventListener(evento, (e) => e.preventDefault());
}
document.addEventListener('dblclick', (e) => e.preventDefault());
lienzo.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });
