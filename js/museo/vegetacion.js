// Las plantas de la selva, pintadas por código en un canvas: hoja por hoja,
// con su tronco, sus ramas y la luz de la tarde entrando por la derecha. No se
// descarga ninguna imagen. Todas van juntas en una sola lámina; `selva.js`
// recorta de ahí cada planta y la siembra en las orillas.

import { azarCon, ESPECIES } from '../logica/paisaje.js';

const TAU = Math.PI * 2;

/** De dónde viene la luz en la lámina: arriba, a la derecha y un poco de frente. */
const LUZ = [0.5, -0.74, 0.45];

/** Tamaño de la lámina, en píxeles. */
export const LAMINA = { ancho: 2048, alto: 2560 };

/**
 * Dónde queda cada planta en la lámina, en píxeles. Los nombres son los de
 * `ESPECIES`; el tamaño de cada celda respeta su proporción.
 */
export const CELDAS = {
  copaRedonda: { x: 0, y: 0, w: 512, h: 768 },
  copaAncha: { x: 512, y: 0, w: 512, h: 768 },
  copaAlta: { x: 1024, y: 0, w: 512, h: 768 },
  copaRala: { x: 1536, y: 0, w: 512, h: 768 },
  naidi: { x: 0, y: 768, w: 384, h: 768 },
  chontaduro: { x: 384, y: 768, w: 384, h: 768 },
  coco: { x: 768, y: 768, w: 384, h: 768 },
  yarumo: { x: 1152, y: 768, w: 384, h: 768 },
  ceiba: { x: 1536, y: 768, w: 512, h: 768 },
  platano: { x: 0, y: 1536, w: 384, h: 512 },
  monte: { x: 384, y: 1536, w: 512, h: 512 },
  heliconia: { x: 896, y: 1536, w: 384, h: 512 },
  mangle: { x: 1280, y: 1536, w: 768, h: 512 },
  espesura: { x: 0, y: 2048, w: 1024, h: 512 },
  rastrojo: { x: 1024, y: 2048, w: 1024, h: 512 },
};

// ---------- Colores ----------

function deHex(c) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Escala de tonos, del más oscuro al más claro, lista para `fillStyle`. */
function rampa(paradas, n = 22) {
  const colores = paradas.map(deHex);
  return Array.from({ length: n }, (_, i) => {
    const t = (i / (n - 1)) * (colores.length - 1);
    const k = Math.min(Math.floor(t), colores.length - 2);
    const f = t - k;
    const canal = (j) => Math.round(colores[k][j] + (colores[k + 1][j] - colores[k][j]) * f);
    return `rgb(${canal(0)},${canal(1)},${canal(2)})`;
  });
}

const VERDES = {
  hondo: rampa(['#0a2118', '#0f3222', '#17472b', '#22602f', '#377a33', '#5a9638', '#86b33f', '#b9d158']),
  claro: rampa(['#0e2a1a', '#164025', '#22592c', '#3a7a30', '#5f9c36', '#8dbb40', '#bcd653', '#e3ea7c']),
  oscuro: rampa(['#08201a', '#0c2c20', '#113c27', '#18502c', '#266730', '#3f8036', '#629a3d', '#8bb24a']),
  palma: rampa(['#10301c', '#1b4a25', '#2d682b', '#4a882f', '#73a636', '#a2c445', '#cfdc62', '#eef08c']),
  mangle: rampa(['#081c14', '#0d2b1c', '#143f25', '#1f562b', '#31702f', '#4f8a35', '#74a23e', '#9dbb50']),
  yarumo: rampa(['#12301f', '#1b4628', '#285f30', '#3c7a37', '#57923f', '#78a84b', '#a3bf70', '#ccd9a2']),
  // Las hojas del fondo de la copa: en sombra y algo azuladas.
  fondo: rampa(['#081a17', '#0b241d', '#0f2f23', '#153b29', '#1c4a2e', '#265a33']),
};

const CORTEZAS = {
  parda: { sombra: '#231a13', medio: '#4d3d2e', luz: '#9a8463' },
  gris: { sombra: '#2b2822', medio: '#6a6557', luz: '#c2b99c' },
  clara: { sombra: '#353128', medio: '#7c7562', luz: '#cdc3a0' },
  rojiza: { sombra: '#24140e', medio: '#5a3524', luz: '#a8724a' },
  palma: { sombra: '#2a2219', medio: '#6b5a44', luz: '#b7a47c' },
};

// ---------- Hojas ----------

/**
 * Junta hojas sueltas por tono y las pinta de la más oscura a la más clara:
 * así las que reciben sol quedan encima de las que están en sombra.
 */
function crearHojas(tonos) {
  const n = tonos.length;
  const cubos = Array.from({ length: n }, () => []);
  return {
    /** `tono` va de 0 (sombra) a 1 (pleno sol). */
    poner(tono, x, y, largo, ancho, giro) {
      const i = Math.max(0, Math.min(n - 1, Math.floor(tono * n)));
      cubos[i].push(x, y, largo, ancho, giro);
    },
    pintar(g) {
      for (let i = 0; i < n; i++) {
        const c = cubos[i];
        if (!c.length) continue;
        g.fillStyle = tonos[i];
        g.beginPath();
        for (let k = 0; k < c.length; k += 5) {
          const giro = c[k + 4];
          g.moveTo(c[k] + Math.cos(giro) * c[k + 2], c[k + 1] + Math.sin(giro) * c[k + 2]);
          g.ellipse(c[k], c[k + 1], c[k + 2], c[k + 3], giro, 0, TAU);
        }
        g.fill();
        c.length = 0;
      }
    },
  };
}

/** Lo mismo para hojas largas y finas (los folíolos de una palma). */
function crearFoliolos(tonos) {
  const n = tonos.length;
  const cubos = Array.from({ length: n }, () => []);
  return {
    poner(tono, x0, y0, x1, y1, ancho) {
      const i = Math.max(0, Math.min(n - 1, Math.floor(tono * n)));
      const l = Math.hypot(x1 - x0, y1 - y0) || 1;
      const px = (-(y1 - y0) / l) * ancho;
      const py = ((x1 - x0) / l) * ancho;
      cubos[i].push(x0 - px, y0 - py, x1, y1, x0 + px, y0 + py);
    },
    pintar(g) {
      for (let i = 0; i < n; i++) {
        const c = cubos[i];
        if (!c.length) continue;
        g.fillStyle = tonos[i];
        g.beginPath();
        for (let k = 0; k < c.length; k += 6) {
          g.moveTo(c[k], c[k + 1]);
          g.lineTo(c[k + 2], c[k + 3]);
          g.lineTo(c[k + 4], c[k + 5]);
          g.closePath();
        }
        g.fill();
        c.length = 0;
      }
    },
  };
}

/** Cuánta luz recibe un punto de una bola, según hacia dónde mira (0 a 1). */
function luzDeBola(nx, ny) {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const directa = Math.max(0, nx * LUZ[0] + ny * LUZ[1] + nz * LUZ[2]);
  const delCielo = 0.5 - 0.5 * ny;
  return 0.16 + 0.22 * delCielo + 0.62 * directa;
}

