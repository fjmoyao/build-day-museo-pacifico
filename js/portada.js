// La escena de la portada: un atardecer en el río, con un canasto de werregue
// asomando sobre el agua como un sol, palmas a los lados y luciérnagas.
//
// Sigue el diseño "Raíces que suenan". El diseño es un lienzo ancho de
// 1440 × 900; aquí se dibuja para el ancho real de la pantalla, de modo que en
// un celular en vertical las palmas y las hojas se arriman a los bordes en vez
// de quedar por fuera.

const ANCHO_DISENO = 1440;
const ALTO = 900;

// Palmas del fondo: [trazo, grosor].

const PALMAS_FONDO_IZQ = [
  ["M5 23C109 14 122 332 119 765", 6.5],
  ["M-26 75C287 83 318 260 315 746", 7.3],
  ["M20 52C199 58 206 320 214 773", 7.9],
  ["M-20 205C257 214 281 357 282 776", 5.2],
  ["M-23 169C147 178 160 431 162 778", 7.0],
  ["M1 298C415 312 455 467 451 751", 5.3],
  ["M-17 294C329 304 352 411 360 748", 6.1],
  ["M2 312C89 324 92 486 97 751", 7.1],
];

const PALMAS_FONDO_DER = [
  ["M1413 193C1043 201 1016 340 1011 766", 7.4],
  ["M1466 31C1272 24 1257 264 1256 751", 5.2],
  ["M1414 239C1335 246 1341 428 1328 788", 5.3],
  ["M1419 303C1372 293 1363 454 1368 767", 5.0],
  ["M1466 38C1344 49 1339 352 1334 757", 7.8],
  ["M1443 153C1186 169 1169 318 1163 768", 5.1],
  ["M1413 45C1096 59 1056 281 1068 775", 5.6],
  ["M1433 171C1107 207 1079 347 1078 760", 6.6],
];

// Palmas del frente, más gruesas y oscuras.

const PALMAS_FRENTE_IZQ = [
  ["M-15 127C228 127 240 338 249 845", 21.2],
  ["M-17 27C119 19 118 396 131 854", 20.2],
  ["M-23 94C256 103 281 385 281 850", 19.2],
  ["M21 125C115 129 127 404 123 850", 14.8],
];

const PALMAS_FRENTE_DER = [
  ["M1449 130C1269 140 1263 416 1253 838", 14.7],
  ["M1423 159C1166 155 1143 404 1144 807", 15.7],
  ["M1465 40C1208 65 1178 317 1186 815", 12.4],
  ["M1456 156C1275 171 1245 353 1260 857", 20.5],
];

// Hojas de las esquinas de arriba: [color, forma].

const HOJAS_IZQ = [
  ["#0C4137", "M172 -80Q253 2 236 116Q155 34 172 -80ZM221 -59Q136 28 14 31Q99 -56 221 -59ZM92 -43Q71 93 -37 178Q-16 43 92 -43ZM77 -110Q112 4 78 118Q43 4 77 -110ZM266 35Q159 93 37 96Q144 39 266 35ZM90 101Q172 124 218 196Q136 172 90 101Z"],
  ["#06251F", "M152 -54Q162 93 98 227Q88 79 152 -54ZM64 -15Q102 139 33 281Q-5 127 64 -15ZM-5 83Q75 63 132 122Q53 141 -5 83Z"],
  ["#0A3A32", "M195 36Q158 127 61 145Q99 54 195 36ZM239 40Q174 132 73 181Q138 89 239 40ZM99 -11Q141 137 79 278Q37 130 99 -11ZM143 -17Q63 107 -60 187Q19 63 143 -17Z"],
  ["#0E4A3D", "M187 -32Q204 104 144 226Q127 91 187 -32ZM110 15Q181 112 185 232Q114 135 110 15ZM102 -1Q147 140 123 286Q78 145 102 -1Z"],
];

