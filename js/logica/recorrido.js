// Lógica pura del recorrido por la sala. No toca el DOM ni Three.js, así que se
// prueba con Node. Los puntos son { x, z } en metros sobre el piso; el centro de
// la sala es el origen.

/** Un toque es corto y casi sin movimiento. Lo demás es arrastrar. */
export const TOQUE = { distanciaMaxima: 12, duracionMaxima: 400 };

/** Límites de la mirada hacia arriba y hacia abajo, en radianes. */
export const MIRADA = { arriba: 0.75, abajo: -0.85, sensibilidad: 0.0052 };

/** Cuánto se acerca el visitante a barandas y pedestales, en metros. */
export const MARGEN_PARED = 0.6;
export const HOLGURA_OBRA = 0.45;

export function limitar(valor, minimo, maximo) {
  return Math.min(Math.max(valor, minimo), maximo);
}

export function distancia(a, b) {
  return Math.hypot(b.x - a.x, b.z - a.z);
}

/** ¿El gesto fue un toque (orden de caminar) y no un arrastre (mirar)? */
export function esToque(dx, dy, milisegundos) {
  return Math.hypot(dx, dy) <= TOQUE.distanciaMaxima && milisegundos <= TOQUE.duracionMaxima;
}

/** Nueva mirada después de arrastrar el dedo dx, dy píxeles. */
export function girarMirada(mirada, dx, dy, sensibilidad = MIRADA.sensibilidad) {
  // La escena sigue al dedo: arrastrar a la derecha gira la vista a la izquierda.
  return {
    rumbo: mirada.rumbo + dx * sensibilidad,
    inclinacion: limitar(mirada.inclinacion + dy * sensibilidad, MIRADA.abajo, MIRADA.arriba),
  };
}

/** Lleva un punto al interior de la sala, dejando un margen con las barandas. */
export function dentroDeSala(punto, sala, margen = MARGEN_PARED) {
  const mitadAncho = sala.ancho / 2 - margen;
  const mitadFondo = sala.fondo / 2 - margen;
  return {
    x: limitar(punto.x, -mitadAncho, mitadAncho),
    z: limitar(punto.z, -mitadFondo, mitadFondo),
  };
}

/**
 * Si el punto cae dentro de un obstáculo (un pedestal), lo saca al borde, del
 * lado desde donde viene el visitante.
 */
export function fueraDeObstaculos(punto, obstaculos, desde = null, holgura = HOLGURA_OBRA) {
  let p = { x: punto.x, z: punto.z };
  for (const o of obstaculos) {
    const radio = o.radio + holgura;
    let dx = p.x - o.x;
    let dz = p.z - o.z;
    let d = Math.hypot(dx, dz);
    if (d >= radio) continue;

    if (d < 1e-6) {
      // Justo en el centro: se sale hacia donde está el visitante.
      dx = desde ? desde.x - o.x : 0;
      dz = desde ? desde.z - o.z : 1;
      d = Math.hypot(dx, dz);
      if (d < 1e-6) {
        dx = 0;
        dz = 1;
        d = 1;
      }
    }
    p = { x: o.x + (dx / d) * radio, z: o.z + (dz / d) * radio };
  }
  return p;
}

/**
 * Recorta una caminata en línea recta para que no atraviese ningún obstáculo:
 * el visitante se detiene justo antes del primero que encuentre.
 */
export function recortarCamino(origen, destino, obstaculos, holgura = HOLGURA_OBRA) {
  const dx = destino.x - origen.x;
  const dz = destino.z - origen.z;
  const largo2 = dx * dx + dz * dz;
  if (largo2 < 1e-9) return { x: destino.x, z: destino.z };

  let tope = 1;
  for (const o of obstaculos) {
    const radio = o.radio + holgura;
    const fx = origen.x - o.x;
    const fz = origen.z - o.z;
    // Si ya está dentro del círculo (por ejemplo, frente a la obra), se le deja salir.
    if (fx * fx + fz * fz < radio * radio) continue;

    // Primer cruce del segmento con el círculo.
    const b = 2 * (fx * dx + fz * dz);
    const c = fx * fx + fz * fz - radio * radio;
    const discriminante = b * b - 4 * largo2 * c;
    if (discriminante <= 0) continue;
    const t = (-b - Math.sqrt(discriminante)) / (2 * largo2);
    if (t >= 0 && t < tope) tope = t;
  }
  return { x: origen.x + dx * tope, z: origen.z + dz * tope };
}

/** A dónde se camina de verdad cuando el visitante toca un punto. */
export function destinoValido(origen, punto, sala, obstaculos = []) {
  let p = dentroDeSala(punto, sala);
  p = fueraDeObstaculos(p, obstaculos, origen);
  p = recortarCamino(origen, p, obstaculos);
  return dentroDeSala(p, sala);
}

/** Arranque y llegada suaves. */
export function suavizar(t) {
  const u = limitar(t, 0, 1);
  return u * u * (3 - 2 * u);
}

/** Posición durante la caminata; avance va de 0 (origen) a 1 (destino). */
export function posicionCaminando(origen, destino, avance) {
  const s = suavizar(avance);
  return {
    x: origen.x + (destino.x - origen.x) * s,
    z: origen.z + (destino.z - origen.z) * s,
  };
}

/** Segundos que toma caminar entre dos puntos, a paso tranquilo. */
export function duracionCaminata(origen, destino, velocidad = 3.2) {
  return limitar(distancia(origen, destino) / velocidad, 0.35, 1.8);
}

/**
 * Rumbo (giro sobre el eje vertical) para mirar de un punto a otro. Con rumbo 0
 * se mira hacia -z; un rumbo positivo gira a la izquierda.
 */
export function rumboHacia(desde, hacia) {
  return Math.atan2(-(hacia.x - desde.x), -(hacia.z - desde.z));
}

/** Diferencia entre dos rumbos por el camino más corto, entre -π y π. */
export function giroMasCorto(desde, hacia) {
  let d = (hacia - desde) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/**
 * Dónde se para el visitante para ver una obra. La obra indica hacia dónde da
 * su frente con un vector { x, z }.
 */
export function puntoFrenteA(obra, distanciaDeLectura = 1.9) {
  const largo = Math.hypot(obra.frente.x, obra.frente.z) || 1;
  const punto = {
    x: obra.x + (obra.frente.x / largo) * distanciaDeLectura,
    z: obra.z + (obra.frente.z / largo) * distanciaDeLectura,
  };
  return { ...punto, rumbo: rumboHacia(punto, obra) };
}
