// Lógica del paisaje que rodea la casa: por dónde pasa el río, cómo sube el
// terreno en las orillas y dónde crece cada planta de la selva. Funciones
// puras, sin pantalla: se prueban con Node.
//
// Las medidas van en metros. La casa está en el origen; x corre a lo largo del
// río (aguas abajo hacia +x) y z lo cruza. Las alturas se miden desde el agua.

/** Azar con semilla, para que el paisaje sea el mismo en cada visita. */
export function azarCon(semilla) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Las plantas de la selva del Pacífico que se siembran: la proporción de su
 * dibujo (ancho entre alto) y entre qué alturas crece, en metros.
 */
export const ESPECIES = {
  copaRedonda: { proporcion: 2 / 3, alto: [15, 22] },
  copaAncha: { proporcion: 2 / 3, alto: [14, 20] },
  copaAlta: { proporcion: 2 / 3, alto: [17, 25] },
  copaRala: { proporcion: 2 / 3, alto: [11, 16] },
  naidi: { proporcion: 1 / 2, alto: [10, 15] },
  chontaduro: { proporcion: 1 / 2, alto: [11, 16] },
  coco: { proporcion: 1 / 2, alto: [9, 13] },
  yarumo: { proporcion: 1 / 2, alto: [9, 14] },
  ceiba: { proporcion: 2 / 3, alto: [27, 34] },
  platano: { proporcion: 3 / 4, alto: [3.2, 4.6] },
  monte: { proporcion: 1, alto: [2.6, 4.2] },
  heliconia: { proporcion: 3 / 4, alto: [2.4, 3.6] },
  mangle: { proporcion: 3 / 2, alto: [4.5, 6.5] },
  // Tramos de selva cerrada: la pared de monte que hay detrás de los árboles.
  espesura: { proporcion: 2, alto: [9, 13] },
  rastrojo: { proporcion: 2, alto: [5, 8] },
};

/**
 * El río serpentea: su eje va y viene a lo ancho. La casa queda dentro del
 * agua, más cerca de la orilla de atrás (z negativo).
 */
export const RIO = { centro: 11, vaiven: 30, meandro: 60, mitadAncho: 26 };

/** Hasta dónde se siembra, en metros desde la casa. Más allá lo tapa la bruma. */
export const ALCANCE = 112;

/** Nada crece más cerca que esto del centro de la casa. */
export const DESPEJE = 12;

/** Por dónde va el centro del río a la altura de x. */
export function ejeDelRio(x) {
  return RIO.centro - RIO.vaiven * Math.sin(x / RIO.meandro);
}

/** Borde del agua a la altura de x. `lado` es -1 (orilla de atrás) o 1 (de enfrente). */
export function orilla(x, lado) {
  const ancho = RIO.mitadAncho + 4 * Math.sin(x / 37 + 1 + lado);
  return ejeDelRio(x) + lado * ancho;
}

/** Metros tierra adentro de un punto: positivo en tierra, negativo en el agua. */
export function tierraAdentro(x, z) {
  return Math.max(orilla(x, -1) - z, z - orilla(x, 1));
}

function escalon(desde, hasta, v) {
  const t = Math.min(Math.max((v - desde) / (hasta - desde), 0), 1);
  return t * t * (3 - 2 * t);
}

/**
 * Altura del terreno sobre el agua. En la orilla hay un barranco bajo; tierra
 * adentro el suelo sube en lomas.
 */
export function alturaDelTerreno(x, z) {
  const d = tierraAdentro(x, z);
  if (d <= 0) return 0;
  const barranco = 0.9 * (1 - Math.exp(-d / 1.6));
  const lomas = 0.5 + 0.5 * Math.sin(x / 23 + 2) * Math.cos(z / 31 + x / 57);
  return barranco + escalon(6, 70, d) * (5 + 9 * lomas);
}