const HOJAS_DER = [
  ["#0E4A3D", "M1407 -51Q1420 27 1490 64Q1477 -14 1407 -51ZM1179 -31Q1204 109 1281 230Q1256 89 1179 -31ZM1368 48Q1265 103 1208 206Q1311 150 1368 48ZM1294 -44Q1161 -16 1056 70Q1189 42 1294 -44ZM1322 -39Q1405 32 1513 29Q1431 -42 1322 -39ZM1116 85Q1138 172 1221 204Q1199 118 1116 85ZM1218 -92Q1144 -2 1162 113Q1236 23 1218 -92Z"],
  ["#06251F", "M1258 -131Q1231 -1 1265 126Q1292 -3 1258 -131ZM1452 -11Q1340 80 1319 223Q1431 131 1452 -11ZM1370 -45Q1367 93 1422 218Q1425 81 1370 -45ZM1200 -74Q1251 37 1356 99Q1305 -12 1200 -74Z"],
  ["#0C4137", "M1181 -6Q1158 77 1225 130Q1249 47 1181 -6ZM1387 -51Q1262 -24 1162 56Q1287 29 1387 -51ZM1389 -57Q1252 -37 1144 49Q1281 29 1389 -57Z"],
  ["#0A3A32", "M1329 -6Q1403 60 1498 29Q1423 -38 1329 -6ZM1413 46Q1301 25 1208 90Q1320 110 1413 46Z"],
];

// Luciérnagas: [x, y, radio, segundos de desfase].

const LUCIERNAGAS = [
  [986, 536, 2.8, 3.1],
  [985, 510, 2.8, 0.8],
  [1108, 493, 2.4, 3.2],
  [252, 478, 1.9, 0.4],
  [1359, 271, 2.4, 1.6],
  [987, 584, 2.6, 2.6],
  [1336, 257, 2.7, 0.3],
  [133, 347, 2.8, 2.4],
  [1010, 417, 2.1, 3.4],
  [1123, 369, 2.4, 2.0],
  [234, 484, 2.4, 1.6],
  [1188, 680, 1.5, 1.0],
  [530, 512, 1.9, 0.3],
  [281, 455, 1.6, 1.2],
  [196, 258, 2.8, 0.0],
  [489, 276, 2.2, 3.9],
  [873, 464, 1.5, 2.5],
  [612, 422, 1.5, 1.3],
  [899, 638, 2.9, 0.5],
  [266, 255, 1.5, 3.2],
  [423, 599, 2.3, 1.8],
  [450, 624, 2.6, 1.7],
  [845, 309, 2.0, 4.0],
  [60, 388, 2.8, 3.9],
  [1273, 405, 3.0, 0.1],
  [443, 451, 3.0, 2.4],
];

