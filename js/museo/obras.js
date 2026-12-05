// El montaje de cada obra: la pieza modelada por código, su pedestal, su luz y
// un atril con la placa. Cada grupo se construye mirando hacia +z y luego se
// gira hacia el frente que indica el catálogo.

import * as THREE from '../../vendor/three/three.module.js';
import { COLORES, texturaTejido, texturaDePintura } from './texturas.js';
import { OBRAS } from './catalogo.js';
import { alturaDelTecho } from '../logica/casa.js';

const PALETA_CALIDA = [COLORES.crema, COLORES.chonta, COLORES.terracota, COLORES.chontaduro, COLORES.chonta];

function materiales() {
  const lambert = (color) => new THREE.MeshLambertMaterial({ color });
  // Los pedestales son de madera pintada: se les ve la veta y el desgaste.
  const pintura = texturaDePintura();
  const pintado = (color) => new THREE.MeshLambertMaterial({ color, map: pintura });
  return {
    pedestal: pintado(0x14553a),
    remate: pintado(0xf2b01e),
    tablero: pintado(0xefe0bd),
    maderaOscura: lambert(0x3a2416),
    maderaMedia: lambert(0x6b4226),
    chontaA: lambert(0x5a2a17),
    chontaB: lambert(0x71381f),
    guadua: lambert(0xcdb86c),
    guaduaNudo: lambert(0x8f7a3a),
    fibra: lambert(0xd99a2b),
    dardo: lambert(0xe2cc98),
    algodon: lambert(0xfaf6ea),
    caucho: lambert(0x1c1512),
    tejido: new THREE.MeshLambertMaterial({ map: texturaTejido(PALETA_CALIDA, 4, 0.5) }),
    // La pantalla de la lámpara deja pasar la luz del bombillo.
    pantalla: new THREE.MeshLambertMaterial({
      map: texturaTejido(PALETA_CALIDA, 3, 0.5),
      emissive: 0xffb45e,
      emissiveIntensity: 0.55,
      side: THREE.DoubleSide,
    }),
    bombillo: new THREE.MeshBasicMaterial({ color: 0xfff1cf }),
  };
}

function caja(ancho, alto, fondo, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(ancho, alto, fondo), material);
  m.position.set(x, y, z);
  return m;
}

function cilindro(radioArriba, radioAbajo, alto, material, x = 0, y = 0, z = 0, lados = 14) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(radioArriba, radioAbajo, alto, lados), material);
  m.position.set(x, y, z);
  return m;
}

function esfera(radio, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(radio, 12, 10), material);
  m.position.set(x, y, z);
  return m;
}

// ---------- Las piezas ----------

/** Un dardo de palma con su mota de algodón, apuntando hacia arriba. */
function dardo(mat, largo = 0.3) {
  const g = new THREE.Group();
  g.add(cilindro(0.004, 0.005, largo, mat.dardo, 0, 0, 0, 6));
  const punta = new THREE.Mesh(new THREE.ConeGeometry(0.006, 0.05, 6), mat.maderaOscura);
  punta.position.y = largo / 2 + 0.025;
  g.add(punta);
  const mota = esfera(0.02, mat.algodon, 0, -largo / 2 + 0.03, 0);
  mota.scale.set(1, 1.7, 1);
  g.add(mota);
  return g;
}

/** La cerbatana, de pie contra un tablero, con sus dardos y su carcaj. */
function piezaCerbatana(mat) {
  const g = new THREE.Group();
  const altoBase = 0.3;

  g.add(caja(1.0, altoBase, 0.55, mat.pedestal, 0, altoBase / 2, 0));
  g.add(caja(1.04, 0.04, 0.59, mat.remate, 0, altoBase + 0.02, 0));

  // Tablero claro, para que el tubo oscuro se recorte contra él.
  const altoTablero = 2.2;
  g.add(caja(0.66, altoTablero, 0.05, mat.tablero, 0, altoBase + altoTablero / 2, -0.17));
  for (const y of [altoBase + 0.1, altoBase + altoTablero - 0.1]) {
    g.add(caja(0.66, 0.14, 0.012, mat.tejido, 0, y, -0.14));
  }

  // El tubo, de más de dos metros, con sus amarres de fibra y su boquilla.
  const tubo = new THREE.Group();
  const largo = 2.02;
  tubo.add(cilindro(0.02, 0.027, largo, mat.maderaOscura));
  for (let i = 0; i < 7; i++) {
    tubo.add(cilindro(0.031, 0.031, 0.035, mat.fibra, 0, -largo / 2 + 0.22 + i * 0.27));
  }
  tubo.add(cilindro(0.036, 0.03, 0.1, mat.maderaMedia, 0, -largo / 2 + 0.05));
  tubo.position.set(-0.14, altoBase + 0.04 + largo / 2, -0.1);
  tubo.rotation.z = 0.035;
  g.add(tubo);

  // Tres dardos exhibidos.
  [0.1, 0.17, 0.24].forEach((x, i) => {
    const d = dardo(mat);
    d.position.set(x, altoBase + 1.72 - i * 0.05, -0.13);
    g.add(d);
  });

  // El carcaj de guadua, con dardos listos.
  g.add(cilindro(0.05, 0.05, 0.34, mat.guadua, 0.17, altoBase + 1.02, -0.09));
  g.add(cilindro(0.053, 0.053, 0.03, mat.guaduaNudo, 0.17, altoBase + 0.87, -0.09));
  g.add(cilindro(0.053, 0.053, 0.03, mat.fibra, 0.17, altoBase + 1.15, -0.09));
  [[-0.018, 0.01], [0.02, 0.012], [0, -0.02]].forEach(([dx, dz]) => {
    const mota = esfera(0.02, mat.algodon, 0.17 + dx, altoBase + 1.22, -0.09 + dz);
    mota.scale.set(1, 1.6, 1);
    g.add(mota);
  });

  return g;
}

