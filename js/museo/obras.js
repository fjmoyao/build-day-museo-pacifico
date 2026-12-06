// El montaje de cada obra: la pieza en su plinto, su atril con la placa, la
// lámpara que la alumbra y su sombra. Las piezas se modelan en `piezas.js`;
// aquí se les dan sus materiales y se ponen en la sala, cada una mirando hacia
// el frente que indica el catálogo.

import * as THREE from '../../vendor/three/three.module.js';
import { COLORES, texturaTejido, relieveDeTejido, texturaDePintura, texturasDeViga } from './texturas.js';
import {
  texturasDeChonta,
  texturasDeGuadua,
  texturasDeCabuya,
  texturasDeFique,
  texturasDeCera,
  texturaDeBalso,
  texturaDeHoja,
  texturasDeWerregue,
  texturaDeArena,
} from './texturasDePiezas.js';
import { piezaCerbatana, piezaMarimba, piezaGuasa, piezaPotrillo, piezaBatea, piezaWerregue, atril, PLACA as TABLERO } from './piezas.js';
import { crearTaller } from './taller.js';
import { OBRAS } from './catalogo.js';
import { alturaDelTecho } from '../logica/casa.js';

const PALETA_CALIDA = [COLORES.crema, COLORES.chonta, COLORES.terracota, COLORES.chontaduro, COLORES.chonta];
const PALETA_NATURAL = ['#cdb47c', '#8f7044', '#dcc896', '#a88a55', '#6f5632'];

/**
 * Lo que rodea a las piezas, para que lo pulido tenga qué reflejar: el
 * resplandor del río por los costados, la penumbra del techo de palma, la
 * madera del piso y la lámpara encima. Es un cuarto de colores, borroso, que
 * solo se ve en los brillos.
 */
function crearAmbiente(renderizador) {
  try {
    const cuarto = new THREE.Scene();
    const cara = (r, g, b) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, g, b), side: THREE.BackSide });
    // En orden: río abajo (el sol), río arriba, techo, piso, entrada y fondo.
    const caras = [cara(3.2, 2.5, 1.6), cara(0.7, 1.0, 0.85), cara(0.1, 0.075, 0.045), cara(0.42, 0.28, 0.16), cara(0.9, 1.15, 0.9), cara(0.28, 0.2, 0.13)];
    cuarto.add(new THREE.Mesh(new THREE.BoxGeometry(8, 4.5, 12), caras));
    const lampara = new THREE.Mesh(new THREE.SphereGeometry(0.5, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7, 4.2) }));
    lampara.position.set(0, 1.6, 1.2);
    cuarto.add(lampara);

    const generador = new THREE.PMREMGenerator(renderizador);
    const ambiente = generador.fromScene(cuarto, 0.04).texture;
    generador.dispose();
    return ambiente;
  } catch (error) {
    // Sin reflejos las piezas se ven igual de bien, solo menos pulidas.
    console.warn('Las piezas no tendrán reflejos:', error);
    return null;
  }
}

