// Las piezas del museo, modeladas por código con el detalle de una pieza de
// vitrina: la cerbatana con sus dardos y su carcaj, la marimba de chonta con
// cada tecla y cada canuto, los guasás, uno de ellos abierto para ver por
// dentro los clavos y las semillas, el potrillo con su canalete, la batea con
// su arena y su oro, y los canastos de werregue. También sus plintos y sus
// atriles.
//
// Cada función arma su pieza en el taller, mirando hacia +z y con el piso en
// y = 0. `obras.js` las monta en la sala.

import * as THREE from '../../vendor/three/three.module.js';
import { azarCon } from '../logica/paisaje.js';
import { marimbaDeExhibicion } from '../logica/marimba.js';
import { escalarUV } from './taller.js';
import { cascoDeCanoa, bordaDeCanoa, alturaDeBorda, partesDeCanalete } from './canoa.js';

const TAU = Math.PI * 2;

// ---------- Formas ----------

function rectanguloRedondo(ancho, alto, radio) {
  const x = ancho / 2;
  const y = alto / 2;
  const r = Math.min(radio, x, y);
  const f = new THREE.Shape();
  f.moveTo(-x + r, -y);
  f.lineTo(x - r, -y);
  f.quadraticCurveTo(x, -y, x, -y + r);
  f.lineTo(x, y - r);
  f.quadraticCurveTo(x, y, x - r, y);
  f.lineTo(-x + r, y);
  f.quadraticCurveTo(-x, y, -x, y - r);
  f.lineTo(-x, -y + r);
  f.quadraticCurveTo(-x, -y, -x + r, -y);
  return f;
}

/**
 * Un bloque de cantos matados, centrado en el origen: `ancho` en x, `alto` en
 * y, `fondo` en z. Sirve para plintos, tapas, marcos y patas. `baldosa` es
 * cuánto mide la textura, en metros.
 */
function bloque(ancho, alto, fondo, canto = 0.006, baldosa = 0.5) {
  const c = Math.min(canto, ancho / 2.5, alto / 2.5, fondo / 2.5);
  const geo = new THREE.ExtrudeGeometry(rectanguloRedondo(ancho - c * 2, fondo - c * 2, c), {
    depth: alto - c * 2,
    bevelEnabled: true,
    bevelThickness: c,
    bevelSize: c,
    bevelSegments: 2,
    curveSegments: 3,
  });
  // Se extruye hacia z: se acuesta para que el alto quede en y.
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, -(alto - c * 2) / 2, 0);
  return escalarUV(geo, 1 / baldosa, 1 / baldosa);
}