/** La marimba: teclas de chonta de mayor a menor sobre tubos de guadua. */
function piezaMarimba(mat) {
  const g = new THREE.Group();

  g.add(caja(1.75, 0.1, 0.85, mat.pedestal, 0, 0.05, 0));
  g.add(caja(1.79, 0.03, 0.89, mat.remate, 0, 0.105, 0));

  const altoTeclas = 0.97;

  // Burro de madera que la sostiene.
  for (const x of [-0.74, 0.74]) {
    for (const z of [-0.18, 0.18]) {
      g.add(cilindro(0.026, 0.03, altoTeclas - 0.14, mat.maderaMedia, x, 0.12 + (altoTeclas - 0.14) / 2, z, 8));
    }
    g.add(caja(0.05, 0.05, 0.44, mat.maderaMedia, x, altoTeclas - 0.05, 0));
  }
  for (const z of [-0.1, 0.1]) {
    g.add(caja(1.52, 0.035, 0.035, mat.maderaMedia, 0, altoTeclas - 0.03, z));
  }

  // Teclas y resonadores: graves y largos a la izquierda, agudos y cortos a la derecha.
  const teclas = 14;
  const paso = 0.098;
  for (let i = 0; i < teclas; i++) {
    const t = i / (teclas - 1);
    const x = (i - (teclas - 1) / 2) * paso;
    const largoTecla = 0.54 - t * 0.27;
    g.add(caja(0.08, 0.026, largoTecla, i % 2 ? mat.chontaA : mat.chontaB, x, altoTeclas, 0));

    const largoTubo = 0.62 - t * 0.44;
    g.add(cilindro(0.033, 0.033, largoTubo, mat.guadua, x, altoTeclas - 0.05 - largoTubo / 2, 0, 10));
    g.add(cilindro(0.035, 0.035, 0.018, mat.guaduaNudo, x, altoTeclas - 0.05 - largoTubo + 0.02, 0, 10));
  }

  // Los bolillos, descansando sobre las teclas.
  for (const [x, giro] of [[-0.2, 0.5], [0.12, -0.35]]) {
    const bolillo = new THREE.Group();
    const palo = cilindro(0.008, 0.008, 0.36, mat.dardo, 0, 0, 0, 6);
    palo.rotation.z = Math.PI / 2;
    bolillo.add(palo);
    bolillo.add(esfera(0.024, mat.caucho, 0.18, 0, 0));
    bolillo.position.set(x, altoTeclas + 0.035, 0.02);
    bolillo.rotation.y = giro;
    g.add(bolillo);
  }

  return g;
}

/** Un guasá: tubo de guadua con nudos, tapas y las cabezas de sus clavos de chonta. */
function guasa(mat, largo = 0.5, radio = 0.05) {
  const g = new THREE.Group();
  g.add(cilindro(radio, radio, largo, mat.guadua, 0, 0, 0, 16));
  for (const y of [-largo * 0.28, largo * 0.05, largo * 0.33]) {
    g.add(cilindro(radio + 0.004, radio + 0.004, 0.014, mat.guaduaNudo, 0, y, 0, 16));
  }
  for (const y of [-largo / 2, largo / 2]) {
    g.add(cilindro(radio + 0.002, radio + 0.002, 0.02, mat.maderaOscura, 0, y, 0, 16));
  }
  // Los clavos de chonta atraviesan el tubo en espiral; por fuera se ven sus cabezas.
  for (let i = 0; i < 16; i++) {
    const angulo = i * 1.9;
    const y = -largo / 2 + 0.05 + (i / 15) * (largo - 0.1);
    g.add(esfera(0.007, mat.maderaOscura, Math.cos(angulo) * radio, y, Math.sin(angulo) * radio));
  }
  return g;
}

