// Lógica de la casa del museo: sus medidas y dónde va cada pieza de la
// estructura (postes, techo, barandas, puerta, escalera, muelle y canoa).
// Funciones puras, sin pantalla: se prueban con Node.
//
// Las medidas van en metros. El centro del piso es el origen; x va a lo ancho
// de la sala, z a lo largo (la entrada queda hacia +z) e y es la altura sobre
// el piso.

/** Medidas de la sala. */
export const SALA = {
  ancho: 8,
  fondo: 12,
  altoAlero: 3.25,
  altoCumbrera: 4.8,
  altoOjos: 1.6,
  nivelRio: -1.6,
};

/** Punto por donde entra el visitante, mirando hacia el fondo de la sala. */
export const ENTRADA = { x: 0, z: SALA.fondo / 2 - 1.2 };

/** Cuánto vuela el techo más allá de los postes, a los lados y en las puntas. */
export const TECHO = { vuelo: 0.95, voladizo: 0.9 };

/** Altura de las barandas y de la pared del fondo. */
export const BARANDA = { alto: 0.98 };
export const PARED = { alto: 2.3 };

/** Cuánto baja el techo por cada metro que se aleja de la cumbrera. */
export function pendienteDelTecho(sala = SALA) {
  return (sala.altoCumbrera - sala.altoAlero) / (sala.ancho / 2);
}

/** Altura de la cara de abajo del techo a `x` metros del centro de la sala. */
export function alturaDelTecho(x, sala = SALA) {
  return sala.altoCumbrera - pendienteDelTecho(sala) * Math.abs(x);
}

/** Ancho de una ventana: lo que hay entre dos filas de postes. */
export function anchoDeVentana(sala = SALA, cuantasFilas = 5) {
  return sala.fondo / (cuantasFilas - 1);
}

/**
 * Dónde va cada pieza de la estructura:
 *  - filas: la z de cada fila de postes (cada fila lleva su cercha).
 *  - postes: [{ x, z }], uno a cada lado de cada fila.
 *  - pares: la z de cada pareja de palos inclinados del techo.
 *  - correas: [{ x, y }] de las varas que corren a lo largo del techo, para el
 *    lado de x positivo (el otro lado es su espejo). Van de la cumbrera al
 *    alero, a distancias iguales sobre la pendiente.
 *  - puerta: { x0, x1, z }, el hueco de la entrada.
 *  - barandas: [{ desde: { x, z }, hasta: { x, z } }], un tramo entre poste y
 *    poste; cierran los dos lados y el frente, menos la puerta.
 *  - escalera: [{ y, z }], los peldaños que bajan de la puerta al muelle.
 *  - muelle: { x0, x1, z0, z1, y }, la plataforma al pie de la escalera.
 *  - canoa: { x, z, rumbo }, amarrada al muelle.
 *  - ventanas: [{ x, z, lado }], el centro de cada vano abierto de los
 *    costados, entre poste y poste, por donde se ven la selva y el río. `lado`
 *    es -1 (río arriba) o 1 (río abajo). Van de la entrada hacia el fondo.
 */
export function armazon(sala = SALA) {
  const mitadAncho = sala.ancho / 2;
  const mitadFondo = sala.fondo / 2;

  const cuantasFilas = 5;
  const filas = [];
  for (let i = 0; i < cuantasFilas; i++) filas.push(-mitadFondo + (sala.fondo / (cuantasFilas - 1)) * i);
  const postes = filas.flatMap((z) => [{ x: -mitadAncho, z }, { x: mitadAncho, z }]);

  // Un par cada 75 cm, más o menos, de punta a punta del techo.
  const largoTecho = mitadFondo + TECHO.voladizo;
  const tramos = Math.round((largoTecho * 2 - 0.2) / 0.75);
  const pares = [];
  for (let i = 0; i <= tramos; i++) pares.push(-largoTecho + 0.1 + ((largoTecho * 2 - 0.2) / tramos) * i);

  // Una vara cada 40 cm de pendiente: a cada una se amarra una hilera de palma.
  const medio = mitadAncho + TECHO.vuelo;
  const pendiente = pendienteDelTecho(sala);
  const largoPendiente = Math.hypot(medio, pendiente * medio);
  const correas = [];
  for (let s = 0.4; s < largoPendiente - 0.05; s += 0.4) {
    const x = (s / largoPendiente) * medio;
    correas.push({ x, y: alturaDelTecho(x, sala) });
  }

  const puerta = { x0: ENTRADA.x - 1.1, x1: ENTRADA.x + 1.1, z: mitadFondo };

  const barandas = [];
  for (const x of [-mitadAncho, mitadAncho]) {
    for (let i = 0; i < filas.length - 1; i++) {
      barandas.push({ desde: { x, z: filas[i] }, hasta: { x, z: filas[i + 1] } });
    }
  }
  barandas.push({ desde: { x: -mitadAncho, z: mitadFondo }, hasta: { x: puerta.x0, z: mitadFondo } });
  barandas.push({ desde: { x: puerta.x1, z: mitadFondo }, hasta: { x: mitadAncho, z: mitadFondo } });

  // La escalera baja de la puerta a un muelle bajo, a medio metro del agua.
  const altoMuelle = sala.nivelRio + 0.5;
  const peldanos = 6;
  const escalera = [];
  for (let i = 1; i <= peldanos; i++) {
    escalera.push({ y: (altoMuelle * i) / (peldanos + 1), z: mitadFondo + 0.2 + i * 0.27 });
  }
  const z0 = mitadFondo + 0.2 + (peldanos + 1) * 0.27 - 0.14;
  const muelle = { x0: ENTRADA.x - 1.3, x1: ENTRADA.x + 1.3, z0, z1: z0 + 3, y: altoMuelle };

  // La canoa va atravesada en la punta del muelle, a la vista desde la puerta.
  const canoa = { x: ENTRADA.x - 0.2, z: muelle.z1 + 0.6, rumbo: Math.PI / 2 - 0.08 };

  const ventanas = [];
  for (const lado of [-1, 1]) {
    for (let i = filas.length - 1; i > 0; i--) {
      ventanas.push({ x: lado * mitadAncho, z: (filas[i] + filas[i - 1]) / 2, lado });
    }
  }

  return { filas, postes, pares, correas, puerta, barandas, escalera, muelle, canoa, ventanas };
}
