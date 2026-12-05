import { test } from 'node:test';
import assert from 'node:assert/strict';
import { SOPLO, calcularUmbral, fuerzaPorDuracion, crearDetectorDeSoplo } from '../js/logica/soplo.js';

const PASO = 16; // milisegundos entre lecturas, como a 60 cuadros por segundo
const SILENCIO = 0.02;
const AIRE = 0.5;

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

const nuevo = () => crearDetectorDeSoplo({ umbral: 0.12 });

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
  const { dardos } = simular(nuevo(), [[SILENCIO, 3000]]);
  assert.equal(dardos.length, 0);
});

test('un pico muy corto (un golpe, una sílaba) no lanza dardos', () => {
  const { dardos } = simular(nuevo(), [[SILENCIO, 300], [0.8, 48], [SILENCIO, 600], [0.8, 64], [SILENCIO, 600]]);
  assert.equal(dardos.length, 0);
});

test('el dardo sale cuando se deja de soplar, no antes', () => {
  const detector = nuevo();
  const soplando = simular(detector, [[SILENCIO, 200], [AIRE, 700]]);
  assert.equal(soplando.dardos.length, 0, 'mientras sopla no sale nada');
  assert.ok(detector.soplando);

  const alSoltar = simular(detector, [[SILENCIO, 400]], soplando.fin);
  assert.equal(alSoltar.dardos.length, 1);
});

test('un soplo lanza exactamente un dardo, aunque sea muy largo', () => {
  const corto = simular(nuevo(), [[SILENCIO, 200], [AIRE, 300], [SILENCIO, 800]]);
  assert.equal(corto.dardos.length, 1);

  // Si se sigue soplando después de llenar la fuerza, sale uno solo.
  const largo = simular(nuevo(), [[SILENCIO, 200], [AIRE, 5000], [SILENCIO, 800]]);
  assert.equal(largo.dardos.length, 1);
  assert.equal(largo.dardos[0].fuerza, 1);
});

test('dos soplos separados lanzan dos dardos', () => {
  const { dardos } = simular(nuevo(), [[SILENCIO, 200], [AIRE, 300], [SILENCIO, 1000], [AIRE, 300], [SILENCIO, 1000]]);
  assert.equal(dardos.length, 2);
});

test('entre más largo el soplo, más fuerza, siempre entre 0 y 1', () => {
  const tiro = (ms) => simular(nuevo(), [[SILENCIO, 200], [AIRE, ms], [SILENCIO, 500]]).dardos[0];
  const breve = tiro(300);
  const largo = tiro(900);
  assert.ok(largo.fuerza > breve.fuerza);
  assert.ok(breve.fuerza > 0 && breve.fuerza < 1);
  assert.ok(largo.fuerza > 0 && largo.fuerza < 1);

  assert.equal(fuerzaPorDuracion(0), 0);
  assert.equal(fuerzaPorDuracion(SOPLO.duracionCompleta), 1);
  assert.equal(fuerzaPorDuracion(SOPLO.duracionCompleta * 3), 1);
});

test('soplar más duro no da más fuerza: cuenta la duración', () => {
  const tiro = (volumen) => simular(nuevo(), [[SILENCIO, 200], [volumen, 600], [SILENCIO, 500]]).dardos[0];
  assert.equal(tiro(0.2).fuerza, tiro(1).fuerza);
});

test('la carga crece mientras se sopla', () => {
  const detector = nuevo();
  const a = simular(detector, [[SILENCIO, 100], [AIRE, 300]]);
  const cargaTemprana = detector.carga;
  simular(detector, [[AIRE, 400]], a.fin);
  assert.ok(detector.carga > cargaTemprana);
  assert.ok(detector.carga <= 1);
});

test('un bajón corto en medio del soplo no lo parte en dos', () => {
  const { dardos } = simular(nuevo(), [[SILENCIO, 200], [AIRE, 300], [SILENCIO, 64], [AIRE, 300], [SILENCIO, 800]]);
  assert.equal(dardos.length, 1);
  assert.ok(dardos[0].duracion >= 600, 'la duración cubre los dos tramos');
});

test('durante la pausa después de lanzar no sale otro dardo', () => {
  const detector = nuevo();
  const primero = simular(detector, [[SILENCIO, 100], [AIRE, 300], [SILENCIO, 250]]);
  assert.equal(primero.dardos.length, 1);

  // Otro soplo enseguida, dentro de la pausa: no cuenta.
  const enPausa = simular(detector, [[AIRE, 200], [SILENCIO, 60]], primero.fin);
  assert.equal(enPausa.dardos.length, 0);

  // Pasada la pausa, sí.
  const despues = simular(detector, [[SILENCIO, SOPLO.pausa], [AIRE, 300], [SILENCIO, 400]], enPausa.fin);
  assert.equal(despues.dardos.length, 1);
});