/** Una barra larga de cantos redondeados, a lo largo de z: una tecla, un listón. */
function barra(ancho, alto, largo, canto = 0.004, baldosa = [0.14, 0.34]) {
  const geo = new THREE.ExtrudeGeometry(rectanguloRedondo(ancho - canto * 2, alto - canto * 2, canto), {
    depth: largo - canto * 2,
    bevelEnabled: true,
    bevelThickness: canto,
    bevelSize: canto,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geo.translate(0, 0, -(largo - canto * 2) / 2);
  return escalarUV(geo, 1 / baldosa[0], 1 / baldosa[1]);
}

/**
 * Un canuto de guadua de pie, con la base en el origen: se engrosa en cada
 * nudo, tiene pared y, si está `abierto`, se le ve el hueco por arriba. Los
 * nudos y el hueco van oscurecidos con color por vértice.
 */
function canuto(largo, radio, { nudos = [], abierto = true, lados = 18 } = {}) {
  const perfil = [];
  const colores = [];
  const punto = (r, y, tono) => {
    perfil.push(new THREE.Vector2(Math.max(r, 0.0005), y));
    colores.push(tono);
  };
  const claro = [1, 1, 1];
  const nudoOscuro = [0.5, 0.42, 0.3];

  // La base: el nudo que cierra el canuto por abajo.
  punto(0, 0.002, [0.7, 0.62, 0.48]);
  punto(radio * 0.92, 0, [0.72, 0.64, 0.5]);
  // Alturas del perfil: pocas en el tramo liso y muchas en cada nudo, que es
  // donde cambia la forma.
  const alturas = new Set([0.003, largo - 0.003]);
  for (let y = 0.06; y < largo - 0.03; y += 0.06) alturas.add(y);
  for (const n of nudos) {
    for (const d of [-0.012, -0.007, -0.0035, 0, 0.0035, 0.007, 0.012]) {
      if (n + d > 0.003 && n + d < largo - 0.003) alturas.add(n + d);
    }
  }
  for (const y of [...alturas].sort((a, b) => a - b)) {
    let bulto = 0;
    for (const n of nudos) bulto = Math.max(bulto, Math.exp(-(((y - n) / 0.0055) ** 2)));
    const tono = claro.map((v, k) => v + (nudoOscuro[k] - v) * bulto ** 0.6);
    punto(radio * (1 + 0.075 * bulto), y, tono);
  }
  if (abierto) {
    const dentro = radio * 0.84;
    const hondo = Math.min(largo * 0.75, 0.16);
    punto(radio * 0.97, largo, [0.92, 0.86, 0.68]);
    punto(dentro, largo, [0.8, 0.72, 0.52]);
    punto(dentro, largo - 0.012, [0.34, 0.27, 0.17]);
    punto(dentro, largo - hondo, [0.08, 0.06, 0.04]);
    punto(0, largo - hondo, [0.05, 0.04, 0.03]);
  } else {
    punto(radio * 0.92, largo, [0.72, 0.64, 0.5]);
    punto(0, largo - 0.002, [0.7, 0.62, 0.48]);
  }

  const geo = new THREE.LatheGeometry(perfil, lados);
  const cuantos = geo.attributes.position.count;
  const color = new Float32Array(cuantos * 3);
  const uv = geo.attributes.uv;
  const vueltas = Math.max(1, Math.round((TAU * radio) / 0.16));
  for (let i = 0; i < cuantos; i++) {
    color.set(colores[i % perfil.length], i * 3);
    uv.setXY(i, uv.getX(i) * vueltas, geo.attributes.position.getY(i) / 0.3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(color, 3));
  return geo;
}

/** Un anillo de cuerda alrededor de un tubo de pie. */
function anillo(radio, grosor = 0.003) {
  const geo = new THREE.TorusGeometry(radio, grosor, 5, 22);
  geo.rotateX(Math.PI / 2);
  return escalarUV(geo, Math.max(3, Math.round((TAU * radio) / 0.03)), 1);
}

const cilindro = (radioArriba, radioAbajo, alto, lados = 12) => new THREE.CylinderGeometry(radioArriba, radioAbajo, alto, lados);
const bola = (radio, ancho = 12, alto = 9) => new THREE.SphereGeometry(radio, ancho, alto);
/** Una semilla: tan pequeña que basta una bolita de pocas caras. */
const semilla = (radio) => new THREE.IcosahedronGeometry(radio, 0);

// ---------- Plinto ----------

/**
 * Un plinto de madera lacada, con zócalo y tapa de nogal, un filete amarillo
 * y la cubierta donde descansa la pieza. Devuelve la altura de esa cubierta.
 *  - cubierta: el material sobre el que va la pieza.
 *  - vuelo: cuánto sobresale la tapa a cada lado.
 *  - franja: si lleva una franja tejida bajo la tapa.
 */
function plinto(t, ancho, alto, fondo, { cubierta = 'fique', vuelo = 0.025, franja = false } = {}) {
  const altoZocalo = Math.min(0.05, alto * 0.25);
  const altoTapa = 0.03;
  t.poner('nogal', bloque(ancho + 0.03, altoZocalo, fondo + 0.03, 0.006), 0, altoZocalo / 2, 0);
  const altoCuerpo = alto - altoZocalo - altoTapa - 0.012;
  t.poner('laca', bloque(ancho, altoCuerpo, fondo, 0.01, 0.4), 0, altoZocalo + altoCuerpo / 2, 0);
  t.poner('filete', bloque(ancho + 0.014, 0.012, fondo + 0.014, 0.004), 0, alto - altoTapa - 0.006, 0);
  t.poner('nogal', bloque(ancho + vuelo * 2, altoTapa, fondo + vuelo * 2, 0.008), 0, alto - altoTapa / 2, 0);
  const anchoCubierta = ancho + vuelo * 2 - 0.05;
  const fondoCubierta = fondo + vuelo * 2 - 0.05;
  t.poner(cubierta, escalarUV(new THREE.BoxGeometry(anchoCubierta, 0.005, fondoCubierta), anchoCubierta / 0.22, fondoCubierta / 0.22), 0, alto + 0.002, 0);
  if (franja) {
    const altoFranja = 0.13;
    t.poner(
      'tejido',
      escalarUV(new THREE.BoxGeometry(ancho + 0.006, altoFranja, fondo + 0.006), (ancho + 0.006) / 0.45, altoFranja / 0.45),
      0,
      alto - altoTapa - 0.03 - altoFranja / 2,
      0
    );
  }
  return alto + 0.0045;
}

// ---------- Cerbatana ----------

/** Un dardo de palma, de pie: la punta arriba y la mota de algodón abajo. */
function dardo(t, largo = 0.3) {
  t.poner('palma', cilindro(0.0018, 0.0026, largo, 6), 0, 0, 0);
  // La punta, afilada y oscura: ahí va el veneno.
  t.poner('cera', new THREE.ConeGeometry(0.0034, 0.055, 6), 0, largo / 2 + 0.024, 0);
  const mota = bola(0.016, 10, 8);
  mota.scale(1, 1.9, 1);
  t.poner('algodon', mota, 0, -largo / 2 + 0.036, 0);
  // El hilo que amarra el algodón.
  t.poner('cabuya', cilindro(0.004, 0.004, 0.012, 6), 0, -largo / 2 + 0.07, 0);
}

/** La rana dorada, posada. Mide unos cinco centímetros. */
function rana(t) {
  const parte = (material, radio, [sx, sy, sz], x, y, z) => {
    const geo = bola(radio, 12, 9);
    geo.scale(sx, sy, sz);
    t.poner(material, geo, x, y, z);
  };
  parte('rana', 0.014, [1, 0.72, 1.55], 0, 0.014, -0.004);
  parte('rana', 0.011, [1.05, 0.72, 1], 0, 0.019, 0.017);
  for (const lado of [-1, 1]) {
    // Ojos saltones y negros.
    parte('rana', 0.0048, [1, 1, 1], lado * 0.0075, 0.0262, 0.019);
    parte('ojo', 0.0036, [1, 1, 1], lado * 0.0092, 0.0268, 0.0205);
    // Ancas recogidas y patas delanteras.
    parte('rana', 0.0085, [0.8, 0.62, 1.7], lado * 0.0145, 0.008, -0.012);
    parte('rana', 0.0042, [1, 0.6, 2.3], lado * 0.019, 0.003, -0.002);
    t.tender('rana', cilindro(0.0028, 0.0024, 0.02, 6), lado * 0.0085, 0.014, 0.014, lado * 0.0155, 0.002, 0.022);
    parte('rana', 0.004, [1.4, 0.45, 1.5], lado * 0.0165, 0.0018, 0.025);
  }
}

/** Una hoja ancha, apenas arqueada, tendida sobre el plinto. */
function hoja(largo, ancho) {
  const tramos = 10;
  const posiciones = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= tramos; i++) {
    const s = i / tramos;
    const mitad = (ancho / 2) * Math.sin(Math.PI * s ** 0.7) ** 0.75;
    const z = (s - 0.5) * largo;
    const lomo = 0.012 * Math.sin(Math.PI * s);
    for (const [lado, u] of [[-1, 0], [0, 0.5], [1, 1]]) {
      // El nervio queda un poco más bajo que los bordes.
      posiciones.push(lado * mitad, lomo + Math.abs(lado) * mitad * 0.14, z);
      uvs.push(u, s);
    }
    if (i < tramos) {
      const a = i * 3;
      indices.push(a, a + 1, a + 3, a + 1, a + 4, a + 3, a + 1, a + 2, a + 4, a + 2, a + 5, a + 4);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Un totumo: media calabaza seca que sirve de taza. `lleno` cierra la boca con una tapa de ese radio. */
function totumo(radio) {
  const perfil = [];
  const pasos = 9;
  for (let i = 0; i <= pasos; i++) {
    const a = (i / pasos) * (Math.PI / 2);
    perfil.push(new THREE.Vector2(Math.max(Math.sin(a) * radio, 0.0005), radio * 0.82 * (1 - Math.cos(a))));
  }
  const borde = radio * 0.82;
  perfil.push(new THREE.Vector2(radio * 0.93, borde));
  for (let i = pasos; i >= 0; i--) {
    const a = (i / pasos) * (Math.PI / 2);
    perfil.push(new THREE.Vector2(Math.max(Math.sin(a) * radio * 0.92, 0.0005), 0.006 + radio * 0.76 * (1 - Math.cos(a))));
  }
  return new THREE.LatheGeometry(perfil, 18);
}

/**
 * La cerbatana en su tablero: el tubo largo forrado de bejuco y cera, cinco
 * dardos, el carcaj de guadua, el totumo del algodón y, sobre el plinto, la
 * rana dorada en su hoja.
 */
export function piezaCerbatana(t) {
  const azar = azarCon(91);
  const alto = plinto(t, 1.0, 0.3, 0.55, { cubierta: 'fique' });

  // ----- Tablero: marco de nogal con fondo de tela de fique -----
  const tablero = { ancho: 0.72, alto: 2.2, z: -0.19 };
  const yCentro = alto + tablero.alto / 2;
  for (const lado of [-1, 1]) t.poner('nogal', bloque(0.05, tablero.alto, 0.055, 0.006), lado * (tablero.ancho / 2 - 0.025), yCentro, tablero.z);
  for (const y of [alto + 0.03, alto + tablero.alto - 0.03]) t.poner('nogal', bloque(tablero.ancho - 0.1, 0.06, 0.055, 0.006), 0, y, tablero.z);
  const anchoTela = tablero.ancho - 0.09;
  const altoTela = tablero.alto - 0.11;
  t.poner('fique', escalarUV(new THREE.BoxGeometry(anchoTela, altoTela, 0.014), anchoTela / 0.22, altoTela / 0.22), 0, yCentro, tablero.z - 0.006);
  for (const y of [alto + 0.14, alto + tablero.alto - 0.14]) {
    t.poner('tejido', escalarUV(new THREE.BoxGeometry(anchoTela, 0.12, 0.006), anchoTela / 0.45, 0.12 / 0.45), 0, y, tablero.z + 0.004);
  }
  const zTela = tablero.z + 0.002;

  // ----- La cerbatana, casi de pie -----
  const largo = 2.0;
  t.dentroDe(-0.17, alto + 0.045 + largo / 2, zTela + 0.045, 0, 0, 0.03, () => {
    // Más gruesa en la boca (abajo) que en la punta.
    t.poner('cera', escalarUV(new THREE.CylinderGeometry(0.0125, 0.0175, largo, 16), 2, largo / 0.3), 0, 0, 0);
    // Amarres de cabuya a todo lo largo.
    for (let i = 0; i < 8; i++) {
      const y = -largo / 2 + 0.2 + i * 0.235;
      const radio = 0.0185 - (0.0052 * (y + largo / 2)) / largo;
      t.poner('cabuya', escalarUV(cilindro(radio, radio, 0.034, 14), 5, 2), 0, y, 0);
    }
    // La boquilla, de madera clara y acampanada.
    const boquilla = new THREE.LatheGeometry(
      [[0.012, 0], [0.024, 0], [0.025, 0.002], [0.021, 0.012], [0.019, 0.03], [0.0185, 0.045], [0.012, 0.05]].map(([r, y]) => new THREE.Vector2(r, y)),
      16
    );
    t.poner('balso', boquilla, 0, -largo / 2 - 0.006, 0);
    // En la punta, la mira y el remate.
    t.poner('balso', cilindro(0.0135, 0.0135, 0.012, 14), 0, largo / 2 - 0.004, 0);
    t.poner('cera', bola(0.0055, 8, 6), 0, largo / 2 - 0.06, 0.013);
    // Dos soportes de latón la sostienen contra el tablero.
    for (const y of [-0.62, 0.62]) {
      t.tender('laton', cilindro(0.005, 0.005, 0.05, 8), 0, y, -0.045, 0, y, 0.005);
      t.poner('laton', anillo(0.021, 0.0035), 0, y, 0);
    }
  });

  // ----- Dardos en abanico -----
  for (let i = 0; i < 5; i++) {
    const abre = (i - 2) * 0.075;
    t.dentroDe(0.075 + i * 0.047, alto + 1.63 - Math.abs(i - 2) * 0.012, zTela + 0.012, 0, 0, -abre, () => {
      dardo(t, 0.3);
      t.poner('laton', bola(0.004, 8, 6), 0, 0.02, 0.003);
    });
  }

  // ----- Carcaj de guadua, colgado de su cuerda -----
  const carcaj = { x: 0.2, y: alto + 0.83, z: zTela + 0.058, largo: 0.36, radio: 0.05 };
  t.poner('guadua', canuto(carcaj.largo, carcaj.radio, { nudos: [0.012, 0.22] }), carcaj.x, carcaj.y, carcaj.z);
  for (const y of [0.08, 0.3]) t.poner('cabuya', anillo(carcaj.radio + 0.002, 0.004), carcaj.x, carcaj.y + y, carcaj.z);
  t.poner('tejido', escalarUV(cilindro(carcaj.radio + 0.0015, carcaj.radio + 0.0015, 0.07, 18), 1.2, 0.16), carcaj.x, carcaj.y + 0.15, carcaj.z);
  const clavo = { x: carcaj.x, y: carcaj.y + 0.62, z: zTela + 0.012 };
  t.cuerda(
    'cabuya',
    [
      [carcaj.x - carcaj.radio, carcaj.y + 0.3, carcaj.z],
      [carcaj.x - 0.04, carcaj.y + 0.47, carcaj.z - 0.03],
      [clavo.x, clavo.y, clavo.z + 0.004],
      [carcaj.x + 0.04, carcaj.y + 0.47, carcaj.z - 0.03],
      [carcaj.x + carcaj.radio, carcaj.y + 0.3, carcaj.z],
    ],
    0.0035
  );
  t.tender('laton', cilindro(0.005, 0.005, 0.03, 8), clavo.x, clavo.y, clavo.z - 0.012, clavo.x, clavo.y, clavo.z + 0.014);
  // Los dardos asoman del carcaj con su mota de algodón.
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU + azar();
    const r = i === 0 ? 0 : 0.022 + azar() * 0.008;
    const mota = bola(0.014 + azar() * 0.003, 9, 7);
    mota.scale(1, 1.7, 1);
    t.poner('algodon', mota, carcaj.x + Math.cos(a) * r, carcaj.y + carcaj.largo + 0.006 + azar() * 0.016, carcaj.z + Math.sin(a) * r);
  }

  // ----- En una repisa, a la vista: la rana dorada sobre su hoja -----
  const repisa = { x: -0.005, y: alto + 0.93, z: zTela + 0.075 };
  t.poner('nogal', bloque(0.21, 0.018, 0.15, 0.005), repisa.x, repisa.y, repisa.z);
  for (const lado of [-1, 1]) {
    // Dos escuadras de latón la sostienen.
    t.tender('laton', cilindro(0.004, 0.004, 0.13, 6), repisa.x + lado * 0.07, repisa.y - 0.1, zTela + 0.008, repisa.x + lado * 0.07, repisa.y - 0.012, repisa.z + 0.045);
  }
  t.poner('hoja', hoja(0.24, 0.11), repisa.x, repisa.y + 0.011, repisa.z, 0, Math.PI / 2 + 0.25, 0);
  t.dentroDe(repisa.x + 0.01, repisa.y + 0.02, repisa.z + 0.005, 0, 0.5, 0, () => rana(t));

  // ----- Sobre el plinto: el totumo donde se guarda el algodón -----
  t.poner('totumo', totumo(0.062), -0.33, alto, 0.12);
  for (let i = 0; i < 9; i++) {
    const a = azar() * TAU;
    const r = azar() * 0.032;
    t.poner('algodon', bola(0.016 + azar() * 0.009, 8, 6), -0.33 + Math.cos(a) * r, alto + 0.036 + azar() * 0.016, 0.12 + Math.sin(a) * r);
  }

  return { altoLuz: 2.9, atril: 0.64, zonaToque: [1.1, 2.6, 1.2] };
}

// ---------- Marimba ----------

/**
 * La marimba de chonta: 18 teclas de mayor a menor sobre su cama, amarradas
 * con cabuya, y debajo de cada una su canuto de guadua. El largo de cada
 * canuto es el que de verdad hace resonar su nota.
 */
export function piezaMarimba(t) {
  const azar = azarCon(95);

  // ----- Tarima con estera -----
  t.poner('nogal', bloque(1.75, 0.09, 0.85, 0.008), 0, 0.045, 0);
  t.poner('filete', bloque(1.764, 0.012, 0.864, 0.004), 0, 0.066, 0);
  t.poner('estera', escalarUV(new THREE.BoxGeometry(1.64, 0.006, 0.74), 1.64 / 0.5, 0.74 / 0.5), 0, 0.092, 0);
  const suelo = 0.095;

  const notas = marimbaDeExhibicion(18);
  const altura = 0.97;
  const paso = 0.082;
  const equis = (i) => (i - (notas.length - 1) / 2) * paso;
  const bordes = { x0: equis(0) - 0.07, x1: equis(notas.length - 1) + 0.07 };
  // Los largueros sostienen cada tecla a un quinto de sus puntas: por eso se
  // van cerrando hacia las agudas.
  const apoyo = (x) => {
    const s = (x - bordes.x0) / (bordes.x1 - bordes.x0);
    return (notas[0].largoTecla + (notas[notas.length - 1].largoTecla - notas[0].largoTecla) * s) * 0.29;
  };

  // ----- El burro: dos caballetes y sus travesaños -----
  for (const x of [bordes.x0 - 0.02, bordes.x1 + 0.02]) {
    const abre = apoyo(x) + 0.03;
    for (const lado of [-1, 1]) {
      t.palo('nogal', x, suelo, lado * (abre + 0.13), x, altura - 0.028, lado * abre, 0.021, 10);
      t.poner('cabuya', escalarUV(cilindro(0.025, 0.025, 0.04, 10), 5, 2), x, altura - 0.075, lado * (abre + 0.007));
    }
    t.poner('nogal', barra(0.045, 0.04, abre * 2 + 0.12, 0.006), x, altura - 0.05, 0);
    t.poner('nogal', barra(0.035, 0.035, abre * 2 + 0.16, 0.006), x, 0.33, 0);
  }
  t.palo('nogal', bordes.x0 - 0.02, 0.33, 0, bordes.x1 + 0.02, 0.33, 0, 0.016, 8);
  for (const lado of [-1, 1]) {
    // Larguero y, encima, la cabuya donde descansan las teclas.
    t.palo('nogal', bordes.x0 - 0.05, altura - 0.03, lado * apoyo(bordes.x0), bordes.x1 + 0.05, altura - 0.03, lado * apoyo(bordes.x1), 0.014, 8);
  }

  // ----- Teclas y canutos -----
  const altoTecla = 0.022;
  notas.forEach((nota, i) => {
    const x = equis(i);
    const s = i / (notas.length - 1);
    // Hechas a mano: ninguna queda perfectamente derecha.
    t.poner('chonta', barra(0.064, altoTecla, nota.largoTecla, 0.0045), x, altura + (azar() - 0.5) * 0.002, (azar() - 0.5) * 0.006, 0, (azar() - 0.5) * 0.03, (azar() - 0.5) * 0.02);

    const radio = 0.035 - 0.013 * s;
    const boca = altura - 0.034;
    const nudos = nota.largoTubo > 0.3 ? [0.012, nota.largoTubo * 0.52] : [0.012];
    t.poner('guadua', canuto(nota.largoTubo, radio, { nudos, lados: 16 }), x, boca - nota.largoTubo, 0, 0, azar() * TAU);
    t.poner('cabuya', anillo(radio + 0.002, 0.003), x, boca - 0.03, 0);
  });
  // La vara de la que cuelgan los canutos, por delante y por detrás.
  for (const lado of [-1, 1]) {
    t.palo('nogal', bordes.x0, altura - 0.064, lado * 0.041, bordes.x1, altura - 0.064, lado * 0.032, 0.007, 6);
  }

  // ----- La cabuya que amarra las teclas: sube sobre cada una y baja entre dos -----
  for (const lado of [-1, 1]) {
    const puntos = [];
    for (let i = 0; i <= notas.length; i++) {
      const entre = equis(i) - paso / 2;
      puntos.push([entre, altura - 0.012, lado * apoyo(entre)]);
      if (i < notas.length) puntos.push([equis(i), altura + altoTecla / 2 + 0.0025, lado * apoyo(equis(i))]);
      // La clavija que separa una tecla de la otra.
      t.poner('nogal', cilindro(0.004, 0.004, 0.034, 6), entre, altura - 0.008, lado * apoyo(entre));
    }
    t.cuerda('cabuya', puntos, 0.0032);
  }

  // ----- Los dos bolillos, descansando sobre las teclas -----
  for (const [x, z, giro] of [[-0.22, 0.03, 0.55], [0.14, -0.01, -0.4]]) {
    t.dentroDe(x, altura + altoTecla / 2 + 0.012, z, 0, giro, 0, () => {
      t.tender('palma', cilindro(0.0065, 0.008, 0.36, 8), -0.18, 0, 0, 0.18, 0.004, 0);
      const cabeza = bola(0.023, 14, 10);
      cabeza.scale(1.08, 0.94, 1);
      t.poner('caucho', cabeza, 0.185, 0.012, 0);
      t.poner('cabuya', escalarUV(cilindro(0.0085, 0.0085, 0.016, 8), 3, 1), 0.158, 0.003, 0, 0, 0, Math.PI / 2);
    });
  }

  return { altoLuz: 2.5, atril: 0.95, altoAtril: 0.6, zonaToque: [1.8, 1.25, 1.7] };
}

// ---------- Guasá ----------

/**
 * Un guasá de pie, con la base en el origen: canuto de guadua tapado con
 * balso en las dos puntas y atravesado en espiral por clavos de chonta.
 */
function guasa(t, largo, radio, { clavos = 46, giro = 0 } = {}) {
  t.poner('guadua', canuto(largo, radio, { nudos: [largo * 0.3, largo * 0.74], abierto: false }), 0, 0, 0, 0, giro);
  // Tapas de balso, un poco hundidas.
  for (const y of [0.003, largo - 0.003]) t.poner('balso', cilindro(radio * 0.86, radio * 0.86, 0.01, 16), 0, y, 0);
  for (const y of [0.022, largo - 0.022]) t.poner('cabuya', anillo(radio + 0.0015, 0.0032), 0, y, 0);
  // Las cabezas de los clavos: suben dando la vuelta.
  for (let i = 0; i < clavos; i++) {
    const a = giro + i * 2.2;
    const y = largo * 0.07 + (i / (clavos - 1)) * largo * 0.86;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    t.tender('clavo', cilindro(0.003, 0.0034, 0.009, 5), c * (radio - 0.003), y, s * (radio - 0.003), c * (radio + 0.006), y, s * (radio + 0.006));
  }
}

/**
 * Medio guasá, abierto a lo largo y acostado con la boca hacia arriba, para
 * ver lo que suena adentro: los clavos de chonta cruzados y las semillas.
 */
function guasaAbierto(t, largo, radio, azar) {
  const dentro = radio * 0.86;
  // Media caña: se arma de pie y se acuesta a lo largo de x, boca arriba.
  const acostar = (geo) => {
    geo.rotateZ(Math.PI / 2);
    geo.rotateX(-Math.PI / 2);
    return geo;
  };
  t.poner('guadua', acostar(escalarUV(new THREE.CylinderGeometry(radio, radio, largo, 18, 1, true, Math.PI / 2, Math.PI), 2, largo / 0.3)), 0, radio, 0);
  t.poner('pulpa', acostar(new THREE.CylinderGeometry(dentro, dentro, largo, 18, 1, true, Math.PI / 2, Math.PI)), 0, radio, 0);
  // El canto del corte y las dos tapas de balso, también cortadas.
  for (const lado of [-1, 1]) {
    t.poner('pulpa', new THREE.BoxGeometry(largo, 0.002, radio - dentro), 0, radio, (lado * (radio + dentro)) / 2);
    t.poner('balso', acostar(new THREE.CylinderGeometry(radio * 0.99, radio * 0.99, 0.012, 14, 1, false, Math.PI / 2, Math.PI)), lado * (largo / 2 - 0.006), radio, 0);
  }
  // Los clavos cruzan de pared a pared, cada uno a su altura.
  const clavos = 13;
  for (let i = 0; i < clavos; i++) {
    const x = -largo / 2 + 0.03 + (i / (clavos - 1)) * (largo - 0.06);
    const a = (0.08 + azar() * 0.3) * Math.PI;
    const b = (0.62 + azar() * 0.3) * Math.PI;
    t.palo('clavo', x, radio - dentro * Math.sin(a), dentro * Math.cos(a), x, radio - dentro * Math.sin(b), dentro * Math.cos(b), 0.0022, 5);
  }
  // Y en el fondo, las semillas de achira.
  for (let i = 0; i < 46; i++) {
    const z = (azar() - 0.5) * dentro * 1.1;
    const y = radio - Math.sqrt(dentro * dentro - z * z) + 0.0045 + azar() * 0.004;
    t.poner('semilla', semilla(0.0036 + azar() * 0.0012), (azar() - 0.5) * (largo - 0.05), y, z);
  }
}

/**
 * Los guasás: uno acostado en su soporte, uno de pie y uno abierto para verlo
 * por dentro, junto a un totumo con las semillas que lleva.
 */
export function piezaGuasa(t) {
  const azar = azarCon(99);
  const alto = plinto(t, 0.5, 1.0, 0.5, { cubierta: 'pano', vuelo: 0.055, franja: true });

  // Acostado sobre dos horquetas de madera, al fondo.
  const acostado = { largo: 0.44, radio: 0.047, y: alto + 0.098 };
  t.dentroDe(-0.03, 0, -0.14, 0, 0.2, 0, () => {
    t.dentroDe(-acostado.largo / 2, acostado.y, 0, 0, 0, -Math.PI / 2, () => guasa(t, acostado.largo, acostado.radio, { giro: 1 }));
    for (const x of [-0.13, 0.13]) {
      t.poner('nogal', bloque(0.026, 0.07, 0.12, 0.004), x, alto + 0.035, 0);
      for (const lado of [-1, 1]) t.poner('nogal', bloque(0.026, 0.05, 0.022, 0.004), x, alto + 0.07, lado * 0.052);
    }
  });

  // De pie, con su cuerda para colgarlo.
  const dePie = { x: 0.2, z: 0.03, largo: 0.37, radio: 0.042 };
  t.dentroDe(dePie.x, alto, dePie.z, 0, 0, 0, () => {
    guasa(t, dePie.largo, dePie.radio, { clavos: 40, giro: 2.4 });
    t.cuerda(
      'cabuya',
      [
        [dePie.radio + 0.002, dePie.largo - 0.022, 0],
        [dePie.radio + 0.05, dePie.largo - 0.06, 0.012],
        [dePie.radio + 0.07, dePie.largo * 0.5, 0.02],
        [dePie.radio + 0.05, 0.06, 0.012],
        [dePie.radio + 0.002, 0.022, 0],
      ],
      0.003
    );
  });

  // Abierto, adelante, para ver los clavos y las semillas.
  t.dentroDe(-0.11, alto, 0.15, 0, -0.16, 0, () => guasaAbierto(t, 0.3, 0.047, azar));

  // El totumo con semillas de achira, y unas cuantas regadas.
  const taza = { x: 0.18, z: 0.2, radio: 0.052 };
  t.poner('totumo', totumo(taza.radio), taza.x, alto, taza.z);
  for (let i = 0; i < 70; i++) {
    const a = azar() * TAU;
    const r = Math.sqrt(azar()) * taza.radio * 0.8;
    const copa = 1 - (r / taza.radio) ** 2;
    t.poner('semilla', semilla(0.0038 + azar() * 0.0012), taza.x + Math.cos(a) * r, alto + 0.022 + copa * 0.014 + azar() * 0.004, taza.z + Math.sin(a) * r);
  }
  for (let i = 0; i < 9; i++) {
    t.poner('semilla', semilla(0.0042), 0.02 + azar() * 0.2, alto + 0.004, 0.2 + azar() * 0.08);
  }

  return { altoLuz: 2.5, atril: 0.62, zonaToque: [0.95, 1.55, 1.2] };
}

// ---------- Potrillo ----------

/** Un burro de madera: el caballete donde descansa la canoa. Va a lo ancho de z. */
function burro(t, alto, ancho = 0.62) {
  t.poner('nogal', barra(0.07, 0.06, ancho, 0.006), 0, alto - 0.03, 0);
  for (const lado of [-1, 1]) {
    // Dos patas abiertas a cada lado, amarradas con cabuya.
    for (const abre of [-1, 1]) {
      t.palo('nogal', abre * 0.035, alto - 0.05, lado * (ancho / 2 - 0.07), abre * 0.17, 0, lado * (ancho / 2 + 0.02), 0.019, 8);
    }
    t.poner('cabuya', escalarUV(cilindro(0.045, 0.045, 0.03, 10), 6, 2), 0, alto - 0.075, lado * (ancho / 2 - 0.06));
    // Las cuñas que acunan el casco.
    t.poner('nogal', bloque(0.07, 0.07, 0.05, 0.006), 0, alto + 0.03, lado * 0.19, 0, 0, 0);
  }
}

/**
 * El potrillo: una canoa pequeña de un solo tronco, sobre dos burros y
 * ladeada hacia el visitante para verle el hueco. Adentro, la banca y el mate
 * de achicar; recostado en la borda, el canalete.
 */
export function piezaPotrillo(t) {
  // ----- Tarima con estera -----
  t.poner('nogal', bloque(2.5, 0.09, 0.86, 0.008), 0, 0.045, 0);
  t.poner('filete', bloque(2.514, 0.012, 0.874, 0.004), 0, 0.066, 0);
  t.poner('estera', escalarUV(new THREE.BoxGeometry(2.38, 0.006, 0.74), 2.38 / 0.5, 0.74 / 0.5), 0, 0.092, 0);
  const suelo = 0.095;

  const medidas = { largo: 2.3, manga: 0.27, puntal: 0.21, arrufo: 0.075 };
  const altoBurro = 0.5;
  for (const x of [-0.6, 0.6]) t.dentroDe(x, suelo, -0.04, 0, 0, 0, () => burro(t, altoBurro));

  // ----- El casco, a lo largo de x y ladeado hacia el frente -----
  const fondo = medidas.puntal * 0.45;
  const ladeo = 0.42;
  t.dentroDe(0, suelo + altoBurro + fondo + 0.012, -0.04, ladeo, Math.PI / 2, 0, () => {
    t.sumar('casco', cascoDeCanoa(medidas, { cuadernas: 22, puntos: 10 }));
    // La borda, gruesa: se nota que el casco está labrado en un tronco.
    for (const lado of [-1, 1]) t.cuerda('nogal', bordaDeCanoa(lado, medidas, 18), 0.011, 0.4);
    // La banca.
    t.poner('nogal', barra(0.4, 0.022, 0.13, 0.004), 0, alturaDeBorda(0.2, medidas) - 0.035, 0.24);
    // El mate de achicar: media totuma para sacar el agua.
    t.poner('totumo', totumo(0.06), 0.02, -fondo + 0.012, -0.32, 0, 0, 0.15);
    // Un lazo recogido en la proa.
    for (let i = 0; i < 4; i++) {
      const rollo = new THREE.TorusGeometry(0.055 - i * 0.004, 0.007, 5, 20);
      rollo.rotateX(Math.PI / 2);
      t.poner('cabuya', escalarUV(rollo, 16, 1), 0, -fondo + 0.03 + i * 0.011, -0.72);
    }
  });

  // ----- El canalete, recostado en la borda con la pala hacia arriba -----
  const largoCanalete = 1.5;
  t.dentroDe(0.8, suelo + largoCanalete * Math.cos(0.2) + 0.005, 0.12, Math.PI - 0.2, 0.3, 0.05, () => {
    for (const parte of partesDeCanalete(largoCanalete)) t.sumar('canalete', parte);
    // Un anillo pintado en el cuello de la pala.
    t.poner('filete', cilindro(0.0185, 0.0185, 0.03, 10), 0, largoCanalete * 0.36 + 0.02, 0);
  });

  return { altoLuz: 2.5, atril: 0.98, altoAtril: 0.6, zonaToque: [2.5, 1.5, 1.7] };
}

// ---------- Batea ----------

/** Qué tan hondo queda el fondo de la batea a `r` metros del centro. */
function fondoDeBatea(r, radio, hondo) {
  return 0.014 + (hondo - 0.014) * (r / radio) ** 1.25;
}

/** Una batea: plato de madera ancho y poco hondo, con el borde grueso. Boca arriba, apoyada en el origen. */
function batea(radio, hondo) {
  const perfil = [];
  const pasos = 14;
  // Por fuera, del centro al borde...
  perfil.push([0.0005, 0]);
  for (let i = 1; i <= pasos; i++) {
    const r = (i / pasos) * radio;
    perfil.push([r, fondoDeBatea(r, radio, hondo) - 0.014]);
  }
  // ...el canto, y por dentro de vuelta al centro.
  perfil.push([radio + 0.004, hondo + 0.004], [radio - 0.004, hondo + 0.008], [radio - 0.014, hondo + 0.003]);
  for (let i = pasos - 1; i >= 0; i--) {
    const r = (i / pasos) * (radio - 0.014);
    perfil.push([Math.max(r, 0.0005), fondoDeBatea(r, radio, hondo)]);
  }
  const geo = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(r, y)), 44);
  return escalarUV(geo, 5, 3);
}

/**
 * La batea de barequeo, recostada para verle el fondo: la arena negra del río
 * y, entre ella, las chispas de oro. Al lado, el totumo donde se guarda el oro
 * lavado y unas piedras del río.
 */
export function piezaBatea(t) {
  const azar = azarCon(103);
  const alto = plinto(t, 0.66, 0.96, 0.62, { cubierta: 'pano', vuelo: 0.05, franja: true });

  const radio = 0.27;
  const hondo = 0.078;
  const recostada = 0.62;
  const centro = { x: -0.06, y: alto + radio * Math.sin(recostada) + 0.006, z: -0.04 };
  t.dentroDe(centro.x, centro.y, centro.z, recostada, 0, 0, () => {
    t.sumar('batea', batea(radio, hondo));
    // La arena se junta abajo, del lado que la batea se inclina.
    for (let i = 0; i < 640; i++) {
      const a = Math.PI / 2 + (azar() - 0.5) * 2.5 * (azar() < 0.8 ? 0.55 : 1);
      const r = radio * (0.1 + 0.8 * Math.sqrt(azar()));
      const grano = semilla(0.003 + azar() * 0.003);
      t.poner(azar() < 0.72 ? 'arena' : 'piedra', grano, Math.cos(a) * r, fondoDeBatea(r, radio, hondo) + 0.002, Math.sin(a) * r);
    }
    // El oro: pepitas y chispas, que brillan entre la arena.
    for (let i = 0; i < 26; i++) {
      const a = Math.PI / 2 + (azar() - 0.5) * 1.5;
      const r = radio * (0.16 + 0.62 * azar());
      const pepita = semilla(i < 5 ? 0.007 + azar() * 0.004 : 0.0028 + azar() * 0.002);
      pepita.scale(1, 0.55, 1);
      t.poner('oro', pepita, Math.cos(a) * r, fondoDeBatea(r, radio, hondo) + 0.006, Math.sin(a) * r, 0, azar() * TAU, 0);
    }
  });
  // El soporte: una horqueta de madera atrás y dos topes adelante.
  const atras = centro.z - radio * Math.cos(recostada) * 0.62;
  t.poner('nogal', bloque(0.2, radio * Math.sin(recostada) * 1.5, 0.04, 0.006), centro.x, alto + radio * Math.sin(recostada) * 0.75, atras - 0.035);
  for (const lado of [-1, 1]) t.poner('nogal', bloque(0.035, 0.03, 0.05, 0.005), centro.x + lado * 0.1, alto + 0.015, centro.z + radio * Math.cos(recostada) + 0.02);

  // ----- El totumo con el oro lavado -----
  const taza = { x: 0.27, z: 0.2, radio: 0.05 };
  t.poner('totumo', totumo(taza.radio), taza.x, alto, taza.z);
  for (let i = 0; i < 46; i++) {
    const a = azar() * TAU;
    const r = Math.sqrt(azar()) * taza.radio * 0.62;
    const chispa = semilla(0.003 + azar() * 0.0035);
    chispa.scale(1, 0.6, 1);
    t.poner('oro', chispa, taza.x + Math.cos(a) * r, alto + 0.012 + (r / taza.radio) ** 2 * 0.02 + azar() * 0.003, taza.z + Math.sin(a) * r);
  }

  // ----- Piedras del río, redondeadas por el agua -----
  for (const [x, z, r, sx, sy] of [[0.28, -0.14, 0.045, 1.3, 0.6], [0.2, -0.22, 0.03, 1, 0.7], [-0.3, 0.24, 0.026, 1.2, 0.6]]) {
    const piedra = bola(r, 12, 9);
    piedra.scale(sx, sy, 1);
    t.poner('piedra', piedra, x, alto + r * sy * 0.92, z, 0, azar() * TAU, 0);
  }

  return { altoLuz: 2.5, atril: 0.66, zonaToque: [1.0, 1.6, 1.25] };
}

// ---------- Canastos de werregue ----------

/**
 * Una vasija tejida: el perfil va de abajo hacia arriba, como una lista de
 * [radio, altura]. `rollos` es cuántos rollos de fibra tiene de alto; la
 * textura de werregue trae 24.
 */
function tejida(perfil, rollos, vueltas = 2, lados = 40) {
  const geo = new THREE.LatheGeometry(perfil.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y)), lados);
  return escalarUV(geo, vueltas, rollos / 24);
}

