// El viaje en potrillo, en el mundo 3D del museo: la canoa vista desde quien
// va sentado en ella, el canalete que entra al agua con cada palada, las
// palizadas atravesadas en el río y el muelle embanderado de llegada.
//
// Todo va sobre el río y la selva que ya existen: aquí solo se agrega lo del
// viaje y se lleva la cámara de la sala a la canoa. Por dónde va la canoa lo
// decide `js/logica/remo.js`.

import * as THREE from '../../vendor/three/three.module.js';
import { COLORES, texturasDeTronco, texturasDeViga } from './texturas.js';
import { unir, escalarUV } from './taller.js';
import { POTRILLO, cascoDeCanoa, bordaDeCanoa, partesDeCanalete } from './canoa.js';
import { SALA } from '../logica/casa.js';
import { azarCon } from '../logica/paisaje.js';
import { proa, sembrarPalizadas, muelleDeLlegada } from '../logica/remo.js';

const NIVEL = SALA.nivelRio;
// El casco flota un poco alto: así el agua del río no se le mete por dentro.
const FLOTA = 0.14;
// Dónde van los ojos de quien rema, medidos desde el centro de la canoa.
const OJOS = { atras: 0.95, alto: 0.6, mirada: -0.2 };
const MS_PALADA = 620;
const LARGO_CANALETE = 1.5;

const suave = (t) => t * t * (3 - 2 * t);
const entre = (desde, hasta, v) => suave(Math.min(Math.max((v - desde) / (hasta - desde), 0), 1));

function crearBarca(mat) {
  const barca = new THREE.Group();
  barca.name = 'potrillo';
  barca.rotation.order = 'YXZ';

  const casco = new THREE.Mesh(cascoDeCanoa(POTRILLO, { cuadernas: 22, puntos: 9 }), mat.casco);
  barca.add(casco);

  const piezas = [];
  for (const lado of [-1, 1]) {
    const curva = new THREE.CatmullRomCurve3(bordaDeCanoa(lado, POTRILLO, 16).map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    piezas.push(escalarUV(new THREE.TubeGeometry(curva, 28, 0.017, 5), 6, 1));
  }
  // Las bancas: la de adelante, a la vista, y la de quien rema.
  for (const z of [-0.75, 0.85]) {
    const banca = escalarUV(new THREE.BoxGeometry(0.58, 0.03, 0.17), 0.4, 0.2);
    banca.translate(0, 0.085, z);
    piezas.push(banca);
  }
  barca.add(new THREE.Mesh(unir(piezas), mat.madera));

  // El canalete.
  const remo = new THREE.Mesh(unir(partesDeCanalete(LARGO_CANALETE)), mat.canalete);
  barca.add(remo);

  return { barca, remo };
}

function crearPalizadas(mat, palizadas) {
  const azar = azarCon(31);
  const grupo = new THREE.Group();
  grupo.name = 'palizadas';
  const troncos = palizadas.map((p) => {
    const piezas = [];
    const tronco = escalarUV(new THREE.CylinderGeometry(p.radio * 0.82, p.radio, p.largo, 10), 2, p.largo / 1.4);
    tronco.rotateZ(Math.PI / 2);
    piezas.push(tronco);
    // Ramas rotas que asoman: de lejos avisan que ahí hay un palo.
    const ramas = 2 + Math.floor(azar() * 3);
    for (let i = 0; i < ramas; i++) {
      const largo = 0.7 + azar() * 1.1;
      const rama = escalarUV(new THREE.CylinderGeometry(0.025, 0.07, largo, 6), 1, largo / 1.4);
      rama.translate(0, largo / 2, 0);
      rama.rotateZ((azar() - 0.5) * 1.1);
      rama.rotateX((azar() - 0.5) * 1.3);
      rama.translate((azar() - 0.5) * p.largo * 0.8, p.radio * 0.4, 0);
      piezas.push(rama);
    }
    const malla = new THREE.Mesh(unir(piezas), mat.palo);
    // El tronco flota a medias, apuntando hacia donde lo dejó el río.
    malla.position.set(p.x, NIVEL + p.radio * 0.3, p.z);
    malla.rotation.y = -p.giro;
    malla.userData.fase = azar() * Math.PI * 2;
    malla.userData.alto = malla.position.y;
    grupo.add(malla);
    return malla;
  });
  return { grupo, troncos };
}

function crearMuelle(mat, meta) {
  const grupo = new THREE.Group();
  grupo.name = 'muelle-de-llegada';
  const piezas = [];
  const alto = NIVEL + 0.6;
  const largo = meta.raiz.z - meta.z;
  const medioZ = (meta.raiz.z + meta.z) / 2;

  const tablado = escalarUV(new THREE.BoxGeometry(1.9, 0.08, largo), 1.2, largo / 1.6);
  tablado.translate(meta.x, alto, medioZ);
  piezas.push(tablado);
  for (let z = meta.z + 0.2; z < meta.raiz.z; z += 2) {
    for (const lado of [-1, 1]) {
      const pilote = new THREE.CylinderGeometry(0.08, 0.1, 1.6, 8);
      pilote.translate(meta.x + lado * 0.85, alto - 0.75, z);
      piezas.push(pilote);
    }
  }
  // Dos astas en la punta y una más alta, para verla desde lejos.
  const astas = [[-0.85, 3.2], [0.85, 3.2], [0, 5.4]];
  for (const [dx, altura] of astas) {
    const asta = new THREE.CylinderGeometry(0.035, 0.05, altura, 6);
    asta.translate(meta.x + dx, alto + altura / 2, meta.z + (dx === 0 ? 1.2 : 0.15));
    piezas.push(asta);
  }
  grupo.add(new THREE.Mesh(unir(piezas), mat.madera));

  // Banderines de colores: entre las astas y a lo largo del muelle.
  const colores = [COLORES.terracota, COLORES.chontaduro, COLORES.rio, COLORES.crema].map((c) => new THREE.Color(c));
  const posiciones = [];
  const tintes = [];
  let cuenta = 0;
  const banderin = (x, y, z, haciaX, haciaZ) => {
    const color = colores[cuenta++ % colores.length];
    const medio = 0.17;
    posiciones.push(x - haciaX * medio, y, z - haciaZ * medio, x + haciaX * medio, y, z + haciaZ * medio, x, y - 0.42, z);
    for (let k = 0; k < 3; k++) tintes.push(color.r, color.g, color.b);
  };
  const cuerdas = [
    [[meta.x - 0.85, alto + 3.1, meta.z + 0.15], [meta.x + 0.85, alto + 3.1, meta.z + 0.15], 4],
    [[meta.x - 0.85, alto + 3.1, meta.z + 0.15], [meta.x - 0.85, alto + 1.5, meta.raiz.z - 0.5], 12],
    [[meta.x + 0.85, alto + 3.1, meta.z + 0.15], [meta.x + 0.85, alto + 1.5, meta.raiz.z - 0.5], 12],
  ];
  for (const [a, b, cuantos] of cuerdas) {
    const largoCuerda = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1;
    const haciaX = (b[0] - a[0]) / largoCuerda;
    const haciaZ = (b[2] - a[2]) / largoCuerda;
    for (let i = 0; i < cuantos; i++) {
      const s = (i + 0.5) / cuantos;
      // La cuerda cuelga un poco al medio.
      const y = a[1] + (b[1] - a[1]) * s - 0.3 * Math.sin(Math.PI * s);
      banderin(a[0] + (b[0] - a[0]) * s, y, a[2] + (b[2] - a[2]) * s, haciaX, haciaZ);
    }
  }
  // La bandera grande, en lo alto del asta mayor.
  const bx = meta.x;
  const by = alto + 5.3;
  const bz = meta.z + 1.2;
  posiciones.push(bx, by, bz, bx, by - 0.9, bz, bx + 1.5, by - 0.45, bz + 0.3);
  for (let k = 0; k < 3; k++) tintes.push(colores[1].r, colores[1].g, colores[1].b);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(tintes, 3));
  grupo.add(new THREE.Mesh(geo, mat.banderin));
  return grupo;
}