/** Dos guasás sobre una columna: uno acostado en su soporte y otro de pie. */
function piezaGuasa(mat) {
  const g = new THREE.Group();
  const alto = 1.0;

  g.add(caja(0.5, alto, 0.5, mat.pedestal, 0, alto / 2, 0));
  g.add(caja(0.52, 0.16, 0.52, mat.tejido, 0, alto - 0.14, 0));
  g.add(caja(0.58, 0.04, 0.58, mat.remate, 0, alto + 0.02, 0));

  const acostado = guasa(mat);
  acostado.rotation.z = Math.PI / 2;
  acostado.rotation.y = 0.3;
  acostado.position.set(-0.03, alto + 0.17, 0.06);
  g.add(acostado);
  for (const x of [-0.16, 0.1]) {
    const soporte = caja(0.03, 0.09, 0.13, mat.maderaMedia, x, alto + 0.085, 0.06);
    soporte.rotation.y = 0.3;
    g.add(soporte);
  }

  const dePie = guasa(mat, 0.42, 0.043);
  dePie.position.set(0.17, alto + 0.04 + 0.21, -0.14);
  g.add(dePie);

  return g;
}

// zonaToque: ancho, alto y fondo de una caja invisible que cubre todo el
// montaje. Sin ella, piezas delgadas como el guasá o el tubo de la cerbatana
// serían muy difíciles de acertar con el dedo.
const PIEZAS = {
  cerbatana: { crear: piezaCerbatana, atril: 0.64, altoLuz: 2.9, zonaToque: [1.1, 2.6, 1.2] },
  // El atril de la marimba va más bajo y más adelante para no taparle los tubos.
  marimba: { crear: piezaMarimba, atril: 0.95, altoAtril: 0.6, altoLuz: 2.5, zonaToque: [1.8, 1.25, 1.7] },
  guasa: { crear: piezaGuasa, atril: 0.62, altoLuz: 2.5, zonaToque: [0.95, 1.55, 1.2] },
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

/** Atril inclinado con la placa, delante de la pieza, a la altura de la mano. */
function atril(obra, mat, z, anisotropia, centroY = 0.76) {
  const g = new THREE.Group();
  const ancho = 0.95;
  const alto = ancho * (PLACA.alto / PLACA.ancho);

  const placa = new THREE.Mesh(
    new THREE.PlaneGeometry(ancho, alto),
    // Sin luces: el texto se lee igual desde cualquier lado.
    new THREE.MeshBasicMaterial({ map: texturaPlaca(obra, anisotropia) })
  );
  const respaldo = caja(ancho + 0.06, alto + 0.06, 0.03, mat.maderaOscura, 0, 0, -0.018);
  const tabla = new THREE.Group();
  tabla.add(respaldo, placa);
  tabla.rotation.x = -0.9;
  tabla.position.set(0, centroY, z);
  g.add(tabla);

  for (const x of [-0.3, 0.3]) {
    g.add(caja(0.05, centroY - 0.05, 0.05, mat.maderaOscura, x, (centroY - 0.05) / 2, z - 0.06));
  }
  return g;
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
  g.add(cilindro(0.006, 0.006, largoCordon, mat.caucho, 0, 0.2 + largoCordon / 2, 0, 5));
  const pantalla = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.22, 0.24, 24, 1, true), mat.pantalla);
  pantalla.position.y = 0.09;
  g.add(pantalla);
  g.add(cilindro(0.065, 0.065, 0.025, mat.maderaOscura, 0, 0.215, 0, 16));
  const bombillo = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), mat.bombillo);
  bombillo.position.y = 0.03;
  g.add(bombillo);
  return g;
}

// ---------- Montaje ----------

/**
 * Monta todas las obras del catálogo en la sala. Devuelve los grupos que
 * responden al toque y los obstáculos que el visitante no puede pisar.
 */
export function montarObras(museo) {
  const mat = materiales();
  const anisotropia = museo.renderizador.capabilities.getMaxAnisotropy();
  const grupos = [];
  const obstaculos = [];

  for (const obra of OBRAS) {
    const pieza = PIEZAS[obra.id];
    if (!pieza) continue;

    const grupo = new THREE.Group();
    grupo.name = obra.id;
    grupo.userData.obra = obra;
    const montaje = [pieza.crear(mat), atril(obra, mat, pieza.atril, anisotropia, pieza.altoAtril)];
    grupo.add(...montaje);

    const [anchoZona, altoZona, fondoZona] = pieza.zonaToque;
    const zona = caja(anchoZona, altoZona, fondoZona, mat.pedestal, 0, altoZona / 2, fondoZona / 2 - 0.4);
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

    // El sol que entra a la sala les da sombra a las piezas.
    for (const objeto of montaje) {
      objeto.traverse((malla) => {
        if (!malla.isMesh || malla.material.isMeshBasicMaterial) return;
        malla.castShadow = true;
        malla.receiveShadow = true;
      });
    }

    const mancha = sombra(obra.radio * 1.25);
    mancha.position.x = obra.x;
    mancha.position.z = obra.z;
    museo.escena.add(mancha);

    // Desde el agua no se ve lo que hay sobre el piso: no hace falta dibujarlo
    // en el reflejo del río. La luz sí se queda, que alumbra la casa.
    for (const objeto of [...montaje, mancha, colgante]) museo.sinReflejo(objeto);

    grupos.push(grupo);
    obstaculos.push({ x: obra.x, z: obra.z, radio: obra.radio });
  }

  return { grupos, obstaculos };
}