/**
 * Franjas de vegetación, de la orilla hacia adentro: a qué distancia del agua
 * crecen, cada cuántos metros hay una planta, cuánto se agrandan y qué especies
 * salen (con su peso).
 */
export const FRANJAS = [
  {
    nombre: 'orilla',
    adentro: [0.1, 1.4],
    cada: 2.7,
    escala: 1,
    especies: { monte: 46, mangle: 22, heliconia: 14, naidi: 12, platano: 6 },
  },
  {
    // Monte bajo que tapa el suelo entre la orilla y los primeros árboles.
    nombre: 'rastrojo',
    adentro: [1.4, 7],
    cada: 2.3,
    escala: 1,
    especies: { monte: 62, heliconia: 18, rastrojo: 12, platano: 8 },
  },
  {
    nombre: 'ribera',
    adentro: [2.2, 6.5],
    cada: 3.8,
    escala: 1,
    especies: { rastrojo: 24, naidi: 22, copaRala: 16, yarumo: 13, monte: 10, coco: 6, platano: 5, heliconia: 4 },
  },
  {
    nombre: 'espesura',
    adentro: [7, 11],
    cada: 6,
    escala: 1,
    especies: { espesura: 70, rastrojo: 30 },
  },
  {
    nombre: 'bosque',
    adentro: [6.5, 16],
    cada: 4.4,
    escala: 1,
    especies: { copaRedonda: 22, copaAlta: 20, copaAncha: 18, chontaduro: 14, copaRala: 10, yarumo: 8, naidi: 8 },
  },
  {
    nombre: 'espesura alta',
    adentro: [18, 26],
    cada: 9,
    escala: 1.7,
    especies: { espesura: 1 },
  },
  {
    nombre: 'bosque alto',
    adentro: [16, 34],
    cada: 6.5,
    escala: 1.12,
    especies: { copaRedonda: 28, copaAlta: 26, copaAncha: 24, ceiba: 13, chontaduro: 9 },
  },
  {
    nombre: 'lomas',
    adentro: [34, 72],
    cada: 10,
    escala: 1.3,
    especies: { copaRedonda: 32, copaAlta: 28, copaAncha: 26, ceiba: 14 },
  },
];

/** Las plantas bajas, que de lejos no se distinguen y se pueden ahorrar. */
const BAJAS = new Set(['monte', 'heliconia', 'platano']);

function elegir(pesos, azar) {
  let total = 0;
  for (const nombre in pesos) total += pesos[nombre];
  let v = azar() * total;
  for (const nombre in pesos) {
    v -= pesos[nombre];
    if (v <= 0) return nombre;
  }
  return Object.keys(pesos)[0];
}

/**
 * Siembra la selva en las dos orillas. `sol` es hacia dónde está el sol visto
 * desde arriba ({ x, z }). Devuelve las plantas ordenadas de la más cercana a
 * la más lejana. Cada una trae:
 *  - especie, x, z y `suelo` (altura del terreno donde nace),
 *  - alto y ancho en metros,
 *  - espejo: si su dibujo se voltea para que la luz le llegue del lado del sol,
 *  - alSol: 1 si el sol le da de frente, 0 si queda a contraluz,
 *  - tinte: tres factores de color, para que no haya dos iguales,
 *  - fase: en qué momento del vaivén del viento va,
 *  - lejos: distancia a la casa.
 */
