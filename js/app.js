// Arranque del museo: portada, entrada a la sala y cambio entre museo y
// experiencias.

import { iniciarAudio, modoParlante, sonarSelvaYRio } from './audio.js';
import { iniciarPortada } from './portada.js';
import { abrirInvitacion } from './museo/invitacion.js';
import { abrirExperiencia, registrarExperiencia, usaLaSala } from './experiencias/anfitrion.js';
import { cerbatana } from './experiencias/cerbatana.js';
import { marimba } from './experiencias/marimba.js';
import { guasa } from './experiencias/guasa.js';
import { potrillo } from './experiencias/potrillo.js';
import { batea } from './experiencias/batea.js';
import { werregue } from './experiencias/werregue.js';
import { puntoFrenteA, distancia } from './logica/recorrido.js';

const portada = document.getElementById('portada');
const botonEntrar = document.getElementById('entrar');
const aviso = document.getElementById('aviso');
const lienzo = document.getElementById('lienzo');
const pista = document.getElementById('pista');

// La escena de la portada se dibuja al tamaño de la pantalla.
const detenerPortada = iniciarPortada(document.getElementById('portada-escena'));

const enDesarrollo = new URLSearchParams(location.search).has('sala');

registrarExperiencia('cerbatana', cerbatana);
registrarExperiencia('marimba', marimba);
registrarExperiencia('guasa', guasa);
registrarExperiencia('potrillo', potrillo);
registrarExperiencia('batea', batea);
registrarExperiencia('werregue', werregue);

// La sala se prepara mientras el visitante mira la portada, para que entrar sea
// inmediato. Si algo falla (por ejemplo, un navegador sin WebGL) se avisa en la
// portada en vez de dejar un botón que no hace nada.
const salaLista = Promise.all([
  import('./museo/escena.js'),
  import('./museo/recorrido.js'),
  import('./museo/obras.js'),
])
  .then(([{ crearEscena, SALA, ENTRADA }, { crearRecorrido }, { montarObras }]) => {
    const museo = crearEscena(lienzo);

    // ----- La pista de abajo -----
    // Primero enseña los dos gestos; después, frente a una obra, invita a tocarla.
    const aprendido = { mirar: false, caminar: false };
    let obraEnFrente = null;

    function actualizarPista() {
      if (obraEnFrente) pista.textContent = 'Toca la pieza para vivir la experiencia';
      else if (!aprendido.mirar && !aprendido.caminar) pista.textContent = 'Arrastra para mirar · toca el piso para caminar';
      else if (!aprendido.mirar) pista.textContent = 'Arrastra para mirar alrededor';
      else if (!aprendido.caminar) pista.textContent = 'Toca el piso o una obra para caminar';
      else pista.textContent = '';
    }

    const recorrido = crearRecorrido(museo, {
      sala: SALA,
      entrada: ENTRADA,
      alMoverse(gesto) {
        aprendido[gesto] = true;
        if (gesto === 'caminar') obraEnFrente = null;
        actualizarPista();
      },
    });

    // ----- Las obras -----
    const { grupos, obstaculos } = montarObras(museo);
    recorrido.fijarObstaculos(obstaculos);

    function invitar(obra) {
      recorrido.activar(false);
      let aceptada = false;
      abrirInvitacion(obra, {
        alAceptar() {
          aceptada = true;
          // El 3D descansa mientras se vive la experiencia, salvo que ocurra
          // en el propio río, como el viaje en potrillo.
          if (!usaLaSala(obra.id)) museo.detener();
          abrirExperiencia(obra, {
            sala: museo,
            alSalir() {
              museo.reanudar();
              recorrido.activar(true);
            },
          });
        },
        alCerrar() {
          if (!aceptada) recorrido.activar(true);
        },
      });
    }

    recorrido.fijarTocables(grupos, (obra) => {
      const frente = puntoFrenteA(obra, obra.distancia);
      const yaEstaFrente = !recorrido.caminando && distancia(recorrido.posicion, frente) < 0.6;

      // Frente a la obra, tocarla abre la invitación. De lejos, lleva hasta ella.
      if (yaEstaFrente) {
        invitar(obra);
        return;
      }
      recorrido.caminarA(frente, {
        rumbo: frente.rumbo,
        inclinacion: obra.inclinacion,
        conMarca: false,
        alLlegar() {
          obraEnFrente = obra;
          actualizarPista();
        },
      });
    });

    actualizarPista();
    if (enDesarrollo) window.museo = { museo, recorrido };
    // La selva se pinta mientras el visitante mira la portada.
    return museo.lista.then(() => {
      museo.dibujarUnaVez();
      return { museo, recorrido };
    });
  })
  .catch((error) => {
    console.error('No se pudo preparar la sala:', error);
    aviso.textContent = 'No se pudo preparar la sala. Recarga la página.';
    aviso.classList.add('error');
    return null;
  });

// Al soplar, agitar, menear o remar no se toca la pantalla, y el celular podría atenuarla o
// bloquearse en plena experiencia. Se pide mantenerla encendida; hay que
// volver a pedirlo cada vez que la página regresa de segundo plano.
let cerrojoDePantalla = null;
async function mantenerPantallaEncendida() {
  try {
    if (!navigator.wakeLock || cerrojoDePantalla) return;
    cerrojoDePantalla = await navigator.wakeLock.request('screen');
    cerrojoDePantalla.addEventListener('release', () => {
      cerrojoDePantalla = null;
    });
  } catch {
    // Sin permiso o sin soporte: el museo funciona igual.
  }
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && document.body.classList.contains('en-museo')) mantenerPantallaEncendida();
});

let entrando = false;

async function entrar({ conSonido = true } = {}) {
  if (entrando) return;
  entrando = true;

  // El audio se desbloquea aquí, dentro del toque: iOS no lo permite después.
  if (conSonido) {
    try {
      iniciarAudio();
      modoParlante();
      sonarSelvaYRio();
    } catch (error) {
      console.warn('El audio no pudo iniciar:', error);
    }
  }
  mantenerPantallaEncendida();

  const sala = await salaLista;
  if (!sala) {
    entrando = false;
    return;
  }

  sala.museo.reanudar();
  document.body.classList.add('en-museo');
  setTimeout(() => {
    portada.hidden = true;
    // Ya nadie ve la portada: no hace falta redibujarla al girar la pantalla.
    detenerPortada();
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
