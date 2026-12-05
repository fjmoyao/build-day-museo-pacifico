import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIANA, vaiven, puntosPorDistancia, resultadoDelTiro } from '../js/logica/diana.js';

test('con fuerza 0 el dardo no llega a la diana', () => {
  const tiro = resultadoDelTiro({ fuerza: 0, desvio: 0 });
  assert.equal(tiro.llega, false);
  assert.equal(tiro.zona, 'corto');
  assert.equal(tiro.puntos, 0);
});

test('la fuerza ideal, sin desvío, da en el centro con el puntaje máximo', () => {
  const tiro = resultadoDelTiro({ fuerza: DIANA.fuerzaIdeal, desvio: 0 });
  assert.equal(tiro.llega, true);
  assert.equal(tiro.zona, 'centro');
  assert.equal(tiro.puntos, DIANA.puntajeMaximo);
});

test('más fuerza llega más alto', () => {
  const suave = resultadoDelTiro({ fuerza: 0.3, desvio: 0 });
  const media = resultadoDelTiro({ fuerza: 0.6, desvio: 0 });
  assert.ok(media.y > suave.y);
  assert.ok(media.puntos > suave.puntos);
  // Soplar con toda la fuerza sube el dardo, pero sigue dentro de la diana.
  const tope = resultadoDelTiro({ fuerza: 1, desvio: 0 });
  assert.ok(tope.y > 0 && tope.puntos > 0);
});

test('soplar con la cerbatana muy desviada falla la diana', () => {
  const tiro = resultadoDelTiro({ fuerza: DIANA.fuerzaIdeal, desvio: 1 });
  assert.equal(tiro.llega, true);
  assert.equal(tiro.zona, 'fuera');
  assert.equal(tiro.puntos, 0);
});

test('el puntaje nunca es negativo ni pasa del máximo', () => {
  for (let f = -0.5; f <= 1.5; f += 0.05) {
    for (let d = -1.5; d <= 1.5; d += 0.1) {
      const { puntos } = resultadoDelTiro({ fuerza: f, desvio: d });
      assert.ok(puntos >= 0 && puntos <= DIANA.puntajeMaximo, `fuerza ${f}, desvío ${d}: ${puntos}`);
    }
  }
  assert.equal(resultadoDelTiro({ fuerza: NaN, desvio: NaN }).puntos, 0);
});

test('los puntos bajan del centro hacia el borde', () => {
  assert.equal(puntosPorDistancia(0), 10);
  assert.equal(puntosPorDistancia(0.5), 6);
  assert.equal(puntosPorDistancia(0.99), 2);
  assert.equal(puntosPorDistancia(1.01), 0);
});

test('el vaivén de la cerbatana se mantiene entre -1 y 1', () => {
  for (let t = 0; t < 10; t += 0.07) {
    const v = vaiven(t);
    assert.ok(v >= -1 && v <= 1);
  }
  assert.ok(Math.abs(vaiven(0)) < 1e-9);
});
