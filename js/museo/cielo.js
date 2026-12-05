// El cielo de la tarde: azul arriba, dorado hacia el horizonte, con nubes que
// reciben el sol de lado. Y, río arriba, la cordillera entre la bruma. Todo se
// pinta por código, píxel por píxel.

import * as THREE from '../../vendor/three/three.module.js';
import { azarCon } from '../logica/paisaje.js';
import { COLORES } from './texturas.js';

/** Hasta dónde baja la cúpula del cielo, como fracción de media vuelta. */
const CAIDA = 0.55;

function deHex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// El cielo se calcula en luz lineal, igual que lo hace la tarjeta gráfica con
// la bruma del río y de la selva: así el horizonte no deja costura.
const aLineal = (c) => c.map((v) => (v / 255) ** 2.2);
const aPantalla = (v) => Math.min(255, Math.round(255 * Math.max(v, 0) ** (1 / 2.2)));

const mezcla = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

/**
 * Color del cielo despejado según la altura sobre el horizonte: pares de
 * [grados, color en luz lineal]. La selva lo usa para que los árboles lejanos
 * se pierdan en el mismo color del cielo que tienen detrás.
 */
export const DEGRADADO = [
  [0, COLORES.horizonte],
  [3, '#fdeabd'],
  [9, '#e6edd0'],
  [19, '#acd9d4'],
  [38, '#62b7cd'],
  [90, '#1f84b3'],
].map(([grados, color]) => [grados, aLineal(deHex(color))]);

function cieloDespejado(grados) {
  if (grados <= 0) return DEGRADADO[0][1];
  for (let i = 1; i < DEGRADADO.length; i++) {
    if (grados <= DEGRADADO[i][0]) {
      const [g0, c0] = DEGRADADO[i - 1];
      const [g1, c1] = DEGRADADO[i];
      return mezcla(c0, c1, (grados - g0) / (g1 - g0));
    }
  }
  return DEGRADADO[DEGRADADO.length - 1][1];
}

/** Ruido suave en dos dimensiones, entre 0 y 1, con varias escalas sumadas. */
function crearRuido(semilla) {
  const azar = azarCon(semilla);
  const lado = 64;
  const tabla = new Float32Array(lado * lado);
  for (let i = 0; i < tabla.length; i++) tabla[i] = azar();
  const en = (x, y) => tabla[(y & 63) * lado + (x & 63)];

  function suave(x, y) {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    let fx = x - x0;
    let fy = y - y0;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    const arriba = en(x0, y0) + (en(x0 + 1, y0) - en(x0, y0)) * fx;
    const abajo = en(x0, y0 + 1) + (en(x0 + 1, y0 + 1) - en(x0, y0 + 1)) * fx;
    return arriba + (abajo - arriba) * fy;
  }

  return (x, y, escalas = 5) => {
    let total = 0;
    let peso = 0.5;
    let suma = 0;
    for (let i = 0; i < escalas; i++) {
      total += suave(x, y) * peso;
      suma += peso;
      x = x * 2.03 + 17.1;
      y = y * 2.03 + 9.7;
      peso *= 0.5;
    }
    return total / suma;
  };
}

