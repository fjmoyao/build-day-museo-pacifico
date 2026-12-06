// Lógica pura del tejido de werregue: cómo crece el canasto puntada a puntada,
// de qué color sale cada una y qué forma toma al levantarse. No toca la
// pantalla: se prueba con Node.
//
// El canasto se teje en espiral, desde el nudo del centro hacia afuera. Cada
// vuelta tiene el mismo número de puntadas. La tejedora elige el tinte; el
// dibujo se arma solo, repetido alrededor: con cada tinte nuevo empieza una
// franja con su figura (rombos, escalera o dientes) sobre la fibra cruda.

export const TINTES = [
  { id: 'crudo', nombre: 'Fibra cruda', color: '#e6d3a3', sombra: '#b89c66' },
  { id: 'achiote', nombre: 'Achiote', color: '#c9552b', sombra: '#8a3418' },
  { id: 'barro', nombre: 'Barro', color: '#2c1c14', sombra: '#120a06' },
];

export const FIGURAS = ['rombos', 'escalera', 'dientes'];

export const TEJIDO = {
  // Puntadas por vuelta y cuántas veces se repite la figura alrededor.
  sectores: 48,
  repeticiones: 6,
  // Vueltas que tiene el canasto terminado.
  vueltas: 11,
  // De esas, cuántas forman el asiento; las demás levantan la pared.
  asiento: 3.5,
};

function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

/** Cuánto giró el dedo entre dos ángulos, por el camino más corto (entre -π y π). */
export function barrido(antes, ahora) {
  let d = (ahora - antes) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Si una puntada lleva tinte o queda en fibra cruda. `paso` es su lugar dentro
 * de la figura (de 0 a `ancho` - 1) e `hilera`, cuántas vueltas lleva la franja.
 */
export function enFigura(figura, paso, hilera, ancho) {
  const centro = Math.abs(paso + 0.5 - ancho / 2);
  if (figura === 'rombos') {
    // Crece y se cierra: 2, 4, 6, 4, 2 puntadas y una vuelta de descanso.
    const anchos = [2, 4, 6, 4, 2, 0];
    return centro < anchos[hilera % anchos.length] / 2;
  }
  if (figura === 'escalera') {
    // Peldaños que suben de lado: cada vuelta se corren una puntada.
    return (((paso - hilera) % ancho) + ancho) % ancho < ancho / 2 - 1;
  }
  // Dientes: triángulos que se van afilando, y vuelven a empezar.
  const anchos = [6, 4, 2, 0];
  return centro < anchos[hilera % anchos.length] / 2;
}

/**
 * Un canasto en el telar. tejer(angulo) recibe cuánto giró el dedo (radianes)
 * y devuelve las puntadas nuevas; elegir(tinte) cambia el tinte de las que
 * siguen.
 */
export function crearTejido(opciones = {}) {
  const o = { ...TEJIDO, ...opciones };
  const total = Math.round(o.sectores * o.vueltas);
  const paso = (Math.PI * 2) / o.sectores;
  const anchoFigura = o.sectores / o.repeticiones;
  // De cada puntada se guarda el índice de su tinte.
  const puntadas = [];
  let resto = 0;
  let franja = { tinte: 0, figura: null, desde: 0 };
  let franjas = 0;

  function tinteDe(n) {
    if (franja.tinte === 0) return 0;
    const vuelta = Math.floor(n / o.sectores);
    const sector = n % o.sectores;
    return enFigura(franja.figura, sector % anchoFigura, vuelta - franja.desde, anchoFigura) ? franja.tinte : 0;
  }

  return {
    puntadas,
    total,
    sectores: o.sectores,
    vueltas: o.vueltas,

    /** Cambia el tinte. Con un tinte de color empieza una franja con la figura que sigue. */
    elegir(id) {
      const tinte = TINTES.findIndex((t) => t.id === id);
      if (tinte < 0 || tinte === franja.tinte) return false;
      const figura = tinte === 0 ? null : FIGURAS[franjas++ % FIGURAS.length];
      franja = { tinte, figura, desde: Math.floor(puntadas.length / o.sectores) };
      return true;
    },

    /** Teje lo que alcance con ese giro. Devuelve [{ n, vuelta, sector, tinte }]. */
    tejer(angulo) {
      const nuevas = [];
      if (puntadas.length >= total) return nuevas;
      // Un salto de más de media vuelta no es un giro del dedo: no se cuenta.
      resto += limitar(Math.abs(angulo), 0, Math.PI);
      while (resto >= paso && puntadas.length < total) {
        resto -= paso;
        const n = puntadas.length;
        const tinte = tinteDe(n);
        puntadas.push(tinte);
        nuevas.push({ n, vuelta: Math.floor(n / o.sectores), sector: n % o.sectores, tinte });
      }
      return nuevas;
    },

    get tinte() {
      return TINTES[franja.tinte].id;
    },
    get figura() {
      return franja.figura;
    },
    /** Vueltas tejidas, con fracción. */
    get avance() {
      return puntadas.length / o.sectores;
    },
    get terminado() {
      return puntadas.length >= total;
    },
  };
}

/**
 * La forma del canasto a `u` vueltas del centro. Con `levantado` en 0 es el
 * tejido plano, visto desde arriba; en 1, el canasto de pie: el asiento sigue
 * plano y la pared sube, se abomba y se cierra hacia la boca. Devuelve
 * { radio, alto }, donde 1 es el radio del tejido plano terminado.
 */
export function formaDelCanasto(u, levantado = 0, opciones = TEJIDO) {
  const { vueltas, asiento } = opciones;
  const plano = 0.035 + (0.965 * u) / vueltas;
  if (levantado <= 0) return { radio: plano, alto: 0 };

  const radioAsiento = 0.035 + (0.965 * asiento) / vueltas;
  let radio = plano;
  let alto = 0;
  if (u > asiento) {
    const s = (u - asiento) / (vueltas - asiento);
    // La panza queda a un tercio de la altura; la boca, un poco más cerrada.
    radio = radioAsiento * (1 + 0.62 * Math.sin(Math.PI * s ** 0.8) ** 0.9 - 0.1 * s);
    alto = 0.92 * s;
  }
  const t = limitar(levantado, 0, 1);
  return { radio: plano + (radio - plano) * t, alto: alto * t };
}