function materiales(renderizador) {
  const ambiente = crearAmbiente(renderizador);
  // Un material con brillo: `pulido` va de 0 (mate) a 1 (espejo).
  const fino = (opciones, pulido, reflejo = 0.5) =>
    new THREE.MeshStandardMaterial({ roughness: 1 - pulido, metalness: 0, envMap: ambiente, envMapIntensity: reflejo, ...opciones });
  const mate = (opciones) => new THREE.MeshLambertMaterial(opciones);
  const relieve = relieveDeTejido();
  const pintura = texturaDePintura();
  const fique = texturasDeFique();

  return {
    // Maderas.
    chonta: fino(texturasDeChonta(), 0.7, 0.9),
    nogal: fino({ ...texturasDeViga(), color: 0xb89a7c }, 0.45),
    laca: fino({ color: 0x14553a, map: pintura }, 0.5, 0.22),
    filete: fino({ color: 0xf2b01e, map: pintura }, 0.5, 0.3),
    balso: fino({ map: texturaDeBalso() }, 0.25, 0.25),
    palma: fino({ color: 0xdcc38e }, 0.4, 0.3),
    clavo: fino({ color: 0x2a1810 }, 0.55, 0.6),
    // Guadua: el color por vértice oscurece los nudos y el hueco.
    guadua: fino({ ...texturasDeGuadua(), vertexColors: true }, 0.66, 0.6),
    pulpa: mate({ color: 0xd9c58e, side: THREE.DoubleSide }),
    cera: fino(texturasDeCera(), 0.7, 0.8),
    // Fibras y telas.
    cabuya: mate(texturasDeCabuya()),
    fique: mate(fique),
    pano: mate({ ...fique, color: 0x4a5a4c }),
    tejido: mate({ map: texturaTejido(PALETA_CALIDA), normalMap: relieve }),
    estera: mate({ map: texturaTejido(PALETA_NATURAL), normalMap: relieve }),
    algodon: mate({ color: 0xfbf7ec }),
    // Lo demás.
    caucho: fino({ color: 0x17130f }, 0.5, 0.5),
    totumo: fino({ color: 0x4a2f1b, side: THREE.DoubleSide }, 0.55, 0.5),
    semilla: fino({ color: 0x1b1210 }, 0.85, 1),
    rana: fino({ color: 0xf6b300 }, 0.8, 0.9),
    ojo: fino({ color: 0x050505 }, 0.92, 1),
    hoja: fino({ map: texturaDeHoja(), side: THREE.DoubleSide }, 0.6, 0.5),
    laton: new THREE.MeshStandardMaterial({ color: 0xc9a253, roughness: 0.32, metalness: 1, envMap: ambiente, envMapIntensity: 1.1 }),
    // El potrillo: el casco es una sola lámina y se ve por dentro y por fuera.
    casco: fino({ ...texturasDeViga(), color: 0xa58a6c, side: THREE.DoubleSide }, 0.3, 0.3),
    canalete: fino({ ...texturasDeViga(), color: 0x8a5a3a }, 0.5, 0.45),
    // La batea, su arena y su oro.
    batea: fino({ ...texturasDeViga(), color: 0x9a6a44 }, 0.5, 0.5),
    arena: mate({ map: texturaDeArena() }),
    piedra: fino({ color: 0x8a867c }, 0.3, 0.3),
    oro: new THREE.MeshStandardMaterial({ color: 0xffc23a, roughness: 0.26, metalness: 1, envMap: ambiente, envMapIntensity: 1.5, emissive: 0x4a2c00 }),
    // Los canastos: cada uno con su dibujo.
    ...werregues(mate),
    fibraCruda: mate({ color: 0xe6d3a3 }),
    fibraAchiote: mate({ color: 0xc9552b }),
    fibraBarro: mate({ color: 0x2c1c14 }),
    // La lámpara.
    cordon: mate({ color: 0x1c1512 }),
    pantalla: mate({ map: texturaTejido(PALETA_CALIDA, 3, 0.5), emissive: 0xffb45e, emissiveIntensity: 0.55, side: THREE.DoubleSide }),
    bombillo: new THREE.MeshBasicMaterial({ color: 0xfff1cf }),
  };
}

/**
 * Los tres tejidos de werregue de la vitrina. Cada uno se teje de abajo hacia
 * arriba (o del centro al borde, en el plato) con franjas de 24 rollos en
 * total: fibra cruda (0), achiote (1) y barro (2).
 */
function werregues(mate) {
  const disenos = {
    werregueA: [
      { tinte: 0, hileras: 2 },
      { tinte: 2, figura: 'rombos', hileras: 6 },
      { tinte: 0, hileras: 1 },
      { tinte: 1, figura: 'escalera', hileras: 5 },
      { tinte: 0, hileras: 1 },
      { tinte: 2, figura: 'dientes', hileras: 4 },
      { tinte: 0, hileras: 1 },
      { tinte: 1, figura: 'rombos', hileras: 4 },
    ],
    werregueB: [
      { tinte: 1, figura: 'dientes', hileras: 4 },
      { tinte: 0, hileras: 1 },
      { tinte: 2, figura: 'escalera', hileras: 6 },
      { tinte: 0, hileras: 1 },
      { tinte: 1, figura: 'rombos', hileras: 6 },
      { tinte: 0, hileras: 1 },
      { tinte: 2, figura: 'dientes', hileras: 4 },
      { tinte: 0, hileras: 1 },
    ],
    werregueC: [
      { tinte: 0, hileras: 2 },
      { tinte: 2, figura: 'dientes', hileras: 4 },
      { tinte: 1, figura: 'rombos', hileras: 6 },
      { tinte: 0, hileras: 1 },
      { tinte: 2, figura: 'escalera', hileras: 6 },
      { tinte: 1, figura: 'dientes', hileras: 4 },
      { tinte: 0, hileras: 1 },
    ],
  };
  const materiales = {};
  Object.entries(disenos).forEach(([nombre, franjas], i) => {
    const { map, normalMap } = texturasDeWerregue(franjas, 83 + i);
    materiales[nombre] = mate({ map, normalMap, side: THREE.DoubleSide });
  });
  return materiales;
}