/**
 * Una mata de hojas: una bola de follaje. Las hojas del lado del sol salen
 * claras y las de abajo, oscuras.
 */
function mata(hojas, azar, cx, cy, radio, { luz = 1, hoja = 7, densidad = 1 } = {}) {
  const cuantas = Math.round(densidad * 5.2 * (radio / hoja) ** 2);
  for (let i = 0; i < cuantas; i++) {
    const a = azar() * TAU;
    // Unas pocas hojas se salen de la bola: rompen el borde redondo.
    const r = azar() ** 0.55 * (azar() < 0.14 ? 1.1 + azar() * 0.25 : 1);
    const nx = Math.cos(a) * r;
    const ny = Math.sin(a) * r;
    const tono = luz * luzDeBola(Math.min(nx, 1), Math.min(ny, 1)) + (azar() - 0.5) * 0.17;
    const largo = hoja * (0.65 + azar() * 0.7);
    hojas.poner(
      tono,
      cx + nx * radio,
      cy + ny * radio * 0.92,
      largo,
      largo * (0.32 + azar() * 0.14),
      a + (azar() - 0.5) * 1.9
    );
  }
}

/** La sombra del interior de una mata: evita que se vea el cielo a través. */
function fondoDeMata(g, cx, cy, radio, color, opacidad = 0.92) {
  g.globalAlpha = opacidad;
  g.fillStyle = color;
  g.beginPath();
  g.arc(cx, cy, radio * 0.74, 0, TAU);
  g.fill();
  g.globalAlpha = 1;
}

// ---------- Troncos y ramas ----------

function relleno(g, izq, der) {
  g.beginPath();
  g.moveTo(izq[0][0], izq[0][1]);
  for (const p of izq) g.lineTo(p[0], p[1]);
  for (let i = der.length - 1; i >= 0; i--) g.lineTo(der[i][0], der[i][1]);
  g.closePath();
  g.fill();
}

/**
 * Una rama o un tronco: una curva que se adelgaza de `w0` a `w1`, con un lado
 * en sombra y un filo de luz, para que se vea redonda.
 */
function rama(g, x0, y0, cx, cy, x1, y1, w0, w1, corteza) {
  const n = 12;
  const centro = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const tx = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
    const ty = 2 * u * (cy - y0) + 2 * t * (y1 - cy);
    const l = Math.hypot(tx, ty) || 1;
    centro.push({
      x: u * u * x0 + 2 * u * t * cx + t * t * x1,
      y: u * u * y0 + 2 * u * t * cy + t * t * y1,
      // Normal que mira hacia la luz.
      nx: -ty / l,
      ny: tx / l,
      w: (w0 + (w1 - w0) * t) / 2,
    });
  }
  for (const c of centro) {
    if (c.nx * LUZ[0] + c.ny * LUZ[1] < 0) {
      c.nx = -c.nx;
      c.ny = -c.ny;
    }
  }
  const borde = (k) => centro.map((c) => [c.x + c.nx * c.w * k, c.y + c.ny * c.w * k]);
  const franja = (desde, hasta, color, opacidad) => {
    g.globalAlpha = opacidad;
    g.fillStyle = color;
    relleno(g, borde(desde), borde(hasta));
  };
  franja(-1, 1, corteza.medio, 1);
  franja(-1, -0.25, corteza.sombra, 0.62);
  franja(0.3, 0.86, corteza.luz, 0.6);
  g.globalAlpha = 1;
  return centro;
}

/** Manchas de liquen y vetas sobre un tronco ya pintado. */
function liquen(g, azar, centro, corteza, cuantas = 14) {
  for (let i = 0; i < cuantas; i++) {
    const c = centro[Math.floor(azar() * centro.length)];
    const lado = (azar() - 0.5) * 1.3;
    g.globalAlpha = 0.16 + azar() * 0.2;
    g.fillStyle = azar() > 0.45 ? corteza.luz : corteza.sombra;
    g.beginPath();
    g.ellipse(c.x + c.nx * c.w * lado, c.y + (azar() - 0.5) * 30, c.w * (0.12 + azar() * 0.2), 2 + azar() * 7, 0, 0, TAU);
    g.fill();
  }
  g.globalAlpha = 1;
}

/** Un bejuco que cuelga de la copa. */
function bejuco(g, azar, x0, y0, x1, y1, hojas) {
  const cx = (x0 + x1) / 2 + (azar() - 0.5) * 50;
  const cy = Math.max(y0, y1) + 20 + azar() * 40;
  g.strokeStyle = 'rgba(28, 34, 20, 0.85)';
  g.lineWidth = 1.2 + azar() * 1.4;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy, x1, y1);
  g.stroke();
  if (!hojas) return;
  for (let t = 0.1; t < 0.95; t += 0.06 + azar() * 0.08) {
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x1;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y1;
    hojas.poner(0.25 + azar() * 0.4, x + (azar() - 0.5) * 6, y + azar() * 5, 4 + azar() * 3, 2, azar() * TAU);
  }
}

// ---------- Árboles de copa ----------

/**
 * Un árbol de hoja ancha. La copa se arma como una coliflor: unos pocos lóbulos
 * grandes y, en cada uno, varias matas. Entre lóbulos se ven las ramas y el
 * cielo.
 */