function suave(desde, hasta, v) {
  const s = Math.min(Math.max((v - desde) / (hasta - desde), 0), 1);
  return s * s * (3 - 2 * s);
}

/** Una madeja de fibra, recogida en ocho y amarrada al medio. Va acostada, a lo largo de x. */
function madeja(t, material, largo = 0.2) {
  for (let i = 0; i < 5; i++) {
    const corrida = (i - 2) * 0.006;
    const puntos = [];
    for (let k = 0; k <= 16; k++) {
      const a = (k / 16) * TAU;
      puntos.push([Math.cos(a) * (largo / 2), 0.008 + Math.abs(corrida) * 0.4 + Math.abs(Math.sin(a)) * 0.004, Math.sin(a) * (0.02 + corrida * 0.5) * (1 + 0.5 * Math.cos(a) ** 2) + corrida]);
    }
    t.cuerda(material, puntos, 0.005, 0.05);
  }
  t.poner('cabuya', escalarUV(cilindro(0.016, 0.016, 0.014, 10), 4, 1), 0, 0.012, 0, 0, 0, Math.PI / 2);
}

/**
 * Los canastos de werregue: un cántaro panzón, un cuenco y, en alto, un plato
 * que deja ver la espiral con la que empieza todo tejido. Adelante, las
 * madejas de fibra: cruda, teñida con achiote y negra de barro.
 */