const PIEZAS = {
  cerbatana: piezaCerbatana,
  marimba: piezaMarimba,
  guasa: piezaGuasa,
  potrillo: piezaPotrillo,
  batea: piezaBatea,
  werregue: piezaWerregue,
};

// ---------- La placa ----------

function partirEnLineas(g, texto, anchoMaximo) {
  const lineas = [];
  let linea = '';
  for (const palabra of texto.split(' ')) {
    const prueba = linea ? `${linea} ${palabra}` : palabra;
    if (g.measureText(prueba).width > anchoMaximo && linea) {
      lineas.push(linea);
      linea = palabra;
    } else {
      linea = prueba;
    }
  }
  if (linea) lineas.push(linea);
  return lineas;
}

const PLACA = { ancho: 1024, alto: 720 };

function texturaPlaca(obra, anisotropia) {
  const c = document.createElement('canvas');
  c.width = PLACA.ancho;
  c.height = PLACA.alto;
  const g = c.getContext('2d');
  const titulos = '"Avenir Next Condensed", "Futura", "Trebuchet MS", sans-serif';
  const texto = '"Avenir Next", "Avenir", "Helvetica Neue", sans-serif';

  g.fillStyle = COLORES.crema;
  g.fillRect(0, 0, c.width, c.height);

  // Cenefa tejida arriba.
  const colores = [COLORES.terracota, COLORES.chontaduro, COLORES.rio];
  g.fillStyle = COLORES.chonta;
  g.fillRect(0, 0, c.width, 46);
  g.lineWidth = 9;
  g.lineJoin = 'miter';
  colores.forEach((color, i) => {
    g.strokeStyle = color;
    g.beginPath();
    for (let x = -20, k = 0; x <= c.width + 20; x += 20, k++) {
      const y = 9 + i * 11 + (k % 2 ? 12 : 0);
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.stroke();
  });
  g.fillStyle = COLORES.chonta;
  g.fillRect(0, 46, c.width, 6);

  const margen = 54;
  let y = 138;

  g.textBaseline = 'alphabetic';
  g.fillStyle = COLORES.terracota;
  g.font = `800 86px ${titulos}`;
  g.fillText(obra.nombre.toUpperCase(), margen, y);

  y += 50;
  g.fillStyle = '#14553a';
  g.font = `700 31px ${titulos}`;
  g.fillText(obra.origen.toUpperCase(), margen, y);

  y += 22;
  g.fillStyle = COLORES.chontaduro;
  g.fillRect(margen, y, 150, 7);

  y += 58;
  g.fillStyle = COLORES.chonta;
  g.font = `500 39px ${texto}`;
  for (const linea of partirEnLineas(g, obra.descripcion, c.width - margen * 2)) {
    g.fillText(linea, margen, y);
    y += 51;
  }

  // Llamado a tocar la pieza.
  g.fillStyle = COLORES.terracota;
  g.fillRect(0, c.height - 76, c.width, 76);
  g.fillStyle = COLORES.crema;
  g.font = `700 35px ${titulos}`;
  g.textAlign = 'center';
  g.fillText(`TOCA LA PIEZA PARA VIVIRLA  ·  ${obra.gesto.toUpperCase()}`, c.width / 2, c.height - 27);
  g.textAlign = 'left';

  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropia;
  return t;
}

/**
 * La placa impresa. Recibe algo de la luz de la sala, para que le caigan el
 * sol y las sombras, pero casi todo su brillo es propio: se lee igual a pleno
 * sol que en la penumbra.
 */
function placa(obra, anisotropia) {
  const impresa = texturaPlaca(obra, anisotropia);
  const malla = new THREE.Mesh(
    new THREE.PlaneGeometry(TABLERO.ancho, TABLERO.alto),
    new THREE.MeshLambertMaterial({ map: impresa, color: 0x666666, emissive: 0xffffff, emissiveMap: impresa, emissiveIntensity: 0.8 })
  );
  malla.receiveShadow = true;
  return malla;
}

// ---------- Sombra falsa ----------

let texturaSombra = null;
function sombra(radio) {
  if (!texturaSombra) {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const g = c.getContext('2d');
    const d = g.createRadialGradient(64, 64, 8, 64, 64, 64);
    d.addColorStop(0, 'rgba(20, 8, 0, 0.55)');
    d.addColorStop(0.6, 'rgba(20, 8, 0, 0.28)');
    d.addColorStop(1, 'rgba(20, 8, 0, 0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 128, 128);
    texturaSombra = new THREE.CanvasTexture(c);
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(radio * 2, radio * 2),
    new THREE.MeshBasicMaterial({ map: texturaSombra, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.012;
  return m;
}

// ---------- Lámpara ----------

/**
 * La lámpara que alumbra cada obra: una pantalla tejida que cuelga del techo
 * por un cordón, con su bombillo. `largoCordon` es lo que hay hasta el techo.
 */
function lampara(mat, largoCordon) {
  const g = new THREE.Group();
  const pieza = (geo, material, y) => {
    const malla = new THREE.Mesh(geo, material);
    malla.position.y = y;
    g.add(malla);
  };
  pieza(new THREE.CylinderGeometry(0.006, 0.006, largoCordon, 5), mat.cordon, 0.2 + largoCordon / 2);
  pieza(new THREE.CylinderGeometry(0.06, 0.22, 0.24, 24, 1, true), mat.pantalla, 0.09);
  pieza(new THREE.TorusGeometry(0.22, 0.006, 6, 28).rotateX(Math.PI / 2), mat.laton, -0.03);
  pieza(new THREE.CylinderGeometry(0.05, 0.066, 0.05, 16), mat.laton, 0.225);
  pieza(new THREE.SphereGeometry(0.05, 14, 10), mat.bombillo, 0.03);
  return g;
}

// ---------- Montaje ----------

/**
 * Monta todas las obras del catálogo en la sala. Devuelve los grupos que
 * responden al toque y los obstáculos que el visitante no puede pisar.
 */
export function montarObras(museo) {
  const mat = materiales(museo.renderizador);
  const anisotropia = museo.renderizador.capabilities.getMaxAnisotropy();
  const grupos = [];
  const obstaculos = [];

  for (const obra of OBRAS) {
    const armar = PIEZAS[obra.id];
    if (!armar) continue;

    const grupo = new THREE.Group();
    grupo.name = obra.id;
    grupo.userData.obra = obra;

    // La pieza y su atril se arman juntos: una malla por material.
    const taller = crearTaller();
    const pieza = armar(taller);
    const altoAtril = pieza.altoAtril ?? 0.76;
    atril(taller, pieza.atril, altoAtril);
    const montaje = new THREE.Group();
    for (const malla of taller.mallas(mat)) montaje.add(malla);

    const impresa = placa(obra, anisotropia);
    impresa.rotation.x = TABLERO.inclinada;
    impresa.position.set(0, altoAtril + 0.017 * Math.cos(TABLERO.inclinada), pieza.atril - 0.017 * Math.sin(TABLERO.inclinada));
    montaje.add(impresa);
    grupo.add(montaje);

    // Una caja invisible que cubre todo el montaje: sin ella, piezas delgadas
    // como el guasá o el tubo de la cerbatana serían difíciles de acertar con
    // el dedo.
    const [anchoZona, altoZona, fondoZona] = pieza.zonaToque;
    const zona = new THREE.Mesh(new THREE.BoxGeometry(anchoZona, altoZona, fondoZona), mat.cordon);
    zona.position.set(0, altoZona / 2, fondoZona / 2 - 0.4);
    zona.visible = false; // No se dibuja, pero el rayo del toque sí la encuentra.
    grupo.add(zona);

    // Luz propia, como el foco de una vitrina.
    const luz = new THREE.PointLight(0xffe4b0, 7, 6.5, 2);
    luz.position.set(0, pieza.altoLuz, 1.0);
    grupo.add(luz);

    grupo.position.set(obra.x, 0, obra.z);
    grupo.rotation.y = Math.atan2(obra.frente.x, obra.frente.z);
    museo.escena.add(grupo);

    // La lámpara cuelga del techo justo donde está esa luz.
    const dondeLuz = luz.getWorldPosition(new THREE.Vector3());
    const colgante = lampara(mat, alturaDelTecho(dondeLuz.x) - dondeLuz.y - 0.22);
    colgante.position.copy(luz.position);
    grupo.add(colgante);

    const mancha = sombra(obra.radio * 1.25);
    mancha.position.x = obra.x;
    mancha.position.z = obra.z;
    museo.escena.add(mancha);

    // Desde el agua no se ve lo que hay sobre el piso: no hace falta dibujarlo
    // en el reflejo del río. La luz sí se queda, que alumbra la casa.
    for (const objeto of [montaje, mancha, colgante]) museo.sinReflejo(objeto);

    grupos.push(grupo);
    obstaculos.push({ x: obra.x, z: obra.z, radio: obra.radio });
  }

  return { grupos, obstaculos };
}
