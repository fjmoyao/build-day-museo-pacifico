import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGITACION, crearDetectorDeAgitacion, intensidadDelMovimiento } from '../js/logica/agitacion.js';

// El celular quieto, de pie: solo se siente la gravedad.
const QUIETO = { x: 0, y: -9.8, z: 0 };
const PASO = 1000 / 60; // el sensor lee unas 60 veces por segundo

/** Pasa una lista de lecturas, una cada 1/60 de segundo, y devuelve las sacudidas. */
function simular(lecturas, detector = crearDetectorDeAgitacion()) {
  const sacudidas = [];
  lecturas.forEach((lectura, i) => {
    const s = detector.procesar(lectura, i * PASO);
    if (s) sacudidas.push(s);
  });
  return sacudidas;
}

/** La mano va y viene: `amplitud` m/s², `hz` veces por segundo, durante `segundos`. */
function agitar(amplitud, hz, segundos) {
  return Array.from({ length: Math.round(segundos * 60) }, (_, i) => ({
    x: amplitud * Math.sin((2 * Math.PI * hz * i) / 60),
    y: -9.8,
    z: 0.3,
  }));
}

test('con el celular quieto no hay sacudidas, ni con el temblor de la mano', () => {
  assert.equal(simular(Array(120).fill(QUIETO)).length, 0);
  assert.equal(simular(agitar(0.4, 5, 2)).length, 0);
});

test('la primera lectura nunca cuenta: no hay con qué compararla', () => {
  const detector = crearDetectorDeAgitacion();
  assert.equal(detector.procesar({ x: 40, y: 40, z: 40 }, 0), null);
});

test('una lectura vacía del sensor se ignora y no provoca una sacudida falsa', () => {
  const sacudidas = simular([{ x: null, y: null, z: null }, QUIETO, QUIETO, null, QUIETO, QUIETO]);
  assert.equal(sacudidas.length, 0);
});

test('un golpe brusco es una sacudida', () => {
  const sacudidas = simular([QUIETO, QUIETO, { x: 15, y: -9.8, z: 0 }, QUIETO, QUIETO]);
  assert.equal(sacudidas.length, 1);
  assert.ok(sacudidas[0].intensidad > 0);
});

test('agitar normal suena, y suena dos veces por cada ida y vuelta', () => {
  // 3,5 idas y vueltas por segundo durante 2 segundos: unos 14 golpes.
  const normal = simular(agitar(12, 3.5, 2));
  assert.ok(normal.length >= 11 && normal.length <= 15, `sonó ${normal.length} veces`);

  // Agitar suave también suena, aunque menos fuerte.
  const suave = simular(agitar(6, 3, 2));
  assert.ok(suave.length >= 8, `sonó ${suave.length} veces`);

  // Agitar muy fuerte y rápido no pierde golpes: 4 idas y vueltas por segundo
  // durante 2 segundos son unos 16.
  const fuerte = simular(agitar(25, 4, 2));
  assert.ok(fuerte.length >= 13 && fuerte.length <= 17, `sonó ${fuerte.length} veces`);
});

test('agitar haciendo un óvalo sigue sonando y no se queda mudo', () => {
  // La mano rara vez va en línea recta: aquí un segundo eje acompaña, desfasado.
  for (const [amplitud, hz, segundoEje] of [[25, 3.7, 0.4], [18, 4.3, 0.4], [25, 5.3, 0.25], [12, 3, 0.6]]) {
    const lecturas = Array.from({ length: 360 }, (_, i) => {
      const fase = (2 * Math.PI * hz * i) / 60;
      return { x: amplitud * Math.sin(fase), y: -9.8 + amplitud * segundoEje * Math.cos(fase), z: 0.3 };
    });
    const detector = crearDetectorDeAgitacion();
    const tiempos = [];
    lecturas.forEach((lectura, i) => {
      if (detector.procesar(lectura, i * PASO)) tiempos.push(i * PASO);
    });
    assert.ok(tiempos.length >= 20, `a ${hz} Hz sonó ${tiempos.length} veces en 6 s`);
    let silencioMaximo = 0;
    for (let i = 1; i < tiempos.length; i++) silencioMaximo = Math.max(silencioMaximo, tiempos[i] - tiempos[i - 1]);
    assert.ok(silencioMaximo < 500, `a ${hz} Hz hubo ${Math.round(silencioMaximo)} ms de silencio`);
  }
});

test('agitar más fuerte da más intensidad, siempre entre 0 y 1', () => {
  const promedio = (lista) => lista.reduce((suma, s) => suma + s.intensidad, 0) / lista.length;
  const suave = promedio(simular(agitar(6, 3, 2)));
  const fuerte = promedio(simular(agitar(16, 3.5, 2)));
  assert.ok(fuerte > suave);
  for (const s of simular(agitar(60, 4, 2))) {
    assert.ok(s.intensidad >= 0 && s.intensidad <= 1);
  }
  assert.equal(intensidadDelMovimiento(AGITACION.umbral), 0);
  assert.equal(intensidadDelMovimiento(500), 1);
});

test('girar el celular despacio no cuenta como sacudida', () => {
  // De vertical a acostado en 3 segundos: cambia la gravedad, no hay golpe.
  const giro = Array.from({ length: 180 }, (_, i) => {
    const angulo = ((Math.PI / 2) * i) / 180;
    return { x: 9.8 * Math.sin(angulo), y: -9.8 * Math.cos(angulo), z: 0 };
  });
  assert.equal(simular(giro).length, 0);
});

test('dos golpes dentro de la pausa mínima cuentan como uno', () => {
  const golpe = { x: 20, y: -9.8, z: 0 };
  const contra = { x: -20, y: -9.8, z: 0 };
  // Dos golpes separados por 50 ms, menos que la pausa.
  const seguidos = simular([QUIETO, golpe, QUIETO, QUIETO, contra, QUIETO, QUIETO]);
  assert.equal(seguidos.length, 1);

  // Separados por más que la pausa, cuentan los dos.
  const relleno = Array(8).fill(QUIETO);
  const separados = simular([QUIETO, golpe, ...relleno, contra, QUIETO, QUIETO]);
  assert.equal(separados.length, 2);
});
