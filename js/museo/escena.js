// La sala del museo: una casa de madera del Pacífico, sobre pilotes, abierta a
// la selva y al río. Aquí se arma la escena: la casa, lo que se ve afuera, las
// luces con sus sombras y el ciclo de dibujo.

import * as THREE from '../../vendor/three/three.module.js';
import { COLORES } from './texturas.js';
import { construirCasa } from './casa.js';
import { crearRio } from './agua.js';
import { crearCielo, crearSol, crearCordillera } from './cielo.js';
import { crearSelva, crearTerreno, crearBruma } from './selva.js';
import { encenderRio, apagarRio } from './ambiente.js';
import { SALA, ENTRADA } from '../logica/casa.js';

export { SALA, ENTRADA };

/**
 * Hacia dónde está el sol, visto desde arriba: río abajo (+x) y un poco hacia
 * atrás. En el cielo está bajo, a 9 grados. La luz que entra a la sala se pone
 * algo más alta: así dibuja una franja de sol en el piso sin atravesar toda la
 * casa.
 */
const SOL = { x: 0.95, z: -0.31, gradosEnElCielo: 9, gradosDeLaLuz: 24 };

function haciaElSol(grados) {
  const altura = THREE.MathUtils.degToRad(grados);
  return new THREE.Vector3(SOL.x * Math.cos(altura), Math.sin(altura), SOL.z * Math.cos(altura)).normalize();
}

export function crearEscena(canvas) {
  const renderizador = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  // Las sombras del sol se calculan una sola vez: en la sala nada se mueve.
  renderizador.shadowMap.enabled = true;
  renderizador.shadowMap.autoUpdate = false;
  let sombrasPendientes = true;

  const escena = new THREE.Scene();
  escena.fog = new THREE.Fog(COLORES.horizonte, 16, 118);

  // En vertical el campo de visión horizontal es angosto; por eso el ángulo
  // vertical es amplio.
  const camara = new THREE.PerspectiveCamera(78, 1, 0.1, 190);
  camara.rotation.order = 'YXZ';
  camara.position.set(ENTRADA.x, SALA.altoOjos, ENTRADA.z);

  agregarLuces(escena);
  const alCuadro = new Set();
  const { rio, lista } = agregarAfuera(escena, alCuadro);
  const casa = construirCasa(escena);
  alCuadro.add(casa.avanzar);
  const piso = casa.piso;

  // ----- Tamaño -----
  function ajustarTamano() {
    const ancho = canvas.clientWidth || window.innerWidth;
    const alto = canvas.clientHeight || window.innerHeight;
    renderizador.setSize(ancho, alto, false);
    const lienzo = renderizador.getDrawingBufferSize(new THREE.Vector2());
    rio.ajustar(lienzo.x, lienzo.y);
    camara.aspect = ancho / alto;
    // En horizontal no hace falta un ángulo tan abierto.
    camara.fov = camara.aspect < 1 ? 78 : 60;
    camara.updateProjectionMatrix();
    if (!activo) dibujarUnaVez();
  }
  window.addEventListener('resize', ajustarTamano);
  window.addEventListener('orientationchange', () => setTimeout(ajustarTamano, 250));

  // ----- Ciclo de dibujo -----
  alCuadro.add((dt) => rio.avanzar(dt));
  let activo = false;
  let anterior = 0;

  function cuadro(ahora) {
    const dt = Math.min((ahora - anterior) / 1000 || 0, 0.1);
    anterior = ahora;
    for (const fn of alCuadro) fn(dt, ahora / 1000);
    dibujarUnaVez();
    vigilarFluidez(dt);
  }

  // ----- Fluidez -----
  // La fluidez no se negocia: si el celular no alcanza los 40 cuadros por
  // segundo, se baja la calidad del reflejo del río, que es lo más costoso.
  const medida = { cuadros: 0, lentos: 0 };

  function vigilarFluidez(dt) {
    medida.cuadros++;
    // Los primeros cuadros siempre tardan: se están preparando los materiales.
    if (medida.cuadros <= 30) return;
    if (dt > 1 / 40) medida.lentos++;
    if (medida.cuadros < 150) return;
    if (medida.lentos > 60) aligerar();
    medida.cuadros = 30;
    medida.lentos = 0;
  }

  // Primero se sacrifica el reflejo; si no alcanza, la nitidez de la pantalla.
  function aligerar() {
    if (rio.aligerar()) {
      console.info('Sala: reflejo del río más liviano, para mantener la fluidez.');
    } else if (renderizador.getPixelRatio() > 1.5) {
      renderizador.setPixelRatio(1.5);
      ajustarTamano();
      console.info('Sala: pantalla menos nítida, para mantener la fluidez.');
    }
  }

  // Primero la foto del reflejo, vista desde debajo del agua; después la sala.
  function dibujarUnaVez() {
    if (sombrasPendientes) {
      // Las sombras se calculan con todo a la vista, antes de la foto del
      // reflejo, que esconde lo que hay sobre el piso.
      sombrasPendientes = false;
      renderizador.shadowMap.needsUpdate = true;
      renderizador.render(escena, camara);
    }
    rio.reflejar(renderizador, escena, camara);
    renderizador.render(escena, camara);
  }

  function reanudar() {
    if (activo) return;
    activo = true;
    // Por si se montó algo nuevo en la sala desde la última vez.
    sombrasPendientes = true;
    medida.cuadros = 0;
    medida.lentos = 0;
    anterior = performance.now();
    renderizador.setAnimationLoop(cuadro);
    encenderRio();
  }

  // El río de fondo suena solo mientras se recorre la sala.
  function detener() {
    activo = false;
    renderizador.setAnimationLoop(null);
    apagarRio();
  }

  // Con la pestaña oculta no se gasta batería dibujando.
  let pausadoPorOculto = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && activo) {
      pausadoPorOculto = true;
      detener();
    } else if (!document.hidden && pausadoPorOculto) {
      pausadoPorOculto = false;
      reanudar();
    }
  });

  ajustarTamano();

  return {
    escena,
    camara,
    renderizador,
    piso,
    canvas,
    /** Registra una función que corre en cada cuadro: fn(dt, tiempo). */
    enCadaCuadro(fn) {
      alCuadro.add(fn);
      return () => alCuadro.delete(fn);
    },
    dibujarUnaVez,
    /** Se cumple cuando la selva ya está sembrada. */
    lista,
    /** Ese objeto no sale reflejado en el río (lo de adentro de la casa). */
    sinReflejo: rio.sinReflejo,
    reanudar,
    detener,
    get activo() {
      return activo;
    },
  };
}