function crearOndas(cuantas = 3) {
  const geo = new THREE.RingGeometry(0.62, 1, 28);
  geo.rotateX(-Math.PI / 2);
  return Array.from({ length: cuantas }, () => {
    const onda = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xeafff6, transparent: true, opacity: 0, depthWrite: false }));
    onda.renderOrder = 3;
    onda.visible = false;
    onda.userData.vida = 0;
    return onda;
  });
}

const preparados = new WeakMap();

/**
 * Prepara el viaje en esa sala (el mundo 3D del museo). Se arma una sola vez;
 * después solo se muestra y se esconde. Devuelve:
 *  - entrar(): pone lo del viaje en el río y guarda dónde estaba el visitante.
 *  - salir(): lo quita y devuelve al visitante a su sitio en la sala.
 *  - palada(lado): mueve el canalete de ese lado (-1 izquierda, 1 derecha).
 *  - golpe(): sacude la canoa, al chocar.
 *  - mostrar(estado, dt, tiempo): pone la canoa y los ojos donde dice la lógica.
 */
export function prepararViaje(sala) {
  if (preparados.has(sala)) return preparados.get(sala);

  const madera = texturasDeViga().map;
  const corteza = texturasDeTronco().map;
  const mat = {
    casco: new THREE.MeshLambertMaterial({ map: madera, color: 0xb39a7c, side: THREE.DoubleSide }),
    madera: new THREE.MeshLambertMaterial({ map: madera, color: 0x9a8062 }),
    canalete: new THREE.MeshLambertMaterial({ map: madera, color: 0xa5683c }),
    palo: new THREE.MeshLambertMaterial({ map: corteza, color: 0x8f8372 }),
    banderin: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  };

  const mundo = new THREE.Group();
  mundo.name = 'viaje-en-potrillo';
  const { barca, remo } = crearBarca(mat);
  const { grupo: palizadas, troncos } = crearPalizadas(mat, sembrarPalizadas());
  const muelle = crearMuelle(mat, muelleDeLlegada());
  const ondas = crearOndas();
  mundo.add(barca, palizadas, muelle, ...ondas);
  // La canoa propia no se refleja: el espejo del agua la vería por debajo.
  sala.sinReflejo(barca);
  for (const onda of ondas) sala.sinReflejo(onda);

  const camara = sala.camara;
  let guardada = null;
  let remando = null;
  let sacudida = 0;
  let balanceo = 0;
  let ondaSiguiente = 0;

  const punta = new THREE.Vector3();
  const mano = new THREE.Vector3();
  const rumboDelPalo = new THREE.Vector3();
  const ARRIBA = new THREE.Vector3(0, 1, 0);
  // En descanso el canalete va atravesado sobre las bordas, a la vista.
  const DESCANSO = { punta: new THREE.Vector3(-0.52, 0.24, -0.95), mano: new THREE.Vector3(0.7, 0.3, -0.55) };

  function ponerCanalete(ahora) {
    let peso = 0;
    let lado = 1;
    let p = 0;
    if (remando) {
      p = (ahora - remando.inicio) / MS_PALADA;
      if (p >= 1) remando = null;
      else {
        lado = remando.lado;
        peso = entre(0, 0.16, p) * (1 - entre(0.8, 1, p));
      }
    }
    // La pala entra al agua adelante, de ese lado, y barre hacia atrás.
    punta.set(lado * 0.62, 0.16 - 0.5 * Math.sin(Math.PI * Math.min(1, p * 1.1)), -1.6 + 1.3 * p);
    mano.set(lado * 0.16, 0.98 - 0.08 * p, 0.3 + 0.3 * p);
    punta.lerpVectors(DESCANSO.punta, punta, peso);
    mano.lerpVectors(DESCANSO.mano, mano, peso);
    remo.position.copy(punta);
    remo.quaternion.setFromUnitVectors(ARRIBA, rumboDelPalo.subVectors(mano, punta).normalize());
  }

  const kit = {
    entrar() {
      guardada = { posicion: camara.position.clone(), giro: camara.rotation.clone() };
      remando = null;
      sacudida = 0;
      balanceo = 0;
      for (const onda of ondas) onda.visible = false;
      sala.escena.add(mundo);
    },

    salir() {
      sala.escena.remove(mundo);
      if (guardada) {
        camara.position.copy(guardada.posicion);
        camara.rotation.copy(guardada.giro);
        guardada = null;
      }
    },

    palada(lado) {
      remando = { lado, inicio: performance.now() };
      balanceo += lado * 0.05;
      // La onda que deja la pala al entrar al agua.
      const onda = ondas[ondaSiguiente++ % ondas.length];
      barca.updateMatrixWorld();
      onda.position.set(lado * 0.66, 0, -1.2).applyMatrix4(barca.matrixWorld);
      onda.position.y = NIVEL + 0.03;
      onda.userData.vida = 1;
      onda.visible = true;
    },

    golpe() {
      sacudida = 1;
    },

    mostrar(estado, dt, tiempo) {
      const adelante = proa(estado.rumbo);
      // La canoa se mece con el agua, se ladea con cada palada y tiembla al chocar.
      balanceo *= Math.exp(-dt / 0.35);
      sacudida *= Math.exp(-dt / 0.3);
      const tiembla = sacudida * Math.sin(tiempo * 38) * 0.035;
      barca.position.set(estado.x, NIVEL + FLOTA + Math.sin(tiempo * 1.1) * 0.012, estado.z);
      barca.rotation.set(Math.sin(tiempo * 0.8 + 1) * 0.01 + tiembla, estado.rumbo, Math.sin(tiempo * 1.3) * 0.016 + balanceo + tiembla);
      ponerCanalete(performance.now());

      // Los ojos van en la banca de atrás, mirando hacia la proa. La cámara no
      // se ladea: el reflejo del río cuenta con eso.
      camara.position.set(
        estado.x - adelante.x * OJOS.atras,
        NIVEL + FLOTA + OJOS.alto + Math.sin(tiempo * 1.1) * 0.012 + Math.abs(tiembla) * 0.4,
        estado.z - adelante.z * OJOS.atras
      );
      camara.rotation.set(OJOS.mirada + tiembla * 0.5, estado.rumbo, 0);

      for (const tronco of troncos) {
        tronco.position.y = tronco.userData.alto + Math.sin(tiempo * 0.9 + tronco.userData.fase) * 0.025;
        tronco.rotation.x = Math.sin(tiempo * 0.6 + tronco.userData.fase) * 0.05;
      }
      for (const onda of ondas) {
        if (!onda.visible) continue;
        onda.userData.vida -= dt * 1.2;
        if (onda.userData.vida <= 0) {
          onda.visible = false;
          continue;
        }
        const crece = 1 - onda.userData.vida;
        onda.scale.setScalar(0.25 + crece * 1.0);
        onda.material.opacity = 0.5 * onda.userData.vida;
      }
    },
  };

  preparados.set(sala, kit);
  return kit;
}
