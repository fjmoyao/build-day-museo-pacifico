// El taller: donde se arman las piezas de la casa y de las obras. Recibe
// piezas sueltas, cada una con su material y su lugar, y al final entrega una
// sola malla por material. Así, algo hecho de cientos de piezas le cuesta a la
// tarjeta gráfica unos pocos dibujos.

import * as THREE from '../../vendor/three/three.module.js';

/** Cuánto mide, a lo largo, una baldosa de la textura de viga, en metros. */
export const BALDOSA_VIGA = 1.6;

/** Estira o encoge las coordenadas de textura de una geometría. */
export function escalarUV(geo, enU, enV) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * enU, uv.getY(i) * enV);
  return geo;
}

/**
 * Funde varias geometrías en una. Todas traen posición, normal y uv. Si
 * alguna trae color por vértice, la unión también; las demás quedan en blanco.
 */
export function unir(geometrias) {
  let vertices = 0;
  let indices = 0;
  let conColor = false;
  for (const g of geometrias) {
    vertices += g.attributes.position.count;
    indices += g.index ? g.index.count : g.attributes.position.count;
    if (g.attributes.color) conColor = true;
  }
  const posicion = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const color = conColor ? new Float32Array(vertices * 3).fill(1) : null;
  const indice = vertices > 65535 ? new Uint32Array(indices) : new Uint16Array(indices);

  let v = 0;
  let k = 0;
  for (const g of geometrias) {
    const cuantos = g.attributes.position.count;
    posicion.set(g.attributes.position.array, v * 3);
    normal.set(g.attributes.normal.array, v * 3);
    uv.set(g.attributes.uv.array, v * 2);
    if (color && g.attributes.color) color.set(g.attributes.color.array, v * 3);
    if (g.index) for (let i = 0; i < g.index.count; i++) indice[k++] = g.index.array[i] + v;
    else for (let i = 0; i < cuantos; i++) indice[k++] = v + i;
    v += cuantos;
    g.dispose();
  }

  const unida = new THREE.BufferGeometry();
  unida.setAttribute('position', new THREE.BufferAttribute(posicion, 3));
  unida.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  unida.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  if (color) unida.setAttribute('color', new THREE.BufferAttribute(color, 3));
  unida.setIndex(new THREE.BufferAttribute(indice, 1));
  return unida;
}

export function crearTaller() {
  const porMaterial = new Map();
  const matriz = new THREE.Matrix4();
  const giro = new THREE.Quaternion();
  const euler = new THREE.Euler();
  const uno = new THREE.Vector3(1, 1, 1);
  const lugar = new THREE.Vector3();
  const arriba = new THREE.Vector3(0, 1, 0);
  const rumbo = new THREE.Vector3();

  // Si se está armando una parte que va girada o corrida entera (ver
  // `dentroDe`), aquí está la matriz que la lleva a su sitio.
  let base = null;

  function guardar(material, geo) {
    if (base) geo.applyMatrix4(base);
    if (!porMaterial.has(material)) porMaterial.set(material, []);
    porMaterial.get(material).push(geo);
  }

  const taller = {
    /** Pone una pieza en (x, y, z), girada. */
    poner(material, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
      geo.applyMatrix4(matriz.compose(lugar.set(x, y, z), giro.setFromEuler(euler.set(rx, ry, rz)), uno));
      guardar(material, geo);
    },

    /**
     * Pone una pieza hecha a lo largo del eje y (un cilindro, un canuto) de
     * modo que vaya del punto a al punto b. La pieza debe medir lo que hay
     * entre los dos y tener su centro en el origen.
     */
    tender(material, geo, ax, ay, az, bx, by, bz) {
      rumbo.set(bx - ax, by - ay, bz - az).normalize();
      geo.applyMatrix4(matriz.compose(lugar.set((ax + bx) / 2, (ay + by) / 2, (az + bz) / 2), giro.setFromUnitVectors(arriba, rumbo), uno));
      guardar(material, geo);
    },

    /** Agrega una pieza que ya está en su sitio. */
    sumar(material, geo) {
      guardar(material, geo);
    },

    /**
     * Arma una parte completa en su propio espacio y la deja puesta en
     * (x, y, z), girada: todo lo que `armar` ponga queda movido junto.
     */
    dentroDe(x, y, z, rx, ry, rz, armar) {
      const anterior = base;
      const propia = new THREE.Matrix4().compose(
        new THREE.Vector3(x, y, z),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)),
        new THREE.Vector3(1, 1, 1)
      );
      base = anterior ? anterior.clone().multiply(propia) : propia;
      armar();
      base = anterior;
    },

    /** Caja con la veta a lo largo. `eje` dice hacia dónde va el largo: 'x', 'y' o 'z'. */
    viga(material, largo, alto, fondo, x, y, z, eje = 'x') {
      const geo = escalarUV(new THREE.BoxGeometry(largo, alto, fondo), largo / BALDOSA_VIGA, 0.4);
      taller.poner(material, geo, x, y, z, 0, eje === 'z' ? Math.PI / 2 : 0, eje === 'y' ? Math.PI / 2 : 0);
    },

    /** Palo rollizo de un punto a otro. */
    palo(material, ax, ay, az, bx, by, bz, radio, lados = 8) {
      const largo = Math.hypot(bx - ax, by - ay, bz - az);
      taller.tender(material, escalarUV(new THREE.CylinderGeometry(radio, radio, largo, lados), 1, largo / 1.4), ax, ay, az, bx, by, bz);
    },

    /**
     * Una cuerda que pasa por los puntos dados ([x, y, z]). La textura corre a
     * lo largo: una vuelta cada `vuelta` metros.
     */
    cuerda(material, puntos, radio, vuelta = 0.03) {
      const curva = new THREE.CatmullRomCurve3(puntos.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
      const largo = curva.getLength();
      const tramos = Math.max(4, Math.round(largo / 0.02));
      // En el tubo, la u va a lo largo y la v le da la vuelta.
      guardar(material, escalarUV(new THREE.TubeGeometry(curva, tramos, radio, 5), largo / vuelta, 1));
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
