// La casa del museo: una casa de madera del Pacífico, levantada sobre pilotes
// dentro del río. Se arma pieza por pieza, como se construye de verdad: postes
// rollizos, soleras, cerchas, pares y varas, y encima el techo de palma. Abajo,
// barandas con esteras tejidas, la pared de tablas del fondo y, en la entrada,
// la escalera que baja al muelle donde está amarrada la canoa.
//
// Dónde va cada pieza lo dice `js/logica/casa.js`. Aquí se les da forma. Las
// piezas de un mismo material se funden en una sola malla, así que toda la
// casa le cuesta a la tarjeta gráfica menos de veinte dibujos.

import * as THREE from '../../vendor/three/three.module.js';
import {
  COLORES,
  PISO,
  texturasDePiso,
  texturaTejido,
  relieveDeTejido,
  texturasDePaja,
  texturaDeFleco,
  texturasDeTronco,
  texturasDeViga,
  texturasDePared,
  texturaDePilote,
  texturaDeSombra,
} from './texturas.js';
import { SALA, TECHO, BARANDA, PARED, armazon, alturaDelTecho } from '../logica/casa.js';

const PALETA_CALIDA = [COLORES.crema, COLORES.chonta, COLORES.terracota, COLORES.chontaduro, COLORES.chonta];
const PALETA_RIO = [COLORES.chonta, COLORES.rio, COLORES.crema, COLORES.chontaduro, COLORES.terracota];
const PALETA_TAPIZ = [COLORES.crema, COLORES.rio, COLORES.terracota, COLORES.chontaduro, '#14553a'];

/** Cuánto mide en la sala una baldosa de cada textura, en metros. */
const BALDOSA = { tejido: 0.52, viga: 1.6, tabla: 0.18, paja: 1.6, fleco: 1.4 };

function materiales() {
  const lambert = (opciones) => new THREE.MeshLambertMaterial(opciones);
  const relieve = relieveDeTejido();
  return {
    piso: new THREE.MeshStandardMaterial({ ...texturasDePiso(), roughness: 1, metalness: 0 }),
    tronco: lambert(texturasDeTronco()),
    viga: lambert(texturasDeViga()),
    pared: lambert(texturasDePared()),
    paja: lambert({ ...texturasDePaja(), side: THREE.DoubleSide, vertexColors: true }),
    fleco: lambert({ map: texturaDeFleco(), alphaTest: 0.5, side: THREE.DoubleSide }),
    tejidoCalido: lambert({ map: texturaTejido(PALETA_CALIDA), normalMap: relieve }),
    tejidoRio: lambert({ map: texturaTejido(PALETA_RIO), normalMap: relieve }),
    tapiz: lambert({ map: texturaTejido(PALETA_TAPIZ), normalMap: relieve }),
    pilote: lambert({ map: texturaDePilote() }),
    amarre: lambert({ color: 0xa98548 }),
    sombra: new THREE.MeshBasicMaterial({ map: texturaDeSombra(), transparent: true, depthWrite: false }),
  };
}

// ---------- Armar piezas ----------

function escalarUV(geo, enU, enV) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * enU, uv.getY(i) * enV);
  return geo;
}

/** Funde varias geometrías en una. Todas traen posición, normal y uv. */
function unir(geometrias) {
  let vertices = 0;
  let indices = 0;
  for (const g of geometrias) {
    vertices += g.attributes.position.count;
    indices += g.index ? g.index.count : g.attributes.position.count;
  }
  const posicion = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const indice = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);

  let v = 0;
  let k = 0;
  for (const g of geometrias) {
    const cuantos = g.attributes.position.count;
    posicion.set(g.attributes.position.array, v * 3);
    normal.set(g.attributes.normal.array, v * 3);
    uv.set(g.attributes.uv.array, v * 2);
    if (g.index) for (let i = 0; i < g.index.count; i++) indice[k++] = g.index.array[i] + v;
    else for (let i = 0; i < cuantos; i++) indice[k++] = v + i;
    v += cuantos;
    g.dispose();
  }

  const unida = new THREE.BufferGeometry();
  unida.setAttribute('position', new THREE.BufferAttribute(posicion, 3));
  unida.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  unida.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  unida.setIndex(new THREE.BufferAttribute(indice, 1));
  return unida;
}

/**
 * El taller: recibe piezas sueltas, cada una con su material y su lugar, y al
 * final entrega una malla por material.
 */