const COLOR = {
  crema: '#FFF1D6',
  amarillo: '#F6C453',
  turquesa: '#4FC4B6',
  terracota: '#D9663A',
  cafe: '#7B4A24',
  oscuro: '#2A1B12',
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

const n = (valor) => Number(valor.toFixed(1));

/** Un tramo de anillo entre dos ángulos (en grados, con el eje y hacia abajo). */
function tramo(cx, cy, radioInterior, radioExterior, desde, hasta) {
  const punto = (r, grados) => {
    const a = (grados * Math.PI) / 180;
    return `${n(cx + r * Math.cos(a))} ${n(cy + r * Math.sin(a))}`;
  };
  return (
    `M${punto(radioExterior, desde)}A${n(radioExterior)} ${n(radioExterior)} 0 0 1 ${punto(radioExterior, hasta)}` +
    `L${punto(radioInterior, hasta)}A${n(radioInterior)} ${n(radioInterior)} 0 0 0 ${punto(radioInterior, desde)}Z`
  );
}

/**
 * Una banda tejida del canasto: `cantidad` tramos separados por un hueco, con
 * los colores repitiéndose en el orden dado.
 */
function banda(cx, cy, radioInterior, radioExterior, cantidad, colores) {
  const paso = 360 / cantidad;
  const hueco = 3.4;
  const porColor = new Map();
  for (let i = 0; i < cantidad; i++) {
    const color = colores[i % colores.length];
    const d = tramo(cx, cy, radioInterior, radioExterior, i * paso + hueco / 2, (i + 1) * paso - hueco / 2);
    porColor.set(color, (porColor.get(color) || '') + d);
  }
  return [...porColor].map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('');
}

/** El canasto de werregue visto de frente, como un sol sobre el río. */
function canasto(cx, cy, k) {
  const r = (valor) => valor * k;
  return (
    `<circle cx="${cx}" cy="${cy}" r="${r(180)}" fill="${COLOR.oscuro}"/>` +
    banda(cx, cy, r(36), r(66), 24, [COLOR.amarillo, COLOR.crema]) +
    banda(cx, cy, r(74), r(104), 28, [COLOR.turquesa, COLOR.crema, COLOR.terracota, COLOR.crema]) +
    banda(cx, cy, r(112), r(142), 32, [COLOR.amarillo, COLOR.cafe, COLOR.crema, COLOR.cafe]) +
    banda(cx, cy, r(150), r(174), 36, [COLOR.terracota, COLOR.amarillo]) +
    `<circle cx="${cx}" cy="${cy}" r="${r(30)}" fill="${COLOR.oscuro}"/>`
  );
}

/** Una franja de agua con el borde ondulado, de lado a lado. */
function ola(y, paso, altura, ancho, color, sombra) {
  let d = `M0 ${y} Q${paso / 2} ${y - altura} ${paso} ${y}`;
  let x = paso;
  while (x < ancho + paso) {
    x += paso;
    d += `T${x} ${y}`;
  }
  d += `L${x} ${ALTO}L0 ${ALTO}Z`;
  return `<path d="${d}" fill="${color}" style="filter:drop-shadow(${sombra})"/>`;
}

/** A cuántas unidades de su borde nace una palma (la x de donde toca el agua). */
function distanciaAlBorde(d, esDerecha) {
  const numeros = d.match(/-?\d+(\.\d+)?/g).map(Number);
  const xBase = numeros[numeros.length - 2];
  return esDerecha ? ANCHO_DISENO - xBase : xBase;
}

/**
 * Las palmas de un lado. `alcance` es hasta dónde pueden llegar desde su borde
 * (en unidades del diseño): las que nacerían más adentro se omiten, para que en
 * una pantalla angosta no se crucen por delante del canasto.
 */
function palmas(lista, color, { esDerecha, alcance, engrosar }) {
  return (
    `<g fill="none" stroke="${color}" stroke-linecap="round">` +
    lista
      .filter(([d]) => distanciaAlBorde(d, esDerecha) <= alcance)
      .map(([d, grosor]) => `<path d="${d}" stroke-width="${n(grosor * engrosar)}"/>`)
      .join('') +
    '</g>'
  );
}

function hojas(lista) {
  return lista.map(([color, d]) => `<path fill="${color}" d="${d}"/>`).join('');
}

/**
 * Dibuja la escena dentro de un <svg> para una pantalla de ancho × alto.
 * Devuelve el ancho del lienzo que usó, en unidades del dibujo.
 */
export function dibujarPortada(svg, anchoPantalla = window.innerWidth, altoPantalla = window.innerHeight) {
  const proporcion = anchoPantalla / Math.max(altoPantalla, 1);
  const ancho = Math.round(limitar(ALTO * proporcion, 400, ANCHO_DISENO));
  const cx = ancho / 2;

  // En pantallas angostas el canasto se achica y las palmas y hojas se aprietan
  // contra sus bordes. Con el ancho completo del diseño nada cambia.
  const k = limitar((ancho * 0.3) / 180, 0.66, 1);
  const aprieto = limitar((ancho / ANCHO_DISENO) * 1.18, 0.34, 1);
  const aprietoHojas = Math.max(aprieto, 0.5);
  const lado = (factor, esDerecha) =>
    esDerecha
      ? `transform="translate(${ancho} 0) scale(${n(factor * 100) / 100} 1) translate(${-ANCHO_DISENO} 0)"`
      : `transform="scale(${n(factor * 100) / 100} 1)"`;

  // Hasta dónde pueden nacer las palmas sin tapar el canasto.
  const libre = cx - 180 * k + 10;
  const alcance = aprieto >= 1 ? Infinity : libre / aprieto;
  // Al apretarlas quedan delgadas; se engruesan un poco para compensar.
  const engrosar = Math.pow(1 / aprieto, 0.5);
  const grupoDePalmas = (lista, color, esDerecha) =>
    `<g ${lado(aprieto, esDerecha)}>${palmas(lista, color, { esDerecha, alcance, engrosar })}</g>`;

  const anillos = [
    [150, 0.14],
    [330, 0.09],
    [470, 0.06],
    [640, 0.04],
  ]
    .map(([r, opacidad]) => `<circle cx="${cx}" cy="205" r="${r}" fill="none" stroke="${COLOR.crema}" stroke-opacity="${opacidad}" stroke-width="1.5"/>`)
    .join('');

  // Ondas que salen del centro, como el sonido de un tambor.
  const ondas = [0, 1.2, 2.4, 3.6, 4.8]
    .map((desfase) => `<circle class="portada-onda" cx="${cx}" cy="205" r="260" fill="none" stroke="${COLOR.crema}" stroke-width="2" style="animation-delay:${desfase}s"/>`)
    .join('');

  // El reflejo del canasto en el agua.
  const reflejo = [0, 1, 2, 3, 4, 5]
    .map((i) => {
      const largo = (260 - i * 34) * k;
      return `<rect x="${n(cx - largo / 2)}" y="${748 + i * 12}" width="${n(largo)}" height="4" rx="2" fill="#FFD98A" opacity="${(0.6 - i * 0.08).toFixed(2)}"/>`;
    })
    .join('');

  const luciernagas = LUCIERNAGAS.map(
    ([x, y, radio, desfase]) =>
      `<circle class="portada-luciernaga" cx="${n((x / ANCHO_DISENO) * ancho)}" cy="${y}" r="${radio}" fill="#B8FFE6" style="animation-delay:${desfase}s"/>`
  ).join('');

  svg.setAttribute('viewBox', `0 0 ${ancho} ${ALTO}`);
  svg.setAttribute('preserveAspectRatio', 'xMidYMax slice');
  svg.innerHTML =
    '<defs><linearGradient id="portada-cielo" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="760">' +
    '<stop offset="0" stop-color="#06141C"/><stop offset=".45" stop-color="#0B3338"/><stop offset=".74" stop-color="#1F7A70"/>' +
    '<stop offset=".9" stop-color="#F0A15A"/><stop offset="1" stop-color="#F6B56E"/></linearGradient></defs>' +
    `<rect width="${ancho}" height="${ALTO}" fill="url(#portada-cielo)"/>` +
    anillos +
    ondas +
    canasto(cx, 770, k) +
    ola(735, 90, 8, ancho, '#0F6B66', '0 -3px 5px rgba(0,0,0,.3)') +
    grupoDePalmas(PALMAS_FONDO_IZQ, '#0B3B36', false) +
    grupoDePalmas(PALMAS_FONDO_DER, '#0B3B36', true) +
    ola(772, 110, 10, ancho, '#0B4F50', '0 -4px 6px rgba(0,0,0,.35)') +
    reflejo +
    grupoDePalmas(PALMAS_FRENTE_IZQ, '#04201D', false) +
    grupoDePalmas(PALMAS_FRENTE_DER, '#04201D', true) +
    ola(818, 130, 12, ancho, '#083A3E', '0 -5px 7px rgba(0,0,0,.4)') +
    ola(862, 100, 14, ancho, '#05262C', '0 -5px 7px rgba(0,0,0,.45)') +
    `<g ${lado(aprietoHojas, false)}>${hojas(HOJAS_IZQ)}</g>` +
    `<g ${lado(aprietoHojas, true)}>${hojas(HOJAS_DER)}</g>` +
    luciernagas;

  return ancho;
}

/**
 * Dibuja la portada y la vuelve a dibujar cuando cambia el tamaño o se gira la
 * pantalla. Devuelve una función para dejar de hacerlo.
 */
export function iniciarPortada(svg) {
  let pendiente = 0;
  let ultimo = '';

  function dibujar() {
    pendiente = 0;
    const clave = `${window.innerWidth}x${window.innerHeight}`;
    if (clave === ultimo) return;
    ultimo = clave;
    dibujarPortada(svg);
  }

  function alCambiar() {
    if (!pendiente) pendiente = requestAnimationFrame(dibujar);
  }

  dibujar();
  window.addEventListener('resize', alCambiar);
  window.addEventListener('orientationchange', alCambiar);
  return () => {
    window.removeEventListener('resize', alCambiar);
    window.removeEventListener('orientationchange', alCambiar);
    if (pendiente) cancelAnimationFrame(pendiente);
  };
}
