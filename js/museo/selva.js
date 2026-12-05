// La selva de las orillas. Cada planta es una lámina que siempre mira al
// visitante; todas van en una sola malla, así que la selva entera se dibuja de
// una vez. Como están sembradas a distintas distancias, al caminar unas pasan
// por delante de otras y la bruma aclara las del fondo.

import * as THREE from '../../vendor/three/three.module.js';
import { sembrarSelva, jironesDeBruma, orilla, alturaDelTerreno, ALCANCE } from '../logica/paisaje.js';
import { pintarLamina, recorte } from './vegetacion.js';
import { DEGRADADO } from './cielo.js';

const VERTICES = /* glsl */ `
  // x: de -0.5 a 0.5 a lo ancho de la planta; y: de 0 (el pie) a 1 (la punta).
  attribute vec2 esquina;
  // Ancho y alto de la planta, en metros.
  attribute vec2 tamano;
  // Color propio de la planta y, en el cuarto número, su fase en el viento.
  attribute vec4 tinte;

  uniform float uTiempo;

  varying vec2 vUv;
  varying vec3 vTinte;
  varying vec3 vMundo;
  varying float vFondo;

  void main() {
    // La lámina gira sobre su pie para mirar siempre al visitante.
    vec2 hacia = normalize(cameraPosition.xz - position.xz);
    vec3 derecha = vec3(hacia.y, 0.0, -hacia.x);

    // El viento mece la punta; el pie no se mueve.
    float fase = tinte.a;
    float mece = sin(uTiempo * 0.6 + fase) + 0.45 * sin(uTiempo * 1.47 + fase * 1.7);
    float punta = esquina.y * esquina.y;

    vec3 mundo = position
      + derecha * (esquina.x * tamano.x + mece * punta * tamano.y * 0.007)
      + vec3(0.0, esquina.y * tamano.y, 0.0);
    vec4 vista = viewMatrix * vec4(mundo, 1.0);

    vUv = uv;
    vTinte = tinte.rgb;
    vMundo = mundo;
    vFondo = -vista.z;
    gl_Position = projectionMatrix * vista;
  }
`;

const PIXELES = /* glsl */ `
  uniform sampler2D uLamina;
  uniform vec3 uSol;
  uniform vec3 uColorSol;
  uniform float uNieblaCerca;
  uniform float uNieblaLejos;
  // El degradado del cielo: a qué altura (en grados) va cada color.
  uniform float uGrados[${DEGRADADO.length}];
  uniform vec3 uCielo[${DEGRADADO.length}];

  varying vec2 vUv;
  varying vec3 vTinte;
  varying vec3 vMundo;
  varying float vFondo;

  vec3 cieloEn(float grados) {
    vec3 color = uCielo[0];
    for (int i = 1; i < ${DEGRADADO.length}; i++) {
      color = mix(color, uCielo[i], clamp((grados - uGrados[i - 1]) / (uGrados[i] - uGrados[i - 1]), 0.0, 1.0));
    }
    return color;
  }

  void main() {
    vec4 hoja = texture2D(uLamina, vUv);
    // Borde nítido de la hoja, del ancho de un píxel de pantalla.
    float opaco = clamp((hoja.a - 0.42) / max(fwidth(hoja.a), 0.0001) + 0.5, 0.0, 1.0);
    if (opaco < 0.04) discard;

    // La lámina guarda el color ya multiplicado por su opacidad.
    vec3 color = hoja.rgb / max(hoja.a, 0.04) * vTinte;

    // Bruma: lo lejano se va perdiendo en el color del cielo que tiene detrás,
    // más claro y dorado mirando hacia el sol.
    vec3 mirada = normalize(vMundo - cameraPosition);
    float alSol = max(dot(mirada, uSol), 0.0);
    vec3 bruma = cieloEn(degrees(asin(mirada.y))) + uColorSol * (pow(alSol, 6.0) * 0.1 + pow(alSol, 40.0) * 0.2);
    color = mix(color, bruma, smoothstep(uNieblaCerca, uNieblaLejos, vFondo));

    gl_FragColor = vec4(color, opaco);
    #include <colorspace_fragment>
  }
`;

