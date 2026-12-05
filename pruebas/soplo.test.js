import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOPLO, calcularUmbral, fuerzaDelSoplo, crearDetectorDeSoplo } from '../js/logica/soplo.js';

const PASO = 16; // milisegundos entre lecturas, como a 60 cuadros por segundo

/** Pasa una serie de tramos [volumen, milisegundos] y cuenta los dardos. */
function simular(detector, tramos, desde = 0) {
  const dardos = [];
  let t = desde;
  for (const [volumen, duracion] of tramos) {
    for (let fin = t + duracion; t < fin; t += PASO) {
      const tiro = detector.procesar(volumen, t);
      if (tiro) dardos.push(tiro);
    }
  }
  return { dardos, fin: t };
}

test('el umbral queda por encima del ruido ambiente', () => {
  for (const ruido of [0, 0.01, 0.05, 0.09]) {
    const umbral = calcularUmbral(Array(60).fill(ruido));
    assert.ok(umbral > ruido, `umbral ${umbral} sobre ruido ${ruido}`);
    assert.ok(umbral >= SOPLO.umbralMinimo && umbral <= SOPLO.umbralMaximo);
  }
  // Un pico suelto durante la calibración no dispara el umbral.
  const conPico = calcularUmbral([...Array(59).fill(0.01), 0.9]);
  assert.equal(conPico, calcularUmbral(Array(60).fill(0.01)));
  // Sin muestras se usa el mínimo.
  assert.equal(calcularUmbral([]), SOPLO.umbralMinimo);
});

test('el silencio no lanza dardos', () => {
  const detector = crearDetectorDeSoplo({ umbral: 0.12 });
  const { dardos } = simular(detector, [[0.02, 3000]]);
  assert.equal(dardos.length, 0);
});

test('un pico muy corto (un golpe, una sílaba) no lanza dardos', () => {
  const detector = crearDetectorDeSoplo({ umbral: 0.12 });
  const { dardos } = simular(detector, [[0.02, 300], [0.8, 48], [0.02, 600], [0.8, 64], [0.02, 600]]);
  assert.equal(dardos.length, 0);
});

test('un soplo sostenido lanza exactamente un dardo', () => {
  const corto = simular(crearDetectorDeSoplo({ umbral: 0.12 }), [[0.02, 200], [0.5, 200], [0.02, 800]]);
  assert.equal(corto.dardos.length, 1);

  // Un soplo muy largo sigue siendo un solo dardo.
  const largo = simular(crearDetectorDeSoplo({ umbral: 0.12 }), [[0.02, 200], [0.5, 4000], [0.02, 800]]);
  assert.equal(largo.dardos.length, 1);
});

test('dos soplos separados lanzan dos dardos', () => {
  const detector = crearDetectorDeSoplo({ umbral: 0.12 });
  const { dardos } = simular(detector, [[0.02, 200], [0.5, 250], [0.02, 900], [0.5, 250], [0.02, 900]]);
  assert.equal(dardos.length, 2);
});

test('un soplo más fuerte da más fuerza, siempre entre 0 y 1', () => {
  const tiro = (volumen) =>
    simular(crearDetectorDeSoplo({ umbral: 0.12 }), [[0.02, 200], [volumen, 220], [0.02, 500]]).dardos[0];
  const suave = tiro(0.2);
  const fuerte = tiro(0.6);
  const saturado = tiro(1);
  assert.ok(fuerte.fuerza > suave.fuerza);
  assert.ok(suave.fuerza >= 0 && suave.fuerza <= 1);
  assert.equal(saturado.fuerza, 1);
  assert.equal(fuerzaDelSoplo(0.05, 0.12), 0);
});

test('durante la pausa después de lanzar no sale otro dardo', () => {
  const detector = crearDetectorDeSoplo({ umbral: 0.12 });
  const primero = simular(detector, [[0.02, 100], [0.5, 200], [0.02, 100]]);
  assert.equal(primero.dardos.length, 1);

  // Otro soplo enseguida, dentro de la pausa: no cuenta.
  const enPausa = simular(detector, [[0.5, 200], [0.02, 60]], primero.fin);
  assert.equal(enPausa.dardos.length, 0);

  // Pasada la pausa, sí.
  const despues = simular(detector, [[0.02, SOPLO.pausa], [0.5, 200], [0.02, 300]], enPausa.fin);
  assert.equal(despues.dardos.length, 1);
});