function arbol(g, w, h, azar, p) {
  const suelo = h - 6;
  const pie = w / 2;
  const horquilla = { x: pie + (p.corrida || 0) * w * 0.35, y: suelo - h * p.tronco };
  const copa = {
    x: pie + (p.corrida || 0) * w,
    y: h * p.centro,
    rx: (w * p.ancho) / 2,
    ry: (h * p.alto) / 2,
  };

  // Lóbulos alrededor del centro de la copa, más uno arriba.
  const lobulos = [];
  for (let i = 0; i < p.lobulos; i++) {
    const a = (i / p.lobulos) * TAU + (azar() - 0.5) * 0.7;
    const d = 0.3 + azar() * 0.3;
    lobulos.push({
      x: copa.x + Math.cos(a) * copa.rx * d,
      y: copa.y + Math.sin(a) * copa.ry * d,
      r: Math.min(copa.rx, copa.ry) * (0.46 + azar() * 0.18),
    });
  }
  lobulos.push({ x: copa.x + (azar() - 0.5) * copa.rx * 0.3, y: copa.y - copa.ry * 0.3, r: Math.min(copa.rx, copa.ry) * 0.5 });

  const margen = p.hoja + 8;
  const matas = [];
  for (const l of lobulos) {
    const enCopa = luzDeBola((l.x - copa.x) / copa.rx / 1.3, (l.y - copa.y) / copa.ry / 1.3);
    const cuantas = p.matas + Math.floor(azar() * 3);
    for (let i = 0; i < cuantas; i++) {
      const a = azar() * TAU;
      const d = Math.sqrt(azar());
      const r = l.r * (0.26 + azar() * 0.26);
      const nx = Math.cos(a) * d;
      const ny = Math.sin(a) * d;
      matas.push({
        x: Math.min(Math.max(l.x + nx * l.r, r + margen), w - r - margen),
        y: Math.min(Math.max(l.y + ny * l.r, r + margen), suelo - r - 40),
        r,
        luz: 0.34 + 0.44 * luzDeBola(nx, ny) + 0.4 * enCopa,
        atras: azar() < 0.36,
      });
    }
  }

  // 1. Las matas del fondo de la copa.
  const atras = crearHojas(VERDES.fondo);
  for (const m of matas) {
    if (!m.atras) continue;
    fondoDeMata(g, m.x, m.y, m.r, VERDES.fondo[1]);
    mata(atras, azar, m.x, m.y, m.r, { luz: m.luz * 0.9, hoja: p.hoja, densidad: p.densidad });
  }
  atras.pintar(g);

  // 2. Tronco y ramas.
  const corteza = CORTEZAS[p.corteza];
  const comba = (azar() - 0.5) * w * 0.08;
  // Raíces que se abren al pie.
  for (const lado of [-1, 1]) {
    rama(g, pie + lado * p.grosor * (0.9 + azar() * 0.5), suelo + 4, pie + lado * p.grosor * 0.4, suelo - p.grosor * 1.2, pie + lado * p.grosor * 0.1, suelo - p.grosor * 3, p.grosor * 0.5, p.grosor * 0.3, corteza);
  }
  for (const l of lobulos) {
    const medio = { x: (horquilla.x + l.x) / 2 + (l.x - horquilla.x) * 0.15, y: (horquilla.y + l.y) / 2 - Math.abs(l.x - horquilla.x) * 0.18 - 10 };
    rama(g, horquilla.x, horquilla.y + 6, medio.x, medio.y, l.x, l.y, p.grosor * 0.5, 3, corteza);
    // Ramitas hacia algunas matas del lóbulo.
    for (let i = 0; i < 3; i++) {
      const a = azar() * TAU;
      const x = l.x + Math.cos(a) * l.r * 0.7;
      const y = l.y + Math.sin(a) * l.r * 0.7;
      rama(g, (medio.x + l.x) / 2, (medio.y + l.y) / 2, (medio.x + x) / 2, (medio.y + y) / 2 - 8, x, y, 4, 1.2, corteza);
    }
  }
  const tronco = rama(g, pie, suelo + 4, pie + comba, (suelo + horquilla.y) / 2, horquilla.x, horquilla.y, p.grosor, p.grosor * 0.62, corteza);
  liquen(g, azar, tronco, corteza);

  // 3. Las matas de adelante, y los bejucos.
  const adelante = crearHojas(p.tonos);
  for (let i = 0; i < (p.bejucos || 0); i++) {
    const m = matas[Math.floor(azar() * matas.length)];
    bejuco(g, azar, m.x, m.y + m.r * 0.5, m.x + (azar() - 0.5) * 90, Math.min(suelo, m.y + 150 + azar() * 260), adelante);
  }
  // Primero las de abajo: las de arriba les quedan encima con su lado claro.
  matas.sort((a, b) => b.y - a.y);
  for (const m of matas) {
    if (m.atras) continue;
    fondoDeMata(g, m.x, m.y, m.r, p.tonos[2], 0.85);
    mata(adelante, azar, m.x, m.y, m.r, { luz: m.luz, hoja: p.hoja, densidad: p.densidad });
  }
  adelante.pintar(g);
}

const ARBOLES = {
  copaRedonda: { tronco: 0.42, centro: 0.37, ancho: 0.9, alto: 0.66, lobulos: 6, matas: 10, hoja: 5.2, densidad: 1, grosor: 26, corteza: 'parda', tonos: VERDES.hondo, bejucos: 3 },
  copaAncha: { tronco: 0.46, centro: 0.31, ancho: 0.95, alto: 0.5, lobulos: 7, matas: 8, hoja: 5, densidad: 0.95, grosor: 24, corteza: 'gris', tonos: VERDES.claro, bejucos: 2 },
  copaAlta: { tronco: 0.4, centro: 0.38, ancho: 0.74, alto: 0.7, lobulos: 6, matas: 10, hoja: 4.8, densidad: 1.05, grosor: 22, corteza: 'rojiza', tonos: VERDES.oscuro, bejucos: 4 },
  copaRala: { tronco: 0.48, centro: 0.33, ancho: 0.9, alto: 0.54, lobulos: 5, matas: 6, hoja: 6, densidad: 0.85, grosor: 17, corteza: 'clara', tonos: VERDES.claro, bejucos: 1, corrida: 0.03 },
  ceiba: { tronco: 0.62, centro: 0.23, ancho: 0.96, alto: 0.4, lobulos: 8, matas: 8, hoja: 4.6, densidad: 1, grosor: 34, corteza: 'clara', tonos: VERDES.hondo, bejucos: 5 },
};

// ---------- Palmas ----------

/**
 * Una hoja de palma: el raquis sale del cogollo, sube y se vence por su peso,
 * y de él cuelgan los folíolos a lado y lado.
 */
function fronda(g, foliolos, azar, x0, y0, angulo, largo, { caida, foliolo, luz, colgar, desorden = 0.12, raquis = '#9fb24c' }) {
  const dx = Math.cos(angulo);
  const dy = -Math.sin(angulo);
  const x2 = x0 + dx * largo;
  const y2 = y0 + dy * largo + caida * largo;
  const cx = x0 + dx * largo * 0.5;
  const cy = y0 + dy * largo * 0.5 - largo * 0.16;
  const pasos = Math.round(largo / 2.6);

  for (let i = 2; i <= pasos; i++) {
    const t = i / pasos;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x2;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y2;
    let tx = 2 * u * (cx - x0) + 2 * t * (x2 - cx);
    let ty = 2 * u * (cy - y0) + 2 * t * (y2 - cy);
    const l = Math.hypot(tx, ty) || 1;
    tx /= l;
    ty /= l;
    const perfil = Math.sin(Math.PI * t ** 0.7);
    const tamano = foliolo * (0.22 + 0.78 * perfil) * (0.85 + azar() * 0.3);
    for (const lado of [-1, 1]) {
      // Perpendicular al raquis, echado hacia la punta y vencido hacia abajo.
      let fx = -ty * lado * (1 - colgar) + tx * 0.4 + (azar() - 0.5) * desorden * 2;
      let fy = tx * lado * (1 - colgar) + ty * 0.4 + colgar + (azar() - 0.5) * desorden * 2;
      const f = Math.hypot(fx, fy) || 1;
      fx /= f;
      fy /= f;
      // Los folíolos que miran al sol brillan; los de abajo quedan en sombra.
      const alSol = Math.max(0, fx * LUZ[0] + fy * LUZ[1]);
      const tono = luz * (0.3 + 0.4 * alSol + 0.22 * t) + (azar() - 0.5) * 0.16;
      foliolos.poner(tono, x, y, x + fx * tamano, y + fy * tamano, 1.5 + perfil * 1.1);
    }
  }

  g.strokeStyle = raquis;
  g.globalAlpha = 0.5 + 0.4 * Math.min(luz, 1);
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy, x2, y2);
  g.stroke();
  g.globalAlpha = 1;
}