const escalon = (a, b, v) => {
  const t = Math.min(Math.max((v - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
};

/**
 * La cúpula del cielo. `sol` es la dirección hacia el sol (Vector3 de largo 1)
 * y `colorSol` su color. Devuelve la malla, lista para agregar a la escena.
 */
export function crearCielo(sol, colorSol, radio = 140) {
  const ancho = 1024;
  const alto = 320;
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const g = lienzo.getContext('2d');
  const imagen = g.createImageData(ancho, alto);
  const datos = imagen.data;

  const ruido = crearRuido(31);
  const largoSol = Math.hypot(sol.x, sol.z) || 1;
  const solX = sol.x / largoSol;
  const solZ = sol.z / largoSol;
  const dorado = new THREE.Color(colorSol).toArray();
  const nubeAlSol = aLineal(deHex('#fff7e6'));
  const nubeEnSombra = aLineal(deHex('#9db3c0'));

  for (let j = 0; j < alto; j++) {
    const theta = ((j + 0.5) / alto) * CAIDA * Math.PI;
    const y = Math.cos(theta);
    const horizontal = Math.sin(theta);
    const grados = 90 - (theta * 180) / Math.PI;
    const despejado = cieloDespejado(grados);
    // Cerca del horizonte la bruma se come las nubes.
    const bruma = Math.exp(-Math.max(grados, 0) / 6.5);

    for (let i = 0; i < ancho; i++) {
      // La misma cuenta que usa la esfera de Three.js para repartir la textura.
      const phi = ((i + 0.5) / ancho) * Math.PI * 2;
      const x = -Math.cos(phi) * horizontal;
      const z = Math.sin(phi) * horizontal;
      let color = despejado;

      // Resplandor alrededor del sol. Los dos primeros términos son los mismos
      // de la bruma del río y de la selva.
      const alSol = Math.max(0, x * sol.x + y * sol.y + z * sol.z);
      const resplandor = alSol ** 6 * 0.1 + alSol ** 40 * 0.2 + alSol ** 500 * 0.4 + alSol ** 4000 * 1.2;

      if (grados > 0.5) {
        // Las nubes flotan en un plano: lejos se aprietan contra el horizonte.
        const px = (x / (y + 0.2)) * 1.25 + 40;
        const pz = (z / (y + 0.2)) * 1.25 + 40;
        const masa = ruido(px, pz);
        // Hay parches de cielo despejado y parches nublados.
        const parche = ruido(px * 0.27 + 5, pz * 0.27, 2);
        const cubierto = escalon(0.47, 0.7, masa + 0.22 * (parche - 0.5));
        if (cubierto > 0.003) {
          // La nube es más clara del lado por donde le entra el sol, y más
          // gris donde es más gruesa.
          const haciaElSol = ruido(px + solX * 0.2, pz + solZ * 0.2);
          const luz = Math.min(Math.max((masa - haciaElSol) * 8 + 0.72 - cubierto * 0.22, 0), 1);
          let nube = mezcla(nubeEnSombra, nubeAlSol, luz);
          nube = mezcla(nube, [1, 0.86, 0.56], Math.min(resplandor * 1.4, 0.6));
          color = mezcla(color, nube, cubierto * 0.82 * (1 - bruma * 0.94));
        }
      }

      const k = (j * ancho + i) * 4;
      datos[k] = aPantalla(color[0] + dorado[0] * resplandor);
      datos[k + 1] = aPantalla(color[1] + dorado[1] * resplandor);
      datos[k + 2] = aPantalla(color[2] + dorado[2] * resplandor);
      datos[k + 3] = 255;
    }
  }
  g.putImageData(imagen, 0, 0);

  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;
  mapa.wrapS = THREE.RepeatWrapping;

  const cielo = new THREE.Mesh(
    new THREE.SphereGeometry(radio, 40, 14, 0, Math.PI * 2, 0, Math.PI * CAIDA),
    new THREE.MeshBasicMaterial({ map: mapa, side: THREE.BackSide, fog: false, depthWrite: false })
  );
  cielo.renderOrder = -3;
  return cielo;
}

/** El disco del sol, bajo sobre el río: casi blanco entre su resplandor. */
export function crearSol(sol, lejos = 120) {
  const disco = new THREE.Mesh(
    new THREE.CircleGeometry(lejos * Math.tan(THREE.MathUtils.degToRad(1.25)), 32),
    new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, depthWrite: false })
  );
  disco.position.copy(sol).multiplyScalar(lejos);
  disco.lookAt(0, 0, 0);
  disco.renderOrder = -2;
  return disco;
}

/**
 * La cordillera, río arriba: tres filas de montañas, cada una más azul y más
 * borrada por la bruma que la de adelante. `rumbo` es hacia dónde queda
 * (ángulo en el plano del río) y `nivel` la altura del agua.
 */
export function crearCordillera({ rumbo, nivel, radio = 126, alto = 24, abertura = 3.5 }) {
  const ancho = 2048;
  const altoLienzo = 192;
  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = altoLienzo;
  const g = lienzo.getContext('2d');
  const azar = azarCon(77);
  const horizonte = deHex(COLORES.horizonte);

  const filas = [
    { color: mezcla(horizonte, deHex('#7fa2b6'), 0.34), cima: 0.92, quiebres: 5 },
    { color: mezcla(horizonte, deHex('#5f918f'), 0.52), cima: 0.66, quiebres: 8 },
    { color: mezcla(horizonte, deHex('#3f7a5c'), 0.7), cima: 0.44, quiebres: 13 },
  ];
  for (const fila of filas) {
    // El perfil: varias ondas de distinto tamaño sumadas.
    const ondas = [];
    for (let k = 0; k < 6; k++) {
      ondas.push({ cuantas: fila.quiebres * (0.5 + k * 0.9) * (0.8 + azar() * 0.4), fase: azar() * Math.PI * 2, peso: 1 / (1 + k * 1.3) });
    }
    const perfil = (u) => {
      let h = 0;
      let suma = 0;
      for (const o of ondas) {
        h += (0.5 + 0.5 * Math.sin(u * o.cuantas * Math.PI * 2 + o.fase)) * o.peso;
        suma += o.peso;
      }
      // Hacia los extremos la cordillera baja hasta perderse.
      return (0.35 + 0.65 * (h / suma)) * fila.cima * Math.sin(Math.PI * u) ** 0.6;
    };
    const [r, v, a] = fila.color.map(Math.round);
    const relleno = g.createLinearGradient(0, altoLienzo * (1 - fila.cima), 0, altoLienzo);
    relleno.addColorStop(0, `rgb(${r},${v},${a})`);
    // Al pie, la bruma del valle.
    relleno.addColorStop(1, `rgba(${horizonte.join(',')},0.9)`);
    g.fillStyle = relleno;
    g.beginPath();
    g.moveTo(0, altoLienzo);
    for (let x = 0; x <= ancho; x += 2) g.lineTo(x, altoLienzo * (1 - perfil(x / ancho)));
    g.lineTo(ancho, altoLienzo);
    g.fill();
  }

  const mapa = new THREE.CanvasTexture(lienzo);
  mapa.colorSpace = THREE.SRGBColorSpace;

  // Un arco de cilindro, visto desde adentro.
  const tramos = 48;
  const posiciones = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= tramos; i++) {
    const u = i / tramos;
    const angulo = rumbo + (u - 0.5) * abertura;
    const x = Math.cos(angulo) * radio;
    const z = Math.sin(angulo) * radio;
    posiciones.push(x, nivel - 0.5, z, x, nivel - 0.5 + alto, z);
    uvs.push(u, 0, u, 1);
    if (i < tramos) {
      const k = i * 2;
      indices.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(posiciones, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);

  const cordillera = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({ map: mapa, transparent: true, fog: false, depthWrite: false, side: THREE.DoubleSide })
  );
  cordillera.renderOrder = -1;
  return cordillera;
}
