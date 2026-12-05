// Lógica del río que rodea la casa: el oleaje que se ve y las gotas que se
// oyen. Funciones puras, sin pantalla ni sonido.

/** Azar con semilla, para que el río se vea igual en cada visita. */
function azarCon(semilla) {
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
 * Alturas de un oleaje suave en una cuadrícula de lado × lado, entre -1 y 1.
 * Es una suma de ondas con un número entero de ciclos por baldosa, así que la
 * baldosa se repite sin costura en las dos direcciones.
 */
export function campoDeOleaje(lado, semilla = 1, cantidad = 28) {
  const azar = azarCon(semilla);
  const ondas = [];
  for (let i = 0; i < cantidad; i++) {
    // Más ciclos a lo ancho que a lo largo: rizos alargados, como los que deja
    // la corriente.
    let kx = Math.round((azar() * 2 - 1) * 9);
    const ky = Math.round((azar() * 2 - 1) * 4);
    if (kx === 0 && ky === 0) kx = 1;
    const ciclos = Math.hypot(kx, ky);
    ondas.push({ kx, ky, fase: azar() * Math.PI * 2, amplitud: 1 / ciclos ** 1.15 });
  }

  const alturas = new Float32Array(lado * lado);
  const paso = (Math.PI * 2) / lado;
  let maxima = 0;
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      let h = 0;
      for (const o of ondas) h += o.amplitud * Math.sin((o.kx * x + o.ky * y) * paso + o.fase);
      alturas[y * lado + x] = h;
      maxima = Math.max(maxima, Math.abs(h));
    }
  }
  for (let i = 0; i < alturas.length; i++) alturas[i] /= maxima;
  return alturas;
}

/**
 * Convierte un campo de alturas en un mapa de normales RGBA (0 a 255), listo
 * para una textura. La pendiente más fuerte del campo queda en `pendienteMaxima`
 * (1 equivale a 45 grados).
 */
export function normalesDeOleaje(alturas, lado, pendienteMaxima = 1) {
  const en = (x, y) => alturas[((y + lado) % lado) * lado + ((x + lado) % lado)];
  const pendientes = new Float32Array(lado * lado * 2);
  let maxima = 0;
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const dx = (en(x + 1, y) - en(x - 1, y)) / 2;
      const dy = (en(x, y + 1) - en(x, y - 1)) / 2;
      const i = (y * lado + x) * 2;
      pendientes[i] = dx;
      pendientes[i + 1] = dy;
      maxima = Math.max(maxima, Math.hypot(dx, dy));
    }
  }

  const escala = maxima > 0 ? pendienteMaxima / maxima : 0;
  const normales = new Uint8Array(lado * lado * 4);
  for (let i = 0; i < lado * lado; i++) {
    const nx = -pendientes[i * 2] * escala;
    const ny = -pendientes[i * 2 + 1] * escala;
    const largo = Math.hypot(nx, ny, 1);
    normales[i * 4] = Math.round((nx / largo / 2 + 0.5) * 255);
    normales[i * 4 + 1] = Math.round((ny / largo / 2 + 0.5) * 255);
    normales[i * 4 + 2] = Math.round((1 / largo / 2 + 0.5) * 255);
    normales[i * 4 + 3] = 255;
  }
  return normales;
}

/**
 * La próxima gota que suena en el agua: cuánto falta para la siguiente, su
 * tono, cuánto sube ese tono, cuánto dura, qué tan fuerte es (0 a 1) y de qué
 * lado suena (-1 izquierda, 1 derecha).
 */
export function siguienteGota(azar = Math.random) {
  return {
    espera: 0.45 + azar() ** 2 * 2.6,
    frecuencia: 520 + azar() * 780,
    subida: 1.25 + azar() * 0.5,
    duracion: 0.045 + azar() * 0.05,
    volumen: 0.35 + azar() * 0.65,
    lado: azar() * 1.4 - 0.7,
  };
}