/** El penacho de una palma: hojas hacia todos lados, las viejas más caídas. */
function penacho(g, azar, x, y, p) {
  const hojas = [];
  for (let i = 0; i < p.hojas; i++) {
    // De -35° (colgando a la derecha) pasando por arriba hasta 215°.
    const a = (-0.2 + (i / (p.hojas - 1)) * 1.4) * Math.PI + (azar() - 0.5) * 0.22;
    const alto = Math.sin(a);
    hojas.push({
      a,
      largo: p.largo * (0.78 + azar() * 0.3) * (alto > 0.8 ? 0.82 : 1),
      caida: p.caida * (1.25 - alto) * (0.8 + azar() * 0.4),
      luz: 0.78 + 0.3 * Math.cos(a - 0.6),
      atras: azar() < 0.4,
    });
  }
  const atras = crearFoliolos(VERDES.fondo);
  for (const f of hojas) {
    if (f.atras) fronda(g, atras, azar, x, y, f.a, f.largo * 0.92, { ...p, caida: f.caida, luz: f.luz * 0.85, raquis: '#3d5a2c' });
  }
  atras.pintar(g);
  if (p.frutos) p.frutos(g, azar, x, y);
  const adelante = crearFoliolos(p.tonos);
  for (const f of hojas) {
    if (!f.atras) fronda(g, adelante, azar, x, y, f.a, f.largo, { ...p, caida: f.caida, luz: f.luz });
  }
  adelante.pintar(g);
}

/** El tallo de una palma, con sus anillos. */
function estipe(g, azar, x0, y0, x1, y1, comba, grosor, corteza, anillos = 9) {
  const centro = rama(g, x0, y0, (x0 + x1) / 2 + comba, (y0 + y1) / 2, x1, y1, grosor, grosor * 0.72, corteza);
  g.strokeStyle = corteza.sombra;
  g.globalAlpha = 0.5;
  g.lineWidth = 1.3;
  const largo = Math.hypot(x1 - x0, y1 - y0);
  for (let d = anillos; d < largo; d += anillos * (0.8 + azar() * 0.5)) {
    const c = centro[Math.min(centro.length - 1, Math.floor((d / largo) * centro.length))];
    g.beginPath();
    g.moveTo(c.x - c.nx * c.w, c.y - c.ny * c.w);
    g.quadraticCurveTo(c.x, c.y + 2.5, c.x + c.nx * c.w, c.y + c.ny * c.w);
    g.stroke();
  }
  g.globalAlpha = 1;
}

function racimo(g, azar, x, y, { cuantos, radio, colores, ancho, alto }) {
  for (let i = 0; i < cuantos; i++) {
    const fx = x + (azar() - 0.5) * ancho * (1 - (i / cuantos) * 0.5);
    const fy = y + azar() * alto;
    g.fillStyle = colores[Math.floor(azar() * colores.length)];
    g.beginPath();
    g.arc(fx, fy, radio * (0.8 + azar() * 0.4), 0, TAU);
    g.fill();
  }
}

/** Naidí: varios tallos delgados que salen juntos, con las hojas colgando. */
function pintarNaidi(g, w, h, azar) {
  const suelo = h - 6;
  const tallos = [
    { pie: -26, x: -78, alto: 0.6, largo: 118 },
    { pie: 22, x: 86, alto: 0.7, largo: 124 },
    { pie: -4, x: 6, alto: 0.84, largo: 140 },
  ];
  for (const t of tallos) {
    const x0 = w / 2 + t.pie;
    const x1 = w / 2 + t.x;
    const y1 = suelo - h * t.alto;
    estipe(g, azar, x0, suelo + 4, x1, y1 + 34, (t.x - t.pie) * 0.25, 9, CORTEZAS.gris, 13);
    // El capitel verde y liso, justo debajo de las hojas.
    rama(g, x1, y1 + 38, x1, y1 + 18, x1, y1, 10, 7, { sombra: '#2c4a22', medio: '#5d8a38', luz: '#b4cf62' });
    penacho(g, azar, x1, y1, {
      hojas: 11,
      largo: t.largo,
      caida: 0.36,
      foliolo: 46,
      colgar: 0.7,
      desorden: 0.08,
      tonos: VERDES.palma,
      frutos(g2, azar2, x, y) {
        // Racimos morados que cuelgan bajo el capitel.
        for (const lado of [-1, 1]) {
          g2.strokeStyle = '#6d5a2d';
          g2.lineWidth = 1.2;
          for (let k = 0; k < 7; k++) {
            g2.beginPath();
            g2.moveTo(x, y + 36);
            g2.quadraticCurveTo(x + lado * (10 + k * 3), y + 40, x + lado * (8 + k * 4), y + 62 + azar2() * 16);
            g2.stroke();
          }
          racimo(g2, azar2, x + lado * 20, y + 52, { cuantos: 26, radio: 2.2, colores: ['#3b1d4a', '#55296a', '#2a1436'], ancho: 30, alto: 26 });
        }
      },
    });
  }
}

/** Chontaduro: tallo recto con anillos de espinas y racimos rojos y naranjas. */
function pintarChontaduro(g, w, h, azar) {
  const suelo = h - 6;
  const x0 = w / 2;
  const x1 = w / 2 + 8;
  const y1 = suelo - h * 0.76;
  estipe(g, azar, x0, suelo + 4, x1, y1, -12, 15, CORTEZAS.palma, 15);
  // Anillos de espinas oscuras.
  g.strokeStyle = 'rgba(25, 18, 12, 0.75)';
  g.lineWidth = 1;
  for (let y = suelo - 20; y > y1 + 30; y -= 30 + azar() * 8) {
    const x = x0 + ((x1 - x0) * (suelo - y)) / (suelo - y1) - 5;
    for (let k = 0; k < 12; k++) {
      const px = x - 8 + azar() * 22;
      g.beginPath();
      g.moveTo(px, y + azar() * 9);
      g.lineTo(px + (azar() - 0.5) * 7, y + 8 + azar() * 9);
      g.stroke();
    }
  }
  penacho(g, azar, x1, y1, {
    hojas: 15,
    largo: 168,
    caida: 0.5,
    foliolo: 50,
    colgar: 0.46,
    desorden: 0.3,
    tonos: VERDES.palma,
    frutos(g2, azar2, x, y) {
      for (const [dx, dy] of [[-22, 34], [20, 40], [0, 56]]) {
        g2.strokeStyle = '#7a6a33';
        g2.lineWidth = 3;
        g2.beginPath();
        g2.moveTo(x, y + 6);
        g2.quadraticCurveTo(x + dx * 1.3, y + dy * 0.4, x + dx, y + dy);
        g2.stroke();
        racimo(g2, azar2, x + dx, y + dy, { cuantos: 34, radio: 4, colores: ['#d8421c', '#f08a1c', '#f2b01e', '#b8320f', '#e86a1a'], ancho: 30, alto: 42 });
      }
    },
  });
}