function crearTaller() {
  const porMaterial = new Map();
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const uno = new THREE.Vector3(1, 1, 1);
  const lugar = new THREE.Vector3();
  const arriba = new THREE.Vector3(0, 1, 0);
  const rumbo = new THREE.Vector3();

  function guardar(material, geo) {
    if (!porMaterial.has(material)) porMaterial.set(material, []);
    porMaterial.get(material).push(geo);
  }

  const taller = {
    /** Pone una pieza en (x, y, z), girada. */
    poner(material, geo, x, y, z, rx = 0, ry = 0, rz = 0) {
      geo.applyMatrix4(matriz.compose(lugar.set(x, y, z), giro.setFromEuler(euler.set(rx, ry, rz)), uno));
      guardar(material, geo);
    },

    /** Caja con la veta a lo largo. `eje` dice hacia dónde va el largo: 'x', 'y' o 'z'. */
    viga(material, largo, alto, fondo, x, y, z, eje = 'x') {
      const geo = escalarUV(new THREE.BoxGeometry(largo, alto, fondo), largo / BALDOSA.viga, 0.4);
      taller.poner(material, geo, x, y, z, 0, eje === 'z' ? Math.PI / 2 : 0, eje === 'y' ? Math.PI / 2 : 0);
    },

    /** Palo rollizo de un punto a otro. */
    palo(material, ax, ay, az, bx, by, bz, radio, lados = 8) {
      rumbo.set(bx - ax, by - ay, bz - az);
      const largo = rumbo.length();
      const geo = escalarUV(new THREE.CylinderGeometry(radio, radio, largo, lados), 1, largo / 1.4);
      geo.applyMatrix4(
        matriz.compose(lugar.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), giro.setFromUnitVectors(arriba, rumbo.normalize()), uno)
      );
      guardar(material, geo);
    },

    /** Una malla por material, ya con sombras. */
    mallas(mat) {
      const lista = [];
      for (const [material, geos] of porMaterial) {
        const malla = new THREE.Mesh(unir(geos), mat[material]);
        malla.name = material;
        malla.castShadow = true;
        malla.receiveShadow = true;
        lista.push(malla);
      }
      return lista;
    },
  };
  return taller;
}

// ---------- La casa ----------

/**
 * Construye la casa y la agrega a la escena. Devuelve:
 *  - piso: la malla del piso.
 *  - avanzar(dt, tiempo): mece la canoa en el agua.
 */
