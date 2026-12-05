// La sala del museo: una casa de madera del Pacífico, sobre pilotes, abierta a
// la selva y al río. Todo se modela por código con formas simples.

import * as THREE from '../../vendor/three/three.module.js';
import {
  COLORES,
  texturaTablas,
  texturaTejido,
  texturaPaja,
  texturaChonta,
} from './texturas.js';
import { crearRio } from './agua.js';
import { crearCielo, crearSol, crearCordillera } from './cielo.js';
import { crearSelva, crearTerreno, crearBruma } from './selva.js';
import { encenderRio, apagarRio } from './ambiente.js';

/** Medidas de la sala en metros. El centro del piso es el origen. */
export const SALA = {
  ancho: 8,
  fondo: 12,
  altoAlero: 3.25,
  altoCumbrera: 4.8,
  altoOjos: 1.6,
  nivelRio: -1.6,
};

/** Punto por donde entra el visitante, mirando hacia el fondo de la sala. */
export const ENTRADA = { x: 0, z: SALA.fondo / 2 - 1.2 };

export function crearEscena(canvas) {
  const renderizador = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderizador.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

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
  const piso = agregarCasa(escena);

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
    if (medida.lentos > 60 && rio.aligerar()) console.info('Sala: reflejo del río más liviano, para mantener la fluidez.');
    medida.cuadros = 30;
    medida.lentos = 0;
  }

  // Primero la foto del reflejo, vista desde debajo del agua; después la sala.
  function dibujarUnaVez() {
    rio.reflejar(renderizador, escena, camara);
    renderizador.render(escena, camara);
  }

  function reanudar() {
    if (activo) return;
    activo = true;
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
  escena.add(new THREE.HemisphereLight(0xfff2d6, 0xa98458, 2.3));

  // Sol bajo y cálido, entrando por un costado.
  const sol = new THREE.DirectionalLight(0xffdca0, 2.1);
  sol.position.set(7, 6, -3);
  escena.add(sol);
}

/**
 * Lo que se ve por los costados abiertos: el río, que baja de la cordillera
 * hacia el mar, sus dos orillas de selva, el cielo y el sol de la tarde cayendo
 * río abajo. Devuelve el río y una promesa que se cumple cuando la selva está
 * sembrada.
 */