/** Palma de coco: tallo curvo, inclinado hacia el agua, y hojas largas. */
function pintarCoco(g, w, h, azar) {
  const suelo = h - 6;
  const x0 = w / 2 - 40;
  const x1 = w / 2 + 44;
  const y1 = suelo - h * 0.7;
  estipe(g, azar, x0, suelo + 4, x1, y1, -64, 19, CORTEZAS.gris, 11);
  penacho(g, azar, x1, y1, {
    hojas: 16,
    largo: 180,
    caida: 0.42,
    foliolo: 44,
    colgar: 0.34,
    desorden: 0.1,
    tonos: VERDES.palma,
    frutos(g2, azar2, x, y) {
      racimo(g2, azar2, x - 4, y + 8, { cuantos: 7, radio: 9, colores: ['#7c8a2e', '#9a8a34', '#5e7426', '#b09a44'], ancho: 44, alto: 18 });
    },
  });
}

// ---------- Yarumo ----------

/** Una hoja de yarumo: una mano abierta de lóbulos, plateada por debajo. */
function hojaDeYarumo(hojas, azar, x, y, radio, tono) {
  const lobulos = 9;
  const achatado = 0.45 + azar() * 0.45;
  const giro = azar() * TAU;
  for (let i = 0; i < lobulos; i++) {
    const a = giro + (i / lobulos) * TAU;
    const largo = radio * (0.5 + 0.12 * Math.cos(a - giro));
    const px = x + Math.cos(a) * largo;
    const py = y + Math.sin(a) * largo * achatado;
    const inclinado = Math.atan2(Math.sin(a) * achatado, Math.cos(a));
    hojas.poner(tono + (azar() - 0.5) * 0.08, px, py, largo, largo * 0.3 * (0.5 + achatado * 0.5), inclinado);
  }
}

function pintarYarumo(g, w, h, azar) {
  const suelo = h - 6;
  const x0 = w / 2;
  const corteza = CORTEZAS.clara;
  const alto = h * 0.6;
  const cima = { x: x0 + 10, y: suelo - alto };
  const tronco = rama(g, x0, suelo + 4, x0 - 14, suelo - alto / 2, cima.x, cima.y, 13, 8, corteza);
  // Las cicatrices en anillo que dejan las hojas al caer.
  g.strokeStyle = corteza.sombra;
  g.globalAlpha = 0.45;
  g.lineWidth = 1.2;
  for (let i = 1; i < tronco.length; i++) {
    for (const k of [0, 0.5]) {
      const a = tronco[i - 1];
      const b = tronco[i];
      const y = a.y + (b.y - a.y) * k;
      const x = a.x + (b.x - a.x) * k;
      g.beginPath();
      g.moveTo(x - b.w, y);
      g.lineTo(x + b.w, y);
      g.stroke();
    }
  }
  g.globalAlpha = 1;

  // Ramas en candelabro: salen casi horizontales y se curvan hacia arriba.
  const puntas = [{ x: cima.x, y: cima.y - 60 }];
  const ramas = [
    [0.52, -1, 120, 150],
    [0.62, 1, 126, 140],
    [0.74, -1, 96, 130],
    [0.82, 1, 104, 124],
    [0.92, -1, 60, 110],
  ];
  for (const [donde, lado, ancho, sube] of ramas) {
    const c = tronco[Math.floor(donde * (tronco.length - 1))];
    const fin = { x: c.x + lado * ancho * (0.85 + azar() * 0.3), y: c.y - sube * (0.8 + azar() * 0.4) };
    rama(g, c.x, c.y, c.x + lado * ancho * 0.9, c.y - 6, fin.x, fin.y, 7, 3.5, corteza);
    puntas.push(fin);
  }
  rama(g, cima.x, cima.y + 4, cima.x + 4, cima.y - 30, cima.x, cima.y - 60, 8, 4, corteza);

  // En cada punta, un ramillete de hojas grandes. Algunas muestran el envés.
  const verdes = crearHojas(VERDES.yarumo);
  const tallitos = [];
  for (const p of puntas) {
    for (let i = 0; i < 9; i++) {
      const a = azar() * TAU;
      const d = 18 + azar() * 46;
      const x = Math.min(Math.max(p.x + Math.cos(a) * d * 1.15, 44), w - 44);
      const y = Math.max(p.y + Math.sin(a) * d * 0.8 - 8, 44);
      const alSol = luzDeBola(Math.cos(a) * 0.8, Math.sin(a) * 0.8);
      const enves = azar() < 0.16;
      tallitos.push([p.x, p.y, x, y]);
      hojaDeYarumo(verdes, azar, x, y, 34 + azar() * 12, enves ? 0.82 + azar() * 0.16 : 0.12 + alSol * 0.56);
    }
  }
  g.strokeStyle = '#8a8f5a';
  g.lineWidth = 1.6;
  for (const [a, b, c, d] of tallitos) {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d);
    g.stroke();
  }
  verdes.pintar(g);
}

// ---------- Hojas anchas: plátano y heliconia ----------

/**
 * Una hoja grande de plátano o de heliconia: el nervio central se arquea y la
 * lámina se abre a los lados, con sus venas y, a veces, rasgada por el viento.
 */
function hojaAncha(g, azar, x0, y0, angulo, largo, ancho, { caida = 0.3, luz = 1, tonos = VERDES.palma, rasgada = 0.5 } = {}) {
  const dx = Math.cos(angulo);
  const dy = -Math.sin(angulo);
  const x2 = x0 + dx * largo;
  const y2 = y0 + dy * largo + caida * largo;
  const cx = x0 + dx * largo * 0.55;
  const cy = y0 + dy * largo * 0.55 - largo * 0.12;
  const n = 22;
  const izq = [];
  const der = [];
  const nervio = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const u = 1 - t;
    const x = u * u * x0 + 2 * u * t * cx + t * t * x2;
    const y = u * u * y0 + 2 * u * t * cy + t * t * y2;
    const tx = 2 * u * (cx - x0) + 2 * t * (x2 - cx);
    const ty = 2 * u * (cy - y0) + 2 * t * (y2 - cy);
    const l = Math.hypot(tx, ty) || 1;
    // El pecíolo no tiene lámina; después la hoja se abre y cierra en punta.
    const s = Math.max(0, (t - 0.16) / 0.84);
    const mitad = (ancho / 2) * Math.sin(Math.PI * s ** 0.62) ** 0.8;
    // Rasgaduras: cortes hacia el nervio.
    const corte = (lado) => (azar() < rasgada * 0.35 && s > 0.15 && s < 0.9 ? 0.45 + azar() * 0.3 : 1) * lado;
    nervio.push([x, y]);
    izq.push([x - (ty / l) * mitad * corte(1), y + (tx / l) * mitad * corte(1)]);
    der.push([x + (ty / l) * mitad * corte(1), y - (tx / l) * mitad * corte(1)]);
  }

  const tono = (v) => tonos[Math.max(0, Math.min(tonos.length - 1, Math.floor(v * tonos.length)))];
  // La mitad que mira a la luz es más clara que la otra.
  const alSol = Math.max(0, -dy * 0.6 + dx * 0.4);
  g.fillStyle = tono(luz * (0.36 + 0.3 * alSol));
  relleno(g, izq, nervio);
  g.fillStyle = tono(luz * (0.52 + 0.36 * alSol));
  relleno(g, nervio, der);

  // Venas.
  g.strokeStyle = tono(luz * 0.24);
  g.globalAlpha = 0.45;
  g.lineWidth = 0.9;
  g.beginPath();
  for (let i = 4; i < n; i++) {
    const hacia = Math.min(n, i + 2);
    g.moveTo(nervio[i][0], nervio[i][1]);
    g.lineTo(izq[hacia][0], izq[hacia][1]);
    g.moveTo(nervio[i][0], nervio[i][1]);
    g.lineTo(der[hacia][0], der[hacia][1]);
  }
  g.stroke();
  g.globalAlpha = 1;

  // Nervio central.
  g.strokeStyle = tono(Math.min(0.95, luz * 0.9));
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(x0, y0);
  g.quadraticCurveTo(cx, cy, x2, y2);
  g.stroke();
}