export function construirCasa(escena) {
  const { ancho, fondo, altoAlero, altoCumbrera, nivelRio } = SALA;
  const mitadAncho = ancho / 2;
  const mitadFondo = fondo / 2;
  const plano = armazon(SALA);
  const mat = materiales();
  const taller = crearTaller();
  const casa = new THREE.Group();
  casa.name = 'casa';
  escena.add(casa);

  // ----- Piso -----
  const anchoBaldosa = PISO.tablas * BALDOSA.tabla;
  const piso = new THREE.Mesh(
    escalarUV(new THREE.PlaneGeometry(ancho, fondo), ancho / anchoBaldosa, fondo / (anchoBaldosa * PISO.estirado)),
    mat.piso
  );
  piso.rotation.x = -Math.PI / 2;
  piso.name = 'piso';
  piso.receiveShadow = true;
  casa.add(piso);

  // El entramado que carga el piso: vigas de borde y, debajo, las soleras.
  taller.viga('viga', ancho + 0.36, 0.2, 0.16, 0, -0.1, -mitadFondo - 0.1);
  taller.viga('viga', ancho + 0.36, 0.2, 0.16, 0, -0.1, mitadFondo + 0.1);
  for (const lado of [-1, 1]) taller.viga('viga', fondo + 0.36, 0.2, 0.16, lado * (mitadAncho + 0.1), -0.1, 0, 'z');
  for (const z of plano.filas) taller.viga('viga', ancho, 0.22, 0.14, 0, -0.3, z);
  // Por debajo, el piso visto desde el agua.
  taller.poner('pared', escalarUV(new THREE.PlaneGeometry(ancho, fondo), ancho / 0.72, 3), 0, -0.02, 0, Math.PI / 2);

  // ----- Postes, pilotes y riostras -----
  const altoPoste = altoAlero - 0.27;
  for (const p of plano.postes) {
    taller.poner('tronco', escalarUV(new THREE.CylinderGeometry(0.1, 0.12, altoPoste, 14), 1.5, altoPoste / 1.4), p.x, altoPoste / 2, p.z, 0, p.z * 1.7);
    // Amarres de bejuco: bajo la solera y donde llega el pasamanos.
    taller.poner('amarre', new THREE.CylinderGeometry(0.118, 0.118, 0.09, 12), p.x, altoPoste - 0.1, p.z);
    taller.poner('amarre', new THREE.CylinderGeometry(0.126, 0.126, 0.06, 12), p.x, BARANDA.alto - 0.04, p.z);
  }
  const altoPilote = -nivelRio - 0.2;
  const pilote = (x, z, radio = 0.13) => {
    taller.poner('pilote', new THREE.CylinderGeometry(radio, radio + 0.015, altoPilote, 10), x, nivelRio + altoPilote / 2, z);
  };
  for (const z of plano.filas) {
    for (const x of [-mitadAncho, 0, mitadAncho]) pilote(x, z);
  }
  // Riostras en cruz entre pilote y pilote, a los lados.
  for (const x of [-mitadAncho, mitadAncho]) {
    for (let i = 0; i < plano.filas.length - 1; i++) {
      const [z0, z1] = [plano.filas[i], plano.filas[i + 1]];
      taller.palo('pilote', x, nivelRio + 0.25, z0, x, -0.45, z1, 0.04, 6);
      taller.palo('pilote', x, -0.45, z0, x, nivelRio + 0.25, z1, 0.04, 6);
    }
  }

  // ----- Soleras y cerchas -----
  const ySolera = altoAlero - 0.2;
  for (const lado of [-1, 1]) taller.viga('viga', fondo + 0.5, 0.14, 0.17, lado * mitadAncho, ySolera, 0, 'z');
  for (const z of plano.filas) {
    // Tirante de lado a lado, pendolón al centro y dos jabalcones.
    taller.viga('viga', ancho + 0.5, 0.17, 0.13, 0, ySolera - 0.02, z);
    const pie = ySolera + 0.07;
    const cima = altoCumbrera - 0.2;
    taller.viga('viga', cima - pie, 0.11, 0.11, 0, (pie + cima) / 2, z, 'y');
    for (const lado of [-1, 1]) {
      taller.palo('tronco', 0, pie + 0.1, z, lado * 1.9, alturaDelTecho(1.9) - 0.13, z, 0.04);
    }
  }

  // ----- Techo: cumbrera, pares y varas -----
  const medio = mitadAncho + TECHO.vuelo;
  const largo = mitadFondo + TECHO.voladizo;
  const altoBorde = alturaDelTecho(medio);
  taller.palo('tronco', 0, altoCumbrera - 0.14, -largo + 0.04, 0, altoCumbrera - 0.14, largo - 0.04, 0.065, 10);
  for (const z of plano.pares) {
    // Los pares que caen sobre una cercha son más gruesos.
    const enCercha = plano.filas.some((fila) => Math.abs(fila - z) < 0.3);
    const radio = enCercha ? 0.05 : 0.036;
    for (const lado of [-1, 1]) {
      taller.palo('tronco', lado * 0.05, alturaDelTecho(0.05) - 0.09, z, lado * (medio - 0.03), alturaDelTecho(medio - 0.03) - 0.09, z, radio);
    }
  }
  for (const c of plano.correas) {
    for (const lado of [-1, 1]) {
      taller.palo('tronco', lado * c.x, c.y - 0.024, -largo + 0.02, lado * c.x, c.y - 0.024, largo - 0.02, 0.022, 6);
    }
  }
  casa.add(techoDePalma(mat, medio, largo, altoBorde));
  for (const fleco of flecos(mat, medio, largo, altoBorde)) casa.add(fleco);

  // ----- Barandas con esteras tejidas -----
  for (const tramo of plano.barandas) {
    const enElFrente = tramo.desde.z === tramo.hasta.z;
    baranda(taller, tramo, { cenefa: !enElFrente });
  }
  // Los dos postes cortos que enmarcan la puerta.
  for (const x of [plano.puerta.x0, plano.puerta.x1]) {
    taller.poner('tronco', escalarUV(new THREE.CylinderGeometry(0.075, 0.085, 1.12, 12), 1.2, 0.8), x, 0.56, plano.puerta.z);
    taller.poner('amarre', new THREE.CylinderGeometry(0.09, 0.09, 0.05, 12), x, BARANDA.alto - 0.04, plano.puerta.z);
  }

  // ----- Pared de tablas del fondo, con su tapiz -----
  const zPared = -mitadFondo;
  taller.poner('pared', escalarUV(new THREE.BoxGeometry(ancho - 0.2, PARED.alto, 0.05), (ancho - 0.2) / 0.72, 1), 0, PARED.alto / 2, zPared);
  taller.viga('viga', ancho + 0.3, 0.1, 0.16, 0, PARED.alto + 0.05, zPared);
  taller.viga('viga', ancho - 0.2, 0.12, 0.09, 0, 0.06, zPared + 0.05);
  const tapiz = { ancho: 6.2, alto: 1.56, y: 1.26 };
  taller.poner(
    'tapiz',
    escalarUV(new THREE.BoxGeometry(tapiz.ancho, tapiz.alto, 0.02), tapiz.ancho / 0.78, tapiz.alto / 0.78),
    0,
    tapiz.y,
    zPared + 0.075
  );
  // Cuelga de una vara, amarrado con lazos, y abajo lo tensa otra.
  for (const dy of [tapiz.alto / 2 + 0.05, -tapiz.alto / 2 - 0.03]) {
    taller.palo('tronco', -tapiz.ancho / 2 - 0.14, tapiz.y + dy, zPared + 0.09, tapiz.ancho / 2 + 0.14, tapiz.y + dy, zPared + 0.09, 0.026);
  }
  for (let x = -tapiz.ancho / 2 + 0.2; x <= tapiz.ancho / 2 - 0.19; x += (tapiz.ancho - 0.4) / 8) {
    taller.poner('amarre', new THREE.CylinderGeometry(0.036, 0.036, 0.04, 8), x, tapiz.y + tapiz.alto / 2 + 0.05, zPared + 0.09, 0, 0, Math.PI / 2);
  }

  // ----- Escalera y muelle -----
  const { muelle, escalera } = plano;
  for (const p of escalera) taller.viga('viga', 1.7, 0.045, 0.27, 0, p.y, p.z);
  for (const x of [-0.8, 0.8]) {
    const zancaLargo = Math.hypot(muelle.z0 + 0.1 - mitadFondo, muelle.y);
    const geo = escalarUV(new THREE.BoxGeometry(0.06, zancaLargo, 0.2), 0.4, zancaLargo / BALDOSA.viga);
    const inclinada = Math.atan2(muelle.z0 + 0.1 - mitadFondo, -muelle.y);
    taller.poner('viga', geo, x, muelle.y / 2 - 0.1, (mitadFondo + muelle.z0 + 0.1) / 2, -inclinada);
  }
  const anchoMuelle = muelle.x1 - muelle.x0;
  const largoMuelle = muelle.z1 - muelle.z0;
  taller.poner(
    'pared',
    escalarUV(new THREE.BoxGeometry(anchoMuelle, 0.06, largoMuelle), anchoMuelle / 0.72, 1),
    (muelle.x0 + muelle.x1) / 2,
    muelle.y - 0.03,
    (muelle.z0 + muelle.z1) / 2
  );
  for (const x of [muelle.x0 + 0.08, muelle.x1 - 0.08]) {
    taller.viga('viga', largoMuelle, 0.14, 0.1, x, muelle.y - 0.13, (muelle.z0 + muelle.z1) / 2, 'z');
    for (const [z, sobra] of [[muelle.z0 + 0.15, 0], [(muelle.z0 + muelle.z1) / 2, 0], [muelle.z1 - 0.12, 1.05]]) {
      // Los dos pilotes de la punta suben más: ahí se amarran las canoas.
      const alto = muelle.y - nivelRio + sobra;
      taller.poner('pilote', new THREE.CylinderGeometry(0.075, 0.09, alto, 10), x, nivelRio + alto / 2, z);
    }
  }

  for (const malla of taller.mallas(mat)) casa.add(malla);

  // ----- Sombras de rincón: donde el piso llega a las barandas y a la pared -----
  const sombraDeRincon = (largoTramo, x, z, giro) => {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(largoTramo, 0.7), mat.sombra);
    s.rotation.set(-Math.PI / 2, 0, giro);
    s.position.set(x, 0.008, z);
    casa.add(s);
  };
  sombraDeRincon(ancho, 0, -mitadFondo + 0.35, 0);
  sombraDeRincon(fondo, -mitadAncho + 0.35, 0, Math.PI / 2);
  sombraDeRincon(fondo, mitadAncho - 0.35, 0, -Math.PI / 2);

  // ----- La canoa -----
  const canoa = crearCanoa(mat);
  const amarradero = { x: muelle.x1 - 0.08, y: muelle.y + 0.7, z: muelle.z1 - 0.12 };
  canoa.position.set(plano.canoa.x, nivelRio + 0.13, plano.canoa.z);
  canoa.rotation.y = plano.canoa.rumbo;
  casa.add(canoa);
  // El lazo que la amarra al muelle.
  const lazo = crearTaller();
  lazo.palo('amarre', amarradero.x, amarradero.y, amarradero.z, plano.canoa.x + 1.7, nivelRio + 0.32, plano.canoa.z, 0.012, 5);
  for (const malla of lazo.mallas(mat)) casa.add(malla);

  return {
    piso,
    avanzar(dt, tiempo) {
      // La canoa se mece con el agua.
      canoa.position.y = nivelRio + 0.13 + Math.sin(tiempo * 0.9) * 0.018;
      canoa.rotation.z = Math.sin(tiempo * 0.7) * 0.04;
      canoa.rotation.x = Math.sin(tiempo * 0.5 + 1) * 0.012;
    },
  };
}