export function piezaWerregue(t) {
  const alto = plinto(t, 0.98, 0.92, 0.52, { cubierta: 'fique', vuelo: 0.04, franja: true });

  // ----- El cántaro -----
  const cantaro = [[0.0005, 0], [0.074, 0]];
  for (let i = 0; i <= 26; i++) {
    const s = i / 26;
    const radio = 0.076 + 0.086 * Math.sin(Math.PI * s ** 0.82) ** 1.1 - 0.012 * suave(0.55, 0.9, s) + 0.026 * suave(0.88, 1, s);
    cantaro.push([radio, 0.004 + 0.37 * s]);
  }
  t.poner('werregueA', tejida(cantaro, 48), 0.22, alto, -0.03, 0, 0.4, 0);
  // Por la boca solo se ve la sombra de adentro.
  t.poner('clavo', cilindro(0.07, 0.07, 0.004, 24), 0.22, alto + 0.345, -0.03);

  // ----- El cuenco, sobre su repisa -----
  const repisa = { x: -0.27, y: 0.13, z: -0.05 };
  t.poner('nogal', bloque(0.3, repisa.y, 0.28, 0.008), repisa.x, alto + repisa.y / 2, repisa.z);
  const cuenco = [[0.0005, 0], [0.056, 0]];
  for (let i = 0; i <= 14; i++) {
    const s = i / 14;
    cuenco.push([0.058 + 0.082 * Math.sin((s * Math.PI) / 2) ** 0.85, 0.003 + 0.125 * s ** 1.35]);
  }
  t.poner('werregueB', tejida(cuenco, 24), repisa.x, alto + repisa.y, repisa.z, 0, 1.1, 0);

  // ----- El plato, de pie en su soporte -----
  const plato = [];
  for (let i = 0; i <= 16; i++) {
    const s = i / 16;
    plato.push([0.2 * s, 0.03 * s ** 2.2]);
  }
  const centroPlato = { x: -0.03, y: alto + 0.62, z: -0.17 };
  t.dentroDe(centroPlato.x, centroPlato.y, centroPlato.z, Math.PI / 2 - 0.18, 0, 0, () => {
    t.sumar('werregueC', tejida(plato, 24, 2, 48));
    const borde = new THREE.TorusGeometry(0.2, 0.006, 6, 48);
    borde.rotateX(Math.PI / 2);
    t.poner('werregueC', escalarUV(borde, 2, 0.04), 0, 0.03, 0);
  });
  // El soporte de latón: un pie, una vara y dos uñas que sostienen el plato.
  t.poner('laton', cilindro(0.05, 0.06, 0.012, 20), centroPlato.x, alto + 0.006, centroPlato.z - 0.05);
  t.tender('laton', cilindro(0.006, 0.006, 0.62, 8), centroPlato.x, alto + 0.01, centroPlato.z - 0.05, centroPlato.x, centroPlato.y, centroPlato.z - 0.035);
  for (const lado of [-1, 1]) {
    t.tender('laton', cilindro(0.004, 0.004, 0.21, 6), centroPlato.x, centroPlato.y - 0.1, centroPlato.z - 0.04, centroPlato.x + lado * 0.1, centroPlato.y - 0.19, centroPlato.z + 0.035);
  }

  // ----- Las madejas: la fibra cruda y los dos tintes -----
  [['fibraCruda', -0.3, 0.19, 0.25], ['fibraAchiote', -0.06, 0.2, -0.2], ['fibraBarro', 0.17, 0.2, 0.12]].forEach(([material, x, z, giro]) => {
    t.dentroDe(x, alto, z, 0, giro, 0, () => madeja(t, material));
  });
  // La aguja, clavada en la madeja cruda.
  t.tender('laton', cilindro(0.0016, 0.0016, 0.09, 5), -0.33, alto + 0.012, 0.2, -0.25, alto + 0.03, 0.235);

  return { altoLuz: 2.6, atril: 0.64, zonaToque: [1.15, 1.85, 1.2] };
}