function pintarPlatano(g, w, h, azar) {
  const suelo = h - 6;
  const matas = [
    { x: w / 2 - 78, alto: 0.34, hojas: 8, largo: 150 },
    { x: w / 2 + 62, alto: 0.3, hojas: 7, largo: 135 },
    { x: w / 2 - 4, alto: 0.48, hojas: 10, largo: 185 },
  ];
  for (const m of matas) {
    const cima = suelo - h * m.alto;
    // El falso tallo, verde y grueso.
    rama(g, m.x, suelo + 4, m.x + 4, (suelo + cima) / 2, m.x, cima, 26, 15, { sombra: '#28401f', medio: '#5d8236', luz: '#b5c866' });
    const hojas = [];
    for (let i = 0; i < m.hojas; i++) {
      const a = (0.04 + (i / (m.hojas - 1)) * 0.92) * Math.PI + (azar() - 0.5) * 0.2;
      hojas.push({ a, orden: Math.abs(Math.cos(a)) });
    }
    // Primero las de los lados, que quedan detrás de las centrales.
    hojas.sort((a, b) => b.orden - a.orden);
    for (const { a } of hojas) {
      hojaAncha(g, azar, m.x, cima + 8, a, m.largo * (0.8 + azar() * 0.35), 58 + azar() * 16, {
        caida: 0.28 + Math.abs(Math.cos(a)) * 0.3,
        luz: 0.8 + 0.3 * Math.cos(a - 0.7),
        rasgada: 0.8,
      });
    }
  }
}

function pintarHeliconia(g, w, h, azar) {
  const suelo = h - 6;
  const tallos = 11;
  const orden = [];
  for (let i = 0; i < tallos; i++) {
    const f = i / (tallos - 1);
    orden.push({ f, x: w / 2 + (f - 0.5) * 120 + (azar() - 0.5) * 20, a: (0.72 - f * 0.44) * Math.PI + (azar() - 0.5) * 0.18, centro: Math.abs(f - 0.5) });
  }
  orden.sort((a, b) => b.centro - a.centro);
  for (const t of orden) {
    const alto = h * (0.3 + azar() * 0.26);
    const cima = { x: t.x + Math.cos(t.a) * alto * 0.4, y: suelo - alto };
    g.strokeStyle = '#4f7a34';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(t.x, suelo + 4);
    g.quadraticCurveTo(t.x, suelo - alto * 0.6, cima.x, cima.y);
    g.stroke();
    hojaAncha(g, azar, cima.x, cima.y, t.a, 150 + azar() * 60, 50 + azar() * 16, {
      caida: 0.16 + azar() * 0.2,
      luz: 0.78 + 0.34 * Math.cos(t.a - 0.7),
      rasgada: 0.15,
      tonos: VERDES.claro,
    });
    // Algunas llevan su flor: brácteas rojas con borde amarillo, colgando.
    if (azar() < 0.42) {
      const fx = t.x + (azar() - 0.5) * 50;
      let fy = suelo - alto * (0.55 + azar() * 0.3);
      g.strokeStyle = '#7d2a14';
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(fx, fy - 20);
      g.lineTo(fx, fy + 70);
      g.stroke();
      for (let k = 0; k < 6; k++, fy += 13) {
        const lado = k % 2 ? 1 : -1;
        g.fillStyle = '#d8301c';
        g.beginPath();
        g.moveTo(fx, fy);
        g.quadraticCurveTo(fx + lado * 16, fy - 4, fx + lado * 30, fy - 14);
        g.quadraticCurveTo(fx + lado * 16, fy + 10, fx, fy + 9);
        g.fill();
        g.strokeStyle = '#f2b01e';
        g.lineWidth = 1.6;
        g.beginPath();
        g.moveTo(fx + lado * 4, fy + 8);
        g.quadraticCurveTo(fx + lado * 16, fy + 9, fx + lado * 30, fy - 14);
        g.stroke();
      }
    }
  }
}

// ---------- Monte bajo ----------