const pausaCorta = () => new Promise((listo) => setTimeout(listo, 0));

/**
 * Siembra la selva. Pintar la lámina de plantas toma un momento, así que la
 * malla llega por promesa.
 *  - nivel: altura del agua.
 *  - sol: dirección hacia el sol (Vector3 de largo 1) y su color.
 *  - niebla: la niebla de la escena.
 * La promesa entrega { malla, avanzar(dt) }.
 */
export async function crearSelva({ nivel, sol, colorSol, niebla }) {
  const lienzo = await pintarLamina(pausaCorta);
  const lamina = new THREE.CanvasTexture(lienzo);
  lamina.colorSpace = THREE.SRGBColorSpace;
  lamina.premultiplyAlpha = true;
  lamina.anisotropy = 4;

  const plantas = sembrarSelva({ semilla: 20, sol: { x: sol.x, z: sol.z } });
  const n = plantas.length;
  const posiciones = new Float32Array(n * 12);
  const esquinas = new Float32Array(n * 8);
  const tamanos = new Float32Array(n * 8);
  const tintes = new Float32Array(n * 16);
  const uvs = new Float32Array(n * 8);
  const indices = new Uint16Array(n * 6);
  const ESQUINAS = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]];

  plantas.forEach((p, i) => {
    const { u0, u1, v0, v1 } = recorte(p.especie);
    // A contraluz las plantas se ven más oscuras y frías; de frente al sol,
    // más claras y doradas.
    const luz = 0.6 + 0.4 * p.alSol;
    const tinte = [p.tinte[0] * luz * (0.94 + 0.1 * p.alSol), p.tinte[1] * luz, p.tinte[2] * luz * (1.06 - 0.14 * p.alSol)];
    for (let k = 0; k < 4; k++) {
      const v = i * 4 + k;
      const [ex, ey] = ESQUINAS[k];
      posiciones.set([p.x, nivel + p.suelo - 0.05, p.z], v * 3);
      esquinas.set([ex, ey], v * 2);
      tamanos.set([p.ancho, p.alto], v * 2);
      tintes.set([tinte[0], tinte[1], tinte[2], p.fase], v * 4);
      // El dibujo trae la luz por la derecha: se voltea si el sol está al otro lado.
      const u = (ex < 0) !== p.espejo ? u0 : u1;
      uvs.set([u, ey === 0 ? v0 : v1], v * 2);
    }
    indices.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
  geo.setAttribute('esquina', new THREE.BufferAttribute(esquinas, 2));
  geo.setAttribute('tamano', new THREE.BufferAttribute(tamanos, 2));
  geo.setAttribute('tinte', new THREE.BufferAttribute(tintes, 4));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  // Las láminas se arman en la tarjeta gráfica: la malla ocupa todo el paisaje.
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, 0), ALCANCE + 60);

  const material = new THREE.ShaderMaterial({
    vertexShader: VERTICES,
    fragmentShader: PIXELES,
    uniforms: {
      uTiempo: { value: 0 },
      uLamina: { value: lamina },
      uSol: { value: sol.clone() },
      uColorSol: { value: new THREE.Color(colorSol) },
      uNieblaCerca: { value: niebla.near },
      uNieblaLejos: { value: niebla.far },
      uGrados: { value: DEGRADADO.map(([grados]) => grados) },
      uCielo: { value: DEGRADADO.map(([, color]) => new THREE.Vector3(...color)) },
    },
    side: THREE.DoubleSide,
    // Con el suavizado de bordes de la pantalla, el filo de las hojas no se
    // ve dentado.
    alphaToCoverage: true,
  });

  const malla = new THREE.Mesh(geo, material);
  malla.name = 'selva';
  // Después de la casa: lo que tapan las paredes y el techo no se calcula.
  malla.renderOrder = 1;
  return {
    malla,
    cantidad: n,
    avanzar(dt) {
      material.uniforms.uTiempo.value += dt;
    },
  };
}

