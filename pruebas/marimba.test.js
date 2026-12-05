import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TECLAS, largoDeTecla, TOQUE_DE_MUESTRA } from '../js/logica/marimba.js';

test('la marimba tiene al menos 8 teclas, cada una con nombre y frecuencia', () => {
  assert.ok(TECLAS.length >= 8);
  for (const tecla of TECLAS) {
    assert.equal(typeof tecla.nombre, 'string');
    assert.ok(tecla.nombre.length > 0);
    assert.ok(Number.isFinite(tecla.frecuencia));
  }
});

test('las frecuencias suben de la tecla más grave a la más aguda', () => {
  for (let i = 1; i < TECLAS.length; i++) {
    assert.ok(TECLAS[i].frecuencia > TECLAS[i - 1].frecuencia, `tecla ${i}`);
  }
});

test('todas las frecuencias están en un rango audible razonable', () => {
  for (const tecla of TECLAS) {
    assert.ok(tecla.frecuencia >= 100 && tecla.frecuencia <= 2000);
  }
});

test('las teclas graves son largas y las agudas cortas', () => {
  assert.equal(largoDeTecla(0), 1);
  for (let i = 1; i < TECLAS.length; i++) {
    assert.ok(largoDeTecla(i) < largoDeTecla(i - 1));
  }
  const corta = largoDeTecla(TECLAS.length - 1);
  assert.ok(corta > 0.4 && corta < 1, 'la más corta sigue siendo fácil de tocar');
  // Fuera de rango no se sale de los límites.
  assert.equal(largoDeTecla(-3), 1);
  assert.equal(largoDeTecla(99), corta);
});

test('el toque de muestra usa teclas que existen y va en orden de tiempo', () => {
  assert.ok(TOQUE_DE_MUESTRA.length > 4);
  let anterior = -1;
  for (const [indice, cuando] of TOQUE_DE_MUESTRA) {
    assert.ok(Number.isInteger(indice) && indice >= 0 && indice < TECLAS.length);
    assert.ok(cuando > anterior);
    anterior = cuando;
  }
  assert.ok(anterior < 6, 'dura pocos segundos');
});