function agregarAfuera(escena, alCuadro) {
  const nivel = SALA.nivelRio;
  // El sol está bajo, río abajo: hacia +x y un poco hacia atrás.
  const altura = THREE.MathUtils.degToRad(9);
  const sol = new THREE.Vector3(0.95 * Math.cos(altura), Math.sin(altura), -0.31 * Math.cos(altura)).normalize();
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

/** Piso, pilotes, postes, barandas tejidas y techo de palma. Devuelve el piso. */
function agregarCasa(escena) {
  const { ancho, fondo, altoAlero, altoCumbrera, nivelRio } = SALA;
  const casa = new THREE.Group();
  escena.add(casa);

  const madera = new THREE.MeshLambertMaterial({ map: texturaChonta(1, 2) });
  const maderaLisa = new THREE.MeshLambertMaterial({ color: 0x4b2f1d });

  // ----- Piso -----
  const piso = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho, fondo),
    new THREE.MeshLambertMaterial({ map: texturaTablas(ancho / 2, fondo / 2) })
  );
  piso.rotation.x = -Math.PI / 2;
  piso.name = 'piso';
  casa.add(piso);

  const plataforma = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.5, 0.3, fondo + 0.5), maderaLisa);
  plataforma.position.y = -0.16;
  casa.add(plataforma);

  // ----- Postes y pilotes -----
  const filas = 5;
  const altoPoste = altoAlero - nivelRio;
  const geoPoste = new THREE.CylinderGeometry(0.1, 0.13, altoPoste, 10);
  const zDeFila = (i) => -fondo / 2 + (fondo / (filas - 1)) * i;
  for (let i = 0; i < filas; i++) {
    for (const lado of [-1, 1]) {
      const poste = new THREE.Mesh(geoPoste, madera);
      poste.position.set((lado * ancho) / 2, nivelRio + altoPoste / 2, zDeFila(i));
      casa.add(poste);
    }
    // Viga que amarra cada par de postes.
    const viga = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.4, 0.14, 0.14), maderaLisa);
    viga.position.set(0, altoAlero - 0.05, zDeFila(i));
    casa.add(viga);
  }

  // ----- Barandas tejidas a los lados -----
  const paletaCalida = [COLORES.crema, COLORES.chonta, COLORES.terracota, COLORES.chontaduro, COLORES.chonta];
  const paletaRio = [COLORES.chonta, COLORES.rio, COLORES.crema, COLORES.chontaduro, COLORES.terracota];
  const altoBaranda = 0.8;
  const tejidoLateral = new THREE.MeshLambertMaterial({
    map: texturaTejido(paletaCalida, fondo / altoBaranda, 1),
    side: THREE.DoubleSide,
  });
  const cenefaAlta = new THREE.MeshLambertMaterial({
    map: texturaTejido(paletaRio, fondo / 0.9, 0.5),
    side: THREE.DoubleSide,
  });
  for (const lado of [-1, 1]) {
    const x = (lado * ancho) / 2;

    const panel = new THREE.Mesh(new THREE.PlaneGeometry(fondo, altoBaranda), tejidoLateral);
    panel.rotation.y = (-lado * Math.PI) / 2;
    panel.position.set(x, 0.08 + altoBaranda / 2, 0);
    casa.add(panel);

    const pasamanos = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, fondo), maderaLisa);
    pasamanos.position.set(x, 0.08 + altoBaranda + 0.05, 0);
    casa.add(pasamanos);

    // Cenefa de color bajo el alero.
    const cenefa = new THREE.Mesh(new THREE.PlaneGeometry(fondo, 0.45), cenefaAlta);
    cenefa.rotation.y = (-lado * Math.PI) / 2;
    cenefa.position.set(x, altoAlero - 0.38, 0);
    casa.add(cenefa);
  }

  // ----- Pared tejida del fondo -----
  const altoPared = 2.3;
  const pared = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho, altoPared),
    new THREE.MeshLambertMaterial({
      map: texturaTejido(paletaRio, ancho / 1.15, altoPared / 1.15),
      side: THREE.DoubleSide,
    })
  );
  pared.position.set(0, altoPared / 2, -fondo / 2);
  casa.add(pared);

  const remate = new THREE.Mesh(new THREE.BoxGeometry(ancho + 0.3, 0.12, 0.14), maderaLisa);
  remate.position.set(0, altoPared + 0.06, -fondo / 2);
  casa.add(remate);

  // ----- Techo de palma a dos aguas -----
  const vuelo = 0.95;
  const medio = ancho / 2 + vuelo;
  const largo = fondo / 2 + 0.9;
  // Altura del borde del techo, siguiendo la misma pendiente más allá del poste.
  const pendiente = (altoCumbrera - altoAlero) / (ancho / 2);
  const altoBorde = altoCumbrera - pendiente * medio;
  const paja = new THREE.MeshLambertMaterial({
    map: texturaPaja(fondo / 1.6, 3),
    side: THREE.DoubleSide,
  });
  for (const lado of [-1, 1]) {
    const geo = new THREE.BufferGeometry();
    const vertices = new Float32Array([
      0, altoCumbrera, -largo,
      0, altoCumbrera, largo,
      lado * medio, altoBorde, largo,
      lado * medio, altoBorde, -largo,
    ]);
    geo.setAttribute('position', new THREE.BufferAttribute(vertices, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 1, 1, 1, 1, 0, 0, 0]), 2));
    geo.setIndex(lado === 1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]);
    geo.computeVertexNormals();
    casa.add(new THREE.Mesh(geo, paja));
  }

  const cumbrera = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, largo * 2), maderaLisa);
  cumbrera.position.y = altoCumbrera - 0.1;
  casa.add(cumbrera);

  // Pares del techo: una pareja de palos inclinados sobre cada fila de postes.
  const largoPar = Math.hypot(ancho / 2, altoCumbrera - altoAlero);
  const geoPar = new THREE.CylinderGeometry(0.05, 0.05, largoPar, 6);
  for (let i = 0; i < filas; i++) {
    for (const lado of [-1, 1]) {
      const par = new THREE.Mesh(geoPar, maderaLisa);
      par.position.set((lado * ancho) / 4, (altoAlero + altoCumbrera) / 2 - 0.08, zDeFila(i));
      par.rotation.z = lado * Math.atan2(ancho / 2, altoCumbrera - altoAlero);
      casa.add(par);
    }
  }

  return piso;
}