// ---------- Atril ----------

export const PLACA = { ancho: 0.95, alto: 0.95 * (720 / 1024), inclinada: -0.9 };

/**
 * El atril de la placa: un tablero inclinado con marco de nogal y tachuelas
 * de latón, sobre dos patas con travesaño. La placa misma la pone `obras.js`,
 * a 2 centímetros por delante del centro del tablero.
 */
export function atril(t, z, centroY = 0.76) {
  const { ancho, alto } = PLACA;
  t.dentroDe(0, centroY, z, PLACA.inclinada, 0, 0, () => {
    const tablero = bloque(ancho + 0.09, 0.03, alto + 0.09, 0.007);
    tablero.rotateX(Math.PI / 2);
    t.sumar('nogal', tablero);
    // El marco, que deja la placa un poco hundida.
    for (const lado of [-1, 1]) {
      t.poner('nogal', bloque(ancho + 0.09, 0.04, 0.016, 0.005), 0, lado * (alto / 2 + 0.025), 0.02);
      t.poner('nogal', bloque(0.04, alto + 0.01, 0.016, 0.005), lado * (ancho / 2 + 0.025), 0, 0.02);
      for (const arriba of [-1, 1]) {
        t.poner('laton', bola(0.007, 8, 6), lado * (ancho / 2 + 0.025), arriba * (alto / 2 + 0.025), 0.028);
      }
    }
  });
  // Patas, pies y travesaño.
  const altoPata = centroY - 0.04;
  for (const x of [-0.3, 0.3]) {
    t.poner('nogal', bloque(0.045, altoPata, 0.045, 0.006), x, altoPata / 2, z - 0.06);
    t.poner('nogal', bloque(0.07, 0.024, 0.24, 0.006), x, 0.012, z - 0.03);
    t.poner('laton', bloque(0.052, 0.012, 0.052, 0.003), x, 0.03, z - 0.06);
  }
  t.poner('nogal', bloque(0.6, 0.03, 0.03, 0.005), 0, altoPata * 0.42, z - 0.06);
}
