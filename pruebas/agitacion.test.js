import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AGITACION, crearDetectorDeAgitacion, intensidadDelSalto } from '../js/logica/agitacion.js';

// El celular quieto, de pie: solo se siente la gravedad.
const QUIETO = { x: 0, y: -9.8, z: 0 };

test('con el celular quieto no hay sacudidas', () => {
  const detector = crearDetectorDeAgitacion();
  let sacudidas = 0;
  for (let t = 0; t < 2000; t += 16) {
    // Un temblor mínimo de la mano no cuenta.
    const temblor = { x: Math.sin(t) * 0.3, y: -9.8 + Math.cos(t) * 0.3, z: 0.1 };
    if (detector.procesar(temblor, t)) sacudidas += 1;
  }
  assert.equal(sacudidas, 0);
});

test('la primera lectura nunca cuenta: no hay con qué compararla', () => {
  const detector = crearDetectorDeAgitacion();
  assert.equal(detector.procesar({ x: 40, y: 40, z: 40 }, 0), null);
});

test('una lectura vacía del sensor se ignora y no provoca una sacudida falsa', () => {
  const detector = crearDetectorDeAgitacion();
  assert.equal(detector.procesar({ x: null, y: null, z: null }, 0), null);
  assert.equal(detector.procesar(QUIETO, 16), null);
  assert.equal(detector.procesar(QUIETO, 32), null);
  assert.equal(detector.procesar(null, 48), null);
});

test('un cambio brusco de aceleración es una sacudida', () => {
  const detector = crearDetectorDeAgitacion();
  detector.procesar(QUIETO, 0);
  const sacudida = detector.procesar({ x: 15, y: -9.8, z: 0 }, 16);
  assert.ok(sacudida);
  assert.ok(sacudida.intensidad > 0);
});

test('una sacudida más fuerte da más intensidad, siempre entre 0 y 1', () => {
  const medir = (x) => {
    const detector = crearDetectorDeAgitacion();
    detector.procesar(QUIETO, 0);
    return detector.procesar({ x, y: -9.8, z: 0 }, 16).intensidad;
  };
  const suave = medir(8);
  const fuerte = medir(20);
  const brutal = medir(500);
  assert.ok(fuerte > suave);
  assert.ok(suave >= 0 && suave <= 1);
  assert.equal(brutal, 1);
  assert.equal(intensidadDelSalto(AGITACION.umbral), 0);
});

test('dos sacudidas dentro de la pausa mínima cuentan como una', () => {
  const detector = crearDetectorDeAgitacion();
  detector.procesar(QUIETO, 0);
  const primera = detector.procesar({ x: 20, y: -9.8, z: 0 }, 16);
  const enPausa = detector.procesar({ x: -20, y: -9.8, z: 0 }, 32);
  const despues = detector.procesar({ x: 20, y: -9.8, z: 0 }, 16 + AGITACION.pausa + 16);
  assert.ok(primera);
  assert.equal(enPausa, null);
  assert.ok(despues);
});