/** Rastrojo de orilla: matas, helechos, hojas grandes y pasto, hasta el suelo. */
function pintarMonte(g, w, h, azar) {
  const suelo = h - 6;
  // Atrás, una loma de matas en media sombra, llena hasta el suelo.
  const atras = crearHojas(VERDES.oscuro);
  const loma = [];
  for (let x = 44; x <= w - 44; x += 30) {
    const alto = (0.34 + 0.34 * Math.sin((x / w) * Math.PI)) * h * (0.75 + azar() * 0.35);
    const r = 36 + azar() * 22;
    loma.push({ x: x + (azar() - 0.5) * 14, y: Math.max(suelo - alto, r + 16), r });
  }
  g.fillStyle = VERDES.oscuro[1];
  g.beginPath();
  g.moveTo(12, suelo + 6);
  g.lineTo(12, suelo - 30);
  for (const m of loma) g.lineTo(m.x, m.y);
  g.lineTo(w - 12, suelo - 30);
  g.lineTo(w - 12, suelo + 6);
  g.fill();
  for (const m of loma) {
    fondoDeMata(g, m.x, m.y, m.r, VERDES.oscuro[1]);
    mata(atras, azar, m.x, m.y, m.r, { luz: 0.8 + azar() * 0.3, hoja: 6 });
    // Más matas por debajo, para que la loma no quede lisa.
    for (let y = m.y + m.r; y < suelo - 20; y += m.r * 1.1) {
      mata(atras, azar, m.x + (azar() - 0.5) * 30, y, m.r * 0.8, { luz: 0.45 + azar() * 0.35, hoja: 6, densidad: 0.7 });
    }
  }
  atras.pintar(g);

  // Hojas grandes asomando.
  for (let i = 0; i < 7; i++) {
    const x = 70 + azar() * (w - 140);
    const a = (0.25 + azar() * 0.5) * Math.PI;
    hojaAncha(g, azar, x, suelo - 60 - azar() * 90, a, 110 + azar() * 70, 40 + azar() * 16, { caida: 0.2 + azar() * 0.25, luz: 0.7 + azar() * 0.4, rasgada: 0.2, tonos: VERDES.claro });
  }

  // Adelante, matas más claras y helechos.
  const adelante = crearHojas(VERDES.claro);
  const matas = [];
  for (let x = 44; x < w - 40; x += 26) {
    const r = 28 + azar() * 18;
    matas.push({ x: x + (azar() - 0.5) * 16, y: suelo - 26 - azar() * 110 * Math.sin((x / w) * Math.PI), r });
  }
  matas.sort((a, b) => a.y - b.y);
  for (const m of matas) {
    fondoDeMata(g, m.x, m.y, m.r, VERDES.hondo[2]);
    mata(adelante, azar, m.x, m.y, m.r, { luz: 0.75 + azar() * 0.4, hoja: 6.5 });
  }
  adelante.pintar(g);

  const helechos = crearFoliolos(VERDES.palma);
  for (let i = 0; i < 16; i++) {
    const x = 40 + azar() * (w - 80);
    const a = (0.15 + azar() * 0.7) * Math.PI;
    fronda(g, helechos, azar, x, suelo - 6 - azar() * 30, a, 70 + azar() * 50, { caida: 0.35, foliolo: 17, colgar: 0.1, luz: 0.7 + azar() * 0.45, desorden: 0.05, raquis: '#6f8a3a' });
  }
  helechos.pintar(g);

  // Pasto alto en el borde.
  for (let i = 0; i < 150; i++) {
    const x = 8 + azar() * (w - 16);
    g.strokeStyle = VERDES.palma[5 + Math.floor(azar() * 12)];
    g.lineWidth = 1 + azar() * 1.2;
    g.beginPath();
    g.moveTo(x, suelo + 6);
    g.quadraticCurveTo(x + (azar() - 0.5) * 12, suelo - 26, x + (azar() - 0.5) * 34, suelo - 30 - azar() * 46);
    g.stroke();
  }
}

// ---------- Espesura ----------

/**
 * Un tramo de selva cerrada, visto de frente: una pared de follaje en sombra,
 * con unos troncos y unas palmas asomando. Va detrás de los árboles sueltos,
 * para que entre tronco y tronco se vea monte y no cielo.
 */
function pintarEspesura(g, w, h, azar, p) {
  const suelo = h - 6;
  const fase = azar() * TAU;
  // Altura de la masa a lo ancho: ondulada, y cayendo en las puntas.
  const perfil = (x) => {
    const u = x / w;
    const onda = 0.5 + 0.3 * Math.sin(u * p.ondas * TAU + fase) + 0.2 * Math.sin(u * p.ondas * 2.7 * TAU + fase * 2);
    return (p.base + p.vaiven * onda) * Math.sin(Math.PI * u) ** 0.8 * h;
  };

  // 1. El fondo macizo: lo más hondo del monte, casi negro.
  g.fillStyle = VERDES.fondo[0];
  g.beginPath();
  g.moveTo(30, suelo + 6);
  for (let x = 30; x <= w - 30; x += 8) g.lineTo(x, suelo - perfil(x) * 0.9);
  g.lineTo(w - 30, suelo + 6);
  g.fill();

  // 2. Matas de atrás, en sombra, hasta el borde de arriba.
  const atras = crearHojas(VERDES.fondo);
  for (let x = 46; x < w - 46; x += 24 + azar() * 10) {
    const alto = perfil(x);
    const r = 30 + azar() * 22;
    for (let y = suelo - alto + r * 0.7; y < suelo - 20; y += r * (0.9 + azar() * 0.5)) {
      const enAlto = 1 - (y - (suelo - alto)) / alto;
      mata(atras, azar, x + (azar() - 0.5) * 24, Math.max(y, r + 12), r, { luz: 0.5 + 0.7 * enAlto, hoja: 6, densidad: 0.5 });
    }
  }
  atras.pintar(g);

  // 3. Troncos delgados que se pierden en la sombra, y bejucos.
  for (let i = 0; i < p.troncos; i++) {
    const x = 50 + azar() * (w - 100);
    const alto = perfil(x) * (0.55 + azar() * 0.3);
    rama(g, x, suelo + 4, x + (azar() - 0.5) * 30, suelo - alto / 2, x + (azar() - 0.5) * 40, suelo - alto, 7 + azar() * 6, 3, azar() < 0.5 ? CORTEZAS.gris : CORTEZAS.parda);
  }

  // 4. Palmas pequeñas asomando sobre el monte.
  for (let i = 0; i < p.palmas; i++) {
    const x = 110 + azar() * (w - 220);
    const y = Math.max(suelo - perfil(x) - 8 - azar() * 26, 96);
    estipe(g, azar, x + (azar() - 0.5) * 24, suelo - perfil(x) * 0.5, x, y, 6, 6, CORTEZAS.palma, 12);
    penacho(g, azar, x, y, { hojas: 11, largo: 84, caida: 0.44, foliolo: 26, colgar: 0.5, desorden: 0.14, tonos: VERDES.palma });
  }

  // 5. Matas de adelante: reciben algo de luz arriba y quedan oscuras abajo.
  const adelante = crearHojas(p.tonos);
  const matas = [];
  for (let x = 40; x < w - 40; x += 22 + azar() * 12) {
    const alto = perfil(x) * (0.5 + azar() * 0.42);
    const r = 26 + azar() * 22;
    for (let y = suelo - alto; y < suelo - 16; y += r * (1 + azar() * 0.7)) {
      const enAlto = 1 - (y - (suelo - alto)) / alto;
      matas.push({ x: x + (azar() - 0.5) * 26, y: Math.max(y, r + 12), r, luz: 0.3 + 0.62 * enAlto + azar() * 0.2 });
    }
  }
  matas.sort((a, b) => b.y - a.y);
  for (const m of matas) {
    fondoDeMata(g, m.x, m.y, m.r, p.tonos[1], 0.8);
    mata(adelante, azar, m.x, m.y, m.r, { luz: m.luz, hoja: 6.2, densidad: 0.9 });
  }
  for (let i = 0; i < 7; i++) {
    const x = 60 + azar() * (w - 120);
    const y = suelo - perfil(x) * (0.5 + azar() * 0.4);
    bejuco(g, azar, x, y, x + (azar() - 0.5) * 80, Math.min(suelo, y + 80 + azar() * 130), adelante);
  }
  adelante.pintar(g);

  // 6. Al pie, hojas grandes y helechos.
  for (let i = 0; i < p.hojas; i++) {
    const x = 70 + azar() * (w - 140);
    const a = (0.2 + azar() * 0.6) * Math.PI;
    hojaAncha(g, azar, x, suelo - 20 - azar() * 90, a, 90 + azar() * 60, 34 + azar() * 14, { caida: 0.2 + azar() * 0.25, luz: 0.55 + azar() * 0.4, rasgada: 0.2, tonos: VERDES.claro });
  }
  const helechos = crearFoliolos(VERDES.palma);
  for (let i = 0; i < p.hojas * 2; i++) {
    const x = 40 + azar() * (w - 80);
    const a = (0.15 + azar() * 0.7) * Math.PI;
    fronda(g, helechos, azar, x, suelo - 4 - azar() * 50, a, 60 + azar() * 50, { caida: 0.35, foliolo: 16, colgar: 0.1, luz: 0.55 + azar() * 0.4, desorden: 0.05, raquis: '#5d7a34' });
  }
  helechos.pintar(g);
}

