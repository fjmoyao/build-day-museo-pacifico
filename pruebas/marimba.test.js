import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TECLAS, largoDeTecla, TOQUE_DE_MUESTRA, largoDeResonador, marimbaDeExhibicion } from '../js/logica/marimba.js';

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

test('el canuto que hace resonar una nota mide un cuarto de su onda', () => {
  // El la de 440 Hz tiene una onda de unos 79 cm en el aire tibio.
  assert.ok(Math.abs(largoDeResonador(440) - 0.1966) < 0.001);
  // Una octava más grave pide un canuto el doble de largo.
  assert.ok(Math.abs(largoDeResonador(220) - 2 * largoDeResonador(440)) < 1e-9);
});

test('la marimba de la sala va de la tecla más grave a la más aguda', () => {
  const teclas = marimbaDeExhibicion();
  assert.ok(teclas.length >= 18, 'una marimba de verdad tiene muchas teclas');
  for (let i = 1; i < teclas.length; i++) {
    assert.ok(teclas[i].frecuencia > teclas[i - 1].frecuencia);
    assert.ok(teclas[i].largoTecla < teclas[i - 1].largoTecla, 'las agudas son más cortas');
    assert.ok(teclas[i].largoTubo < teclas[i - 1].largoTubo, 'y su canuto también');
  }
  // Siete teclas más arriba está la octava: el doble de frecuencia.
  assert.ok(Math.abs(teclas[7].frecuencia / teclas[0].frecuencia - 2) < 1e-9);
  assert.ok(Math.abs(teclas[7].largoTubo * 2 - teclas[0].largoTubo) < 1e-9);
});

test('las teclas y los canutos de la marimba de la sala caben en su burro', () => {
  const teclas = marimbaDeExhibicion();
  for (const t of teclas) {
    assert.ok(Math.abs(t.largoTubo - largoDeResonador(t.frecuencia)) < 1e-12);
    // Las teclas están a 97 cm del piso: el canuto más largo no llega a tocarlo.
    assert.ok(t.largoTubo > 0.08 && t.largoTubo < 0.7, `canuto de ${t.largoTubo} m`);
    assert.ok(t.largoTecla > 0.2 && t.largoTecla <= 0.6, `tecla de ${t.largoTecla} m`);
  }
});