/**
 * Un tramo de baranda entre dos postes: zócalo, pasamanos, parales y, entre
 * ellos, una estera tejida. Con `cenefa`, lleva arriba, bajo la solera, una
 * cenefa tejida del color del río.
 */
function baranda(taller, { desde, hasta }, { cenefa }) {
  const largo = Math.hypot(hasta.x - desde.x, hasta.z - desde.z);
  const giro = -Math.atan2(hasta.z - desde.z, hasta.x - desde.x);
  const cx = (desde.x + hasta.x) / 2;
  const cz = (desde.z + hasta.z) / 2;
  // De la medida a lo largo del tramo a su lugar en la sala.
  const en = (a) => [cx + a * Math.cos(giro), cz - a * Math.sin(giro)];
  const libre = largo - 0.22;

  const caja = (material, geo, a, y) => {
    const [x, z] = en(a);
    taller.poner(material, geo, x, y, z, 0, giro);
  };
  const vigaA = (ancho, alto, grueso, y) => caja('viga', escalarUV(new THREE.BoxGeometry(ancho, alto, grueso), ancho / BALDOSA.viga, 0.4), 0, y);

  vigaA(libre, 0.07, 0.08, 0.1);
  vigaA(libre, 0.06, 0.15, BARANDA.alto - 0.03);
  vigaA(libre, 0.035, 0.06, BARANDA.alto - 0.1);

  const altoEstera = BARANDA.alto - 0.26;
  caja(
    'tejidoCalido',
    escalarUV(new THREE.BoxGeometry(libre - 0.08, altoEstera, 0.022), (libre - 0.08) / BALDOSA.tejido, altoEstera / BALDOSA.tejido),
    0,
    0.135 + altoEstera / 2
  );
  // Parales: en las puntas y cada metro, más o menos.
  const vanos = Math.max(1, Math.round(libre / 1.0));
  for (let i = 0; i <= vanos; i++) {
    const a = -libre / 2 + 0.025 + ((libre - 0.05) / vanos) * i;
    caja('viga', escalarUV(new THREE.BoxGeometry(0.045, altoEstera + 0.02, 0.055), 0.1, 0.5), a, 0.135 + altoEstera / 2);
  }

  if (!cenefa) return;
  const altoCenefa = 0.4;
  const yCenefa = SALA.altoAlero - 0.27 - 0.06 - altoCenefa / 2;
  caja(
    'tejidoRio',
    escalarUV(new THREE.BoxGeometry(libre - 0.04, altoCenefa, 0.02), (libre - 0.04) / BALDOSA.tejido, altoCenefa / BALDOSA.tejido),
    0,
    yCenefa
  );
  vigaA(libre, 0.04, 0.05, yCenefa - altoCenefa / 2 - 0.02);
  vigaA(libre, 0.04, 0.05, yCenefa + altoCenefa / 2 + 0.02);
}