// ---------- Mangle ----------

/** Mangle rojo: copa baja y tupida sobre un enredo de raíces en arco. */
function pintarMangle(g, w, h, azar) {
  const suelo = h - 6;
  const corteza = CORTEZAS.rojiza;
  const troncos = [
    { x: w * 0.3, y: suelo - h * 0.4 },
    { x: w * 0.56, y: suelo - h * 0.46 },
    { x: w * 0.76, y: suelo - h * 0.38 },
  ];

  // La copa: una sola masa baja y ancha que cubre los tres troncos.
  const matas = [];
  const copa = { x: w * 0.53, y: h * 0.27, rx: w * 0.4, ry: h * 0.2 };
  for (let i = 0; i < 64; i++) {
    const a = azar() * TAU;
    const d = Math.sqrt(azar());
    const r = 24 + azar() * 22;
    const nx = Math.cos(a) * d;
    const ny = Math.sin(a) * d;
    matas.push({
      x: Math.min(Math.max(copa.x + nx * copa.rx, r + 14), w - r - 14),
      y: Math.max(copa.y + ny * copa.ry + Math.abs(nx) * h * 0.07, r + 14),
      r,
      luz: 0.38 + 0.8 * luzDeBola(nx * 0.9, ny * 0.9),
      atras: azar() < 0.22,
    });
  }
  const atras = crearHojas(VERDES.fondo);
  for (const m of matas) {
    if (!m.atras) continue;
    fondoDeMata(g, m.x, m.y, m.r, VERDES.fondo[1]);
    mata(atras, azar, m.x, m.y, m.r, { luz: m.luz, hoja: 4.6 });
  }
  atras.pintar(g);

  // Raíces: arcos que bajan del tronco al agua, unos detrás de otros.
  for (const t of troncos) {
    rama(g, t.x, t.y + h * 0.16, t.x + 5, t.y, t.x, t.y - h * 0.16, 15, 8, corteza);
    const raices = 13;
    for (let i = 0; i < raices; i++) {
      const lado = i % 2 ? 1 : -1;
      const abre = (18 + azar() * w * 0.15) * lado;
      const sale = t.y + h * (0.02 + azar() * 0.14);
      rama(g, t.x, sale, t.x + abre * 0.9, sale + 6, t.x + abre, suelo + 4, 6.5, 3.2, corteza);
      // Una raíz hija que se abre a medio camino.
      if (azar() < 0.6) {
        const mx = t.x + abre * 0.72;
        const my = sale + (suelo - sale) * 0.42;
        rama(g, mx, my, mx + lado * 22, my + 10, mx + lado * (20 + azar() * 22), suelo + 4, 4, 2.2, corteza);
      }
    }
  }

  const adelante = crearHojas(VERDES.mangle);
  matas.sort((a, b) => b.y - a.y);
  for (const m of matas) {
    if (m.atras) continue;
    fondoDeMata(g, m.x, m.y, m.r, VERDES.mangle[2], 0.9);
    mata(adelante, azar, m.x, m.y, m.r, { luz: m.luz, hoja: 4.6, densidad: 1.1 });
  }
  adelante.pintar(g);
}

// ---------- La lámina completa ----------

const PINTORES = {
  copaRedonda: (g, w, h, azar) => arbol(g, w, h, azar, ARBOLES.copaRedonda),
  copaAncha: (g, w, h, azar) => arbol(g, w, h, azar, ARBOLES.copaAncha),
  copaAlta: (g, w, h, azar) => arbol(g, w, h, azar, ARBOLES.copaAlta),
  copaRala: (g, w, h, azar) => arbol(g, w, h, azar, ARBOLES.copaRala),
  ceiba: (g, w, h, azar) => arbol(g, w, h, azar, ARBOLES.ceiba),
  naidi: pintarNaidi,
  chontaduro: pintarChontaduro,
  coco: pintarCoco,
  yarumo: pintarYarumo,
  platano: pintarPlatano,
  heliconia: pintarHeliconia,
  monte: pintarMonte,
  mangle: pintarMangle,
  espesura: (g, w, h, azar) => pintarEspesura(g, w, h, azar, { base: 0.5, vaiven: 0.44, ondas: 2.3, troncos: 9, palmas: 2, hojas: 5, tonos: VERDES.oscuro }),
  rastrojo: (g, w, h, azar) => pintarEspesura(g, w, h, azar, { base: 0.34, vaiven: 0.4, ondas: 3.4, troncos: 4, palmas: 4, hojas: 12, tonos: VERDES.hondo }),
};

/** Borde vacío de cada celda, en píxeles: evita que una planta se cuele en la vecina. */
const BORDE = 8;

/**
 * El recorte de una planta dentro de la lámina, en coordenadas de textura:
 * { u0, v0 } es la esquina de abajo a la izquierda (el pie) y { u1, v1 } la de
 * arriba a la derecha.
 */
export function recorte(nombre) {
  const c = CELDAS[nombre];
  return {
    u0: (c.x + BORDE) / LAMINA.ancho,
    u1: (c.x + c.w - BORDE) / LAMINA.ancho,
    v0: 1 - (c.y + c.h - BORDE - 5) / LAMINA.alto,
    v1: 1 - (c.y + BORDE) / LAMINA.alto,
  };
}

/**
 * Pinta la lámina con todas las plantas. Entre planta y planta llama a
 * `pausa()`, para no dejar la página quieta mientras pinta. Devuelve el canvas.
 */
export async function pintarLamina(pausa = () => Promise.resolve()) {
  const lienzo = document.createElement('canvas');
  lienzo.width = LAMINA.ancho;
  lienzo.height = LAMINA.alto;
  const g = lienzo.getContext('2d');
  g.lineCap = 'round';
  g.lineJoin = 'round';

  let semilla = 41;
  for (const nombre of Object.keys(ESPECIES)) {
    const celda = CELDAS[nombre];
    const w = celda.w - BORDE * 2;
    const h = celda.h - BORDE * 2;
    g.save();
    g.translate(celda.x + BORDE, celda.y + BORDE);
    g.beginPath();
    g.rect(0, 0, w, h);
    g.clip();
    PINTORES[nombre](g, w, h, azarCon(semilla));
    g.restore();
    semilla += 17;
    await pausa();
  }
  return lienzo;
}