/**
 * El terreno de las dos orillas: barro en el borde del agua y, tierra adentro,
 * el suelo oscuro del bosque subiendo en lomas.
 */
export function crearTerreno(nivel) {
  const pasoX = 3;
  const adentros = [0, 0.5, 1.4, 4, 9, 20, 42, 85];
  const barro = new THREE.Color('#5d4a33');
  const tierra = new THREE.Color('#2b3319');
  const bosque = new THREE.Color('#12281a');
  const color = new THREE.Color();

  const posiciones = [];
  const colores = [];
  const indices = [];
  const columnas = Math.floor(((ALCANCE + 12) * 2) / pasoX) + 1;
  for (const lado of [-1, 1]) {
    const base = posiciones.length / 3;
    for (let i = 0; i < columnas; i++) {
      const x = -ALCANCE - 12 + i * pasoX;
      for (const d of adentros) {
        const z = orilla(x, lado) + lado * d;
        // El borde entra apenas bajo el agua, para que no quede una rendija.
        posiciones.push(x, nivel + (d === 0 ? -0.03 : alturaDelTerreno(x, z)), z);
        // Barro solo en el filo del agua; enseguida, la hojarasca del monte.
        if (d < 1.4) color.copy(barro).lerp(tierra, d / 1.4);
        else color.copy(tierra).lerp(bosque, Math.min((d - 1.4) / 4, 1));
        colores.push(color.r, color.g, color.b);
      }
    }
    const filas = adentros.length;
    for (let i = 0; i < columnas - 1; i++) {
      for (let j = 0; j < filas - 1; j++) {
        const a = base + i * filas + j;
        const b = a + filas;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colores, 3));
  geo.setIndex(indices);

  // Sin luces: el suelo del bosque está en sombra y su color ya viene dado.
  const terreno = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  terreno.name = 'terreno';
  terreno.renderOrder = 1;
  return terreno;
}

/** Una mancha blanda, alargada y deshilachada, para pintar la bruma. */
function texturaDeBruma() {
  const lienzo = document.createElement('canvas');
  lienzo.width = 256;
  lienzo.height = 64;
  const g = lienzo.getContext('2d');
  // Varias manchas redondas, estiradas a lo ancho, que se van sumando.
  g.scale(4, 1);
  const manchas = [[32, 34, 30, 0.5], [18, 30, 20, 0.36], [46, 36, 22, 0.36], [26, 40, 16, 0.3], [40, 28, 15, 0.26]];
  for (const [x, y, r, fuerza] of manchas) {
    const d = g.createRadialGradient(x, y, 0, x, y, r);
    d.addColorStop(0, `rgba(255, 255, 255, ${fuerza})`);
    d.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = d;
    g.fillRect(0, 0, 64, 64);
  }
  return new THREE.CanvasTexture(lienzo);
}

/**
 * La bruma de la selva húmeda: jirones del color del horizonte sobre el agua y
 * entre las lomas. Derivan muy despacio río abajo. Devuelve { grupo, avanzar }.
 */
export function crearBruma({ nivel, niebla }) {
  const mapa = texturaDeBruma();
  const grupo = new THREE.Group();
  grupo.name = 'bruma';
  const jirones = jironesDeBruma({ semilla: 8 }).map((j) => {
    const jiron = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: mapa, color: niebla.color, opacity: j.densidad, depthWrite: false, fog: false })
    );
    jiron.position.set(j.x, nivel + j.y, j.z);
    jiron.scale.set(j.ancho, j.alto, 1);
    grupo.add(jiron);
    return { jiron, x: j.x, fase: j.x * 0.13 };
  });

  let tiempo = 0;
  return {
    grupo,
    avanzar(dt) {
      tiempo += dt;
      // Va y viene unos metros: se nota que flota, sin llegar a irse.
      for (const j of jirones) j.jiron.position.x = j.x + Math.sin(tiempo * 0.05 + j.fase) * 5;
    },
  };
}