/**
 * Las dos aguas del techo de palma, vistas desde adentro. Hacia la cumbrera
 * llega menos luz, así que se oscurece.
 */
function techoDePalma(mat, medio, largo, altoBorde) {
  const largoPendiente = Math.hypot(medio, SALA.altoCumbrera - altoBorde);
  const posiciones = [];
  const colores = [];
  const uvs = [];
  const indices = [];
  // Las hileras de palma caen justo sobre las varas: una cada cuarto de baldosa.
  const vArriba = 4;
  const vAbajo = vArriba - largoPendiente / BALDOSA.paja;
  const uLargo = (largo * 2) / BALDOSA.paja;
  for (const lado of [-1, 1]) {
    const base = posiciones.length / 3;
    posiciones.push(0, SALA.altoCumbrera, -largo, 0, SALA.altoCumbrera, largo, lado * medio, altoBorde, largo, lado * medio, altoBorde, -largo);
    colores.push(0.62, 0.6, 0.58, 0.62, 0.6, 0.58, 1, 1, 1, 1, 1, 1);
    uvs.push(0, vArriba, uLargo, vArriba, uLargo, vAbajo, 0, vAbajo);
    indices.push(...(lado === 1 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]).map((i) => base + i));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const techo = new THREE.Mesh(geo, mat.paja);
  techo.name = 'techo';
  techo.castShadow = true;
  techo.receiveShadow = true;
  return techo;
}