export function sembrarSelva({ semilla = 1, sol = { x: 1, z: 0 } } = {}) {
  const azar = azarCon(semilla);
  const largoSol = Math.hypot(sol.x, sol.z) || 1;
  const solX = sol.x / largoSol;
  const solZ = sol.z / largoSol;
  const plantas = [];

  for (const lado of [-1, 1]) {
    for (const franja of FRANJAS) {
      let x = -ALCANCE + azar() * franja.cada;
      for (; x < ALCANCE; x += franja.cada * (0.6 + azar() * 0.8)) {
        // Se piden siempre los mismos números al azar, se siembre o no, para
        // que mover una planta no cambie las demás.
        const adentro = franja.adentro[0] + azar() * (franja.adentro[1] - franja.adentro[0]);
        const especie = elegir(franja.especies, azar);
        const talla = azar();
        const tinte = [0.86 + azar() * 0.26, 0.9 + azar() * 0.2, 0.84 + azar() * 0.24];
        const fase = azar() * Math.PI * 2;
        const ralea = azar();

        const z = orilla(x, lado) + lado * adentro;
        const lejos = Math.hypot(x, z);
        if (lejos > ALCANCE || lejos < DESPEJE) continue;
        // De lejos, las plantas bajas se pierden en la bruma: se siembra menos.
        if (BAJAS.has(especie) && ralea < (lejos - 45) / 60) continue;

        const { proporcion, alto: [minimo, maximo] } = ESPECIES[especie];
        const alto = (minimo + talla * (maximo - minimo)) * franja.escala;
        // El sol queda a la izquierda de quien mira la planta desde la casa
        // cuando este producto cruzado es negativo.
        const cruz = (x / lejos) * solZ - (z / lejos) * solX;
        plantas.push({
          especie,
          x,
          z,
          suelo: alturaDelTerreno(x, z),
          alto,
          ancho: alto * proporcion,
          espejo: cruz < 0,
          alSol: 0.5 - 0.5 * ((x / lejos) * solX + (z / lejos) * solZ),
          tinte,
          fase,
          lejos,
        });
      }
    }
  }

  plantas.sort((a, b) => a.lejos - b.lejos);
  return plantas;
}

/**
 * Jirones de bruma: flotan bajos sobre el río, pegados a las orillas lejanas,
 * y se enredan en las lomas. Cada uno trae dónde va ({ x, y, z }, con `y`
 * medida desde el agua), su tamaño en metros y qué tan denso es (0 a 1).
 */
export function jironesDeBruma({ semilla = 1, cuantos = 9 } = {}) {
  const azar = azarCon(semilla);
  const jirones = [];
  for (let i = 0; i < cuantos; i++) {
    const lado = i % 2 ? 1 : -1;
    // Repartidos a lo largo del río, lejos de la casa.
    const x = (i % 3 === 0 ? 1 : -1) * (38 + azar() * 58) * (azar() < 0.5 ? 1 : 0.7);
    // Unos van sobre el agua junto a la orilla; otros, tierra adentro, a media loma.
    const enLoma = azar() < 0.45;
    const adentro = enLoma ? 14 + azar() * 22 : -(2 + azar() * 7);
    const z = orilla(x, lado) + lado * adentro;
    const ancho = 34 + azar() * 36;
    jirones.push({
      x,
      z,
      y: enLoma ? alturaDelTerreno(x, z) + 9 + azar() * 6 : 1.2 + azar() * 1.2,
      ancho,
      alto: ancho * (0.1 + azar() * 0.06),
      densidad: 0.3 + azar() * 0.3,
    });
  }
  return jirones;
}

/**
 * Mapa del bajo de las orillas, para el agua: una cuadrícula de lado × lado que
 * cubre un cuadrado de `metros` de lado centrado en la casa. Cada casilla vale
 * de 0 (río hondo, a `ancho` metros o más de la orilla) a 255 (el borde mismo
 * del agua, o tierra).
 */
export function mapaDeOrillas(lado, metros, ancho = 5) {
  const mapa = new Uint8Array(lado * lado);
  for (let j = 0; j < lado; j++) {
    const z = ((j + 0.5) / lado - 0.5) * metros;
    for (let i = 0; i < lado; i++) {
      const x = ((i + 0.5) / lado - 0.5) * metros;
      const alAgua = -tierraAdentro(x, z);
      mapa[j * lado + i] = Math.round(255 * Math.min(Math.max(1 - alAgua / ancho, 0), 1));
    }
  }
  return mapa;
}
