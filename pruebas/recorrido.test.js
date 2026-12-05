import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  esToque,
  girarMirada,
  MIRADA,
  dentroDeSala,
  fueraDeObstaculos,
  recortarCamino,
  destinoValido,
  posicionCaminando,
  duracionCaminata,
  rumboHacia,
  giroMasCorto,
  puntoFrenteA,
  distancia,
  MARGEN_PARED,
  HOLGURA_OBRA,
} from '../js/logica/recorrido.js';

const SALA = { ancho: 8, fondo: 12 };
const PEDESTAL = { x: 0, z: -3, radio: 0.8 };
const cerca = (a, b, tolerancia = 1e-9) => Math.abs(a - b) <= tolerancia;

test('un gesto corto y quieto es un toque; uno largo o con arrastre, no', () => {
  assert.equal(esToque(2, 3, 120), true);
  assert.equal(esToque(40, 0, 120), false);
  assert.equal(esToque(2, 3, 900), false);
});

test('arrastrar gira la mirada y no deja voltear la cabeza del todo', () => {
  const giro = girarMirada({ rumbo: 0, inclinacion: 0 }, 100, 0);
  assert.ok(giro.rumbo > 0);
  assert.equal(giro.inclinacion, 0);

  const arriba = girarMirada({ rumbo: 0, inclinacion: 0 }, 0, 5000);
  const abajo = girarMirada({ rumbo: 0, inclinacion: 0 }, 0, -5000);
  assert.equal(arriba.inclinacion, MIRADA.arriba);
  assert.equal(abajo.inclinacion, MIRADA.abajo);
});

test('un destino fuera de la sala se corrige a un punto dentro', () => {
  const p = dentroDeSala({ x: 30, z: -30 }, SALA);
  assert.equal(p.x, SALA.ancho / 2 - MARGEN_PARED);
  assert.equal(p.z, -(SALA.fondo / 2 - MARGEN_PARED));

  const igual = dentroDeSala({ x: 1, z: 2 }, SALA);
  assert.deepEqual(igual, { x: 1, z: 2 });
});

test('un destino dentro de un pedestal se corrige a un punto fuera', () => {
  const desde = { x: 0, z: 4 };
  const borde = PEDESTAL.radio + HOLGURA_OBRA;

  const p = fueraDeObstaculos({ x: 0.1, z: -2.9 }, [PEDESTAL], desde);
  assert.ok(distancia(p, PEDESTAL) >= borde - 1e-9);

  // Justo en el centro: sale hacia el lado del visitante.
  const centro = fueraDeObstaculos({ x: 0, z: -3 }, [PEDESTAL], desde);
  assert.ok(cerca(distancia(centro, PEDESTAL), borde));
  assert.ok(centro.z > PEDESTAL.z);
});

test('la caminata no atraviesa un pedestal: se detiene antes', () => {
  const origen = { x: 0, z: 4 };
  const alOtroLado = { x: 0, z: -5 };
  const p = recortarCamino(origen, alOtroLado, [PEDESTAL]);
  assert.ok(p.z > PEDESTAL.z, 'se queda del lado del visitante');
  assert.ok(distancia(p, PEDESTAL) >= PEDESTAL.radio + HOLGURA_OBRA - 1e-9);

  // Un camino que no pasa por el pedestal no se recorta.
  const libre = recortarCamino(origen, { x: 3, z: 0 }, [PEDESTAL]);
  assert.deepEqual(libre, { x: 3, z: 0 });
});

test('el destino final siempre queda dentro de la sala y fuera de las obras', () => {
  const origen = { x: 0, z: 4.8 };
  for (const toque of [{ x: 0, z: -3 }, { x: 99, z: 99 }, { x: -99, z: -3 }, { x: 0.2, z: -9 }]) {
    const p = destinoValido(origen, toque, SALA, [PEDESTAL]);
    assert.ok(Math.abs(p.x) <= SALA.ancho / 2 - MARGEN_PARED + 1e-9);
    assert.ok(Math.abs(p.z) <= SALA.fondo / 2 - MARGEN_PARED + 1e-9);
    assert.ok(distancia(p, PEDESTAL) >= PEDESTAL.radio + HOLGURA_OBRA - 1e-9);
  }
});

test('la caminata empieza en el origen, termina en el destino y pasa por el medio', () => {
  const origen = { x: -2, z: 4 };
  const destino = { x: 2, z: -4 };
  assert.deepEqual(posicionCaminando(origen, destino, 0), origen);
  assert.deepEqual(posicionCaminando(origen, destino, 1), destino);
  assert.deepEqual(posicionCaminando(origen, destino, 5), destino);

  const medio = posicionCaminando(origen, destino, 0.5);
  assert.ok(cerca(medio.x, 0) && cerca(medio.z, 0));

  const cuarto = posicionCaminando(origen, destino, 0.25);
  assert.ok(cuarto.x > origen.x && cuarto.x < medio.x);
});

test('caminar toma un tiempo razonable, ni instantáneo ni eterno', () => {
  assert.ok(duracionCaminata({ x: 0, z: 0 }, { x: 0, z: 0.1 }) >= 0.3);
  assert.ok(duracionCaminata({ x: -4, z: -6 }, { x: 4, z: 6 }) <= 2);
});

test('el rumbo apunta de un punto a otro', () => {
  const aqui = { x: 0, z: 0 };
  assert.ok(cerca(rumboHacia(aqui, { x: 0, z: -5 }), 0), 'hacia el fondo es rumbo 0');
  assert.ok(cerca(rumboHacia(aqui, { x: -5, z: 0 }), Math.PI / 2), 'a la izquierda es +90°');
  assert.ok(cerca(rumboHacia(aqui, { x: 5, z: 0 }), -Math.PI / 2), 'a la derecha es -90°');
});

test('el giro entre dos rumbos toma el camino más corto', () => {
  assert.ok(cerca(giroMasCorto(3, -3), Math.PI * 2 - 6, 1e-9));
  assert.ok(Math.abs(giroMasCorto(0.1, 0.1 + Math.PI * 4)) < 1e-9);
});

test('el punto frente a una obra queda a distancia de lectura y mirándola', () => {
  const obra = { x: -2.4, z: -2, frente: { x: 1, z: 0 } };
  const p = puntoFrenteA(obra, 1.9);
  assert.ok(cerca(distancia(p, obra), 1.9));
  assert.ok(p.x > obra.x, 'se para del lado del frente');

  // Mirando con ese rumbo, la obra queda justo adelante.
  const adelante = { x: -Math.sin(p.rumbo), z: -Math.cos(p.rumbo) };
  const haciaObra = { x: (obra.x - p.x) / 1.9, z: (obra.z - p.z) / 1.9 };
  assert.ok(cerca(adelante.x, haciaObra.x, 1e-9) && cerca(adelante.z, haciaObra.z, 1e-9));
});