/** El fleco de palma que cuelga de los aleros y de los bordes de las puntas. */
function flecos(mat, medio, largo, altoBorde) {
  const alto = 0.46;
  const posiciones = [];
  const uvs = [];
  const indices = [];
  // Una tira que cuelga de la línea que va de a hasta b.
  const tira = (ax, ay, az, bx, by, bz) => {
    const base = posiciones.length / 3;
    const reps = Math.hypot(bx - ax, by - ay, bz - az) / BALDOSA.fleco;
    posiciones.push(ax, ay + 0.07, az, bx, by + 0.07, bz, bx, by + 0.07 - alto, bz, ax, ay + 0.07 - alto, az);
    uvs.push(0, 1, reps, 1, reps, 0, 0, 0);
    indices.push(base, base + 1, base + 2, base, base + 2, base + 3);
  };
  for (const lado of [-1, 1]) {
    tira(lado * medio, altoBorde, -largo, lado * medio, altoBorde, largo);
    for (const z of [-largo, largo]) tira(0, SALA.altoCumbrera, z, lado * medio, altoBorde, z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const fleco = new THREE.Mesh(geo, mat.fleco);
  fleco.name = 'fleco';
  fleco.castShadow = true;
  return [fleco];
}

/**
 * Una canoa de un solo tronco (un potrillo), con sus bancas y su canalete. Va
 * a lo largo de z, con el fondo un poco bajo el origen.
 */
function crearCanoa(mat) {
  const largo = 4.4;
  const cuadernas = 18;
  const puntos = 8;
  const posiciones = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= cuadernas; i++) {
    const t = (i / cuadernas) * 2 - 1;
    // Ancha al centro y afilada en las puntas, que además se levantan.
    const manga = 0.34 * (1 - Math.abs(t) ** 2.4) ** 0.7;
    const puntal = 0.27 * (1 - Math.abs(t) ** 3.2) ** 0.5;
    const arrufo = 0.13 * t * t;
    for (let j = 0; j <= puntos; j++) {
      const a = (j / puntos) * Math.PI;
      posiciones.push(-manga * Math.cos(a), arrufo + 0.15 - puntal * Math.sin(a) ** 0.75, (t * largo) / 2);
      uvs.push(j / puntos, (i / cuadernas) * 2.5);
    }
  }
  for (let i = 0; i < cuadernas; i++) {
    for (let j = 0; j < puntos; j++) {
      const a = i * (puntos + 1) + j;
      const b = a + puntos + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();

  const canoa = new THREE.Group();
  canoa.name = 'canoa';
  const madera = new THREE.MeshLambertMaterial({ map: mat.tronco.map, color: 0xb9a184, side: THREE.DoubleSide });
  canoa.add(new THREE.Mesh(geo, madera));

  const piezas = crearTaller();
  for (const z of [-0.85, 0.75]) piezas.viga('viga', 0.56, 0.03, 0.17, 0, 0.1, z);
  // El canalete, recostado sobre las bancas.
  piezas.palo('tronco', 0.1, 0.13, -0.95, 0.03, 0.13, 0.35, 0.016, 6);
  piezas.poner('viga', escalarUV(new THREE.BoxGeometry(0.13, 0.014, 0.5), 0.1, 0.3), 0.02, 0.13, 0.6, 0, 0.05);
  for (const malla of piezas.mallas(mat)) canoa.add(malla);
  return canoa;
}