function agregarLuces(escena) {
  // Luz del cielo desde arriba y rebote cálido desde el piso de madera.
  escena.add(new THREE.HemisphereLight(0xfdf3e0, 0xa37c52, 2.7));

  // El sol de la tarde entra por el costado de río abajo y deja en el piso la
  // sombra de los postes, las barandas y el alero.
  const sol = new THREE.DirectionalLight(0xffcf96, 9);
  sol.position.copy(haciaElSol(SOL.gradosDeLaLuz)).multiplyScalar(30);
  sol.target.position.set(0, 1, 0);
  sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  // La cámara de sombras abarca la casa entera, y nada más.
  Object.assign(sol.shadow.camera, { left: -9, right: 9, top: 6.5, bottom: -6.5, near: 12, far: 48 });
  sol.shadow.bias = -0.0015;
  sol.shadow.normalBias = 0.06;
  escena.add(sol, sol.target);
}

/**
 * Lo que se ve por los costados abiertos: el río, que baja de la cordillera
 * hacia el mar, sus dos orillas de selva, el cielo y el sol de la tarde cayendo
 * río abajo. Devuelve el río y una promesa que se cumple cuando la selva está
 * sembrada.
 */
function agregarAfuera(escena, alCuadro) {
  const nivel = SALA.nivelRio;
  const sol = haciaElSol(SOL.gradosEnElCielo);
  const colorSol = 0xfff3c4;

  escena.add(crearCielo(sol, colorSol));
  escena.add(crearSol(sol));
  // La cordillera queda río arriba, del lado contrario al sol.
  escena.add(crearCordillera({ rumbo: Math.PI * 0.94, nivel }));
  escena.add(crearTerreno(nivel));

  const rio = crearRio({ radio: 170, nivel, sol, colorSol, niebla: escena.fog });
  escena.add(rio.malla);

  const bruma = crearBruma({ nivel, niebla: escena.fog });
  escena.add(bruma.grupo);
  alCuadro.add((dt) => bruma.avanzar(dt));

  const lista = crearSelva({ nivel, sol, colorSol, niebla: escena.fog })
    .then((selva) => {
      escena.add(selva.malla);
      alCuadro.add((dt) => selva.avanzar(dt));
    })
    .catch((error) => {
      // Sin selva el museo se puede recorrer igual.
      console.error('No se pudo sembrar la selva:', error);
    });

  return { rio, lista };
}
