import { test } from 'node:test';
import assert from 'node:assert/strict';
import { campoDeOleaje, normalesDeOleaje, siguienteGota } from '../js/logica/rio.js';

const LADO = 32;

test('el oleaje queda entre -1 y 1 y toca uno de los extremos', () => {
  const alturas = campoDeOleaje(LADO, 3);
  assert.equal(alturas.length, LADO * LADO);
  let maxima = 0;
  for (const h of alturas) {
    assert.ok(h >= -1 && h <= 1);
    maxima = Math.max(maxima, Math.abs(h));
  }
  assert.ok(Math.abs(maxima - 1) < 1e-6);
});

test('el oleaje es el mismo con la misma semilla y cambia con otra', () => {
  assert.deepEqual(campoDeOleaje(LADO, 3), campoDeOleaje(LADO, 3));
  assert.notDeepEqual(campoDeOleaje(LADO, 3), campoDeOleaje(LADO, 4));
});

test('el oleaje se repite sin costura', () => {
  const alturas = campoDeOleaje(LADO, 3);
  const en = (x, y) => alturas[y * LADO + x];

  // El salto más grande entre vecinos dentro de la baldosa...
  let saltoDentro = 0;
  for (let y = 0; y < LADO; y++) {
    for (let x = 0; x < LADO - 1; x++) {
      saltoDentro = Math.max(saltoDentro, Math.abs(en(x + 1, y) - en(x, y)));
    }
  }
  for (let y = 0; y < LADO - 1; y++) {
    for (let x = 0; x < LADO; x++) {
      saltoDentro = Math.max(saltoDentro, Math.abs(en(x, y + 1) - en(x, y)));
    }
  }

  // ...no se supera al pasar de un borde al borde opuesto.
  for (let i = 0; i < LADO; i++) {
    assert.ok(Math.abs(en(0, i) - en(LADO - 1, i)) <= saltoDentro * 1.25);
    assert.ok(Math.abs(en(i, 0) - en(i, LADO - 1)) <= saltoDentro * 1.25);
  }
});

test('las normales miran hacia arriba y miden uno', () => {
  const normales = normalesDeOleaje(campoDeOleaje(LADO, 3), LADO);
  assert.equal(normales.length, LADO * LADO * 4);
  for (let i = 0; i < LADO * LADO; i++) {
    const x = (normales[i * 4] / 255) * 2 - 1;
    const y = (normales[i * 4 + 1] / 255) * 2 - 1;
    const z = (normales[i * 4 + 2] / 255) * 2 - 1;
    assert.ok(z > 0);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 0.03);
    assert.equal(normales[i * 4 + 3], 255);
  }
});

test('la pendiente más fuerte respeta el tope pedido', () => {
  const alturas = campoDeOleaje(LADO, 3);
  const inclinacionMaxima = (tope) => {
    const normales = normalesDeOleaje(alturas, LADO, tope);
    let maxima = 0;
    for (let i = 0; i < LADO * LADO; i++) {
      const x = (normales[i * 4] / 255) * 2 - 1;
      const y = (normales[i * 4 + 1] / 255) * 2 - 1;
      const z = (normales[i * 4 + 2] / 255) * 2 - 1;
      maxima = Math.max(maxima, Math.hypot(x, y) / z);
    }
    return maxima;
  };
  assert.ok(Math.abs(inclinacionMaxima(1) - 1) < 0.05);
  assert.ok(Math.abs(inclinacionMaxima(0.5) - 0.5) < 0.05);
});

test('un agua quieta da normales rectas', () => {
  const normales = normalesDeOleaje(new Float32Array(16), 4);
  for (let i = 0; i < 16; i++) {
    assert.deepEqual([...normales.slice(i * 4, i * 4 + 4)], [128, 128, 255, 255]);
  }
});

test('las gotas son suaves, cortas y espaciadas', () => {
  // Se recorren los extremos del azar y un punto medio.
  for (const valor of [0, 0.5, 0.999999]) {
    const gota = siguienteGota(() => valor);
    assert.ok(gota.espera >= 0.45 && gota.espera <= 3.1);
    assert.ok(gota.frecuencia >= 500 && gota.frecuencia <= 1300);
    assert.ok(gota.subida > 1 && gota.subida <= 1.75);
    assert.ok(gota.duracion >= 0.04 && gota.duracion <= 0.1);
    assert.ok(gota.volumen > 0 && gota.volumen <= 1);
    assert.ok(gota.lado >= -1 && gota.lado <= 1);
  }
});
