// La sala del museo: una casa de madera del Pacífico, sobre pilotes, abierta a
// la selva y al río. Todo se modela por código con formas simples.

import * as THREE from '../../vendor/three/three.module.js';
import {
  COLORES,
  texturaTablas,
  texturaTejido,
  texturaPaja,
  texturaChonta,
  texturaCielo,
  texturaSelva,
} from './texturas.js';
import { crearRio } from './agua.js';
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
  escena.fog = new THREE.Fog(COLORES.horizonte, 14, 95);

  // En vertical el campo de visión horizontal es angosto; por eso el ángulo
  // vertical es amplio.
  const camara = new THREE.PerspectiveCamera(78, 1, 0.1, 160);
  camara.rotation.order = 'YXZ';
  camara.position.set(ENTRADA.x, SALA.altoOjos, ENTRADA.z);

  agregarLuces(escena);
  const rio = agregarAfuera(escena);
  const piso = agregarCasa(escena);

  // ----- Tamaño -----
  function ajustarTamano() {
    const ancho = canvas.clientWidth || window.innerWidth;
    const alto = canvas.clientHeight || window.innerHeight;
    renderizador.setSize(ancho, alto, false);
    camara.aspect = ancho / alto;
    // En horizontal no hace falta un ángulo tan abierto.
    camara.fov = camara.aspect < 1 ? 78 : 60;
    camara.updateProjectionMatrix();
    if (!activo) dibujarUnaVez();
  }
  window.addEventListener('resize', ajustarTamano);
  window.addEventListener('orientationchange', () => setTimeout(ajustarTamano, 250));

  // ----- Ciclo de dibujo -----
  const alCuadro = new Set();
  alCuadro.add((dt) => rio.avanzar(dt));
  let activo = false;
  let anterior = 0;

  function cuadro(ahora) {
    const dt = Math.min((ahora - anterior) / 1000 || 0, 0.1);
    anterior = ahora;
    for (const fn of alCuadro) fn(dt, ahora / 1000);
    renderizador.render(escena, camara);
  }

  function dibujarUnaVez() {
    renderizador.render(escena, camara);
  }

  function reanudar() {
    if (activo) return;
    activo = true;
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
 * Lo que se ve por los costados abiertos: cielo, sol, río y selva. Devuelve el
 * río, que hay que hacer avanzar en cada cuadro.
 */
function agregarAfuera(escena) {
  const mapaCielo = texturaCielo();
  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(140, 24, 16),
    new THREE.MeshBasicMaterial({ map: mapaCielo, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  cielo.renderOrder = -2;
  escena.add(cielo);

  const colorSol = 0xfff6d0;
  const sol = new THREE.Mesh(
    new THREE.CircleGeometry(9, 32),
    new THREE.MeshBasicMaterial({ color: colorSol, fog: false, depthWrite: false })
  );
  sol.position.set(70, 22, -95);
  sol.lookAt(0, 0, 0);
  sol.renderOrder = -1;
  escena.add(sol);

  // Dos anillos de selva. La niebla aclara el de atrás y da profundidad.
  const anillos = [
    { radio: 46, alto: 17, color: '#2a7d55', semilla: 5, rep: 7 },
    { radio: 27, alto: 11.5, color: '#14553a', semilla: 9, rep: 5 },
  ];
  for (const a of anillos) {
    a.mapa = texturaSelva(a.color, a.semilla, a.rep);
    const selva = new THREE.Mesh(
      new THREE.CylinderGeometry(a.radio, a.radio, a.alto, 48, 1, true),
      new THREE.MeshBasicMaterial({
        map: a.mapa,
        side: THREE.BackSide,
        transparent: true,
        alphaTest: 0.5,
      })
    );
    selva.position.y = SALA.nivelRio + a.alto / 2 - 0.3;
    selva.rotation.y = a.semilla;
    escena.add(selva);
  }

  // El río refleja el cielo, el sol y los dos anillos de selva.
  const [lejana, cercana] = anillos;
  const rio = crearRio({
    radio: 130,
    nivel: SALA.nivelRio,
    cielo: mapaCielo,
    selvas: [cercana, lejana].map((a) => ({ mapa: a.mapa, radio: a.radio, alto: a.alto, giro: a.semilla, rep: a.rep })),
    sol: sol.position,
    colorSol,
    niebla: escena.fog,
  });
  escena.add(rio.malla);
  return rio;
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
