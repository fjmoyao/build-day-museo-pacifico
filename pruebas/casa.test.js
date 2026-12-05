import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SALA, ENTRADA, TECHO, BARANDA, armazon, alturaDelTecho, pendienteDelTecho } from '../js/logica/casa.js';
import { tierraAdentro } from '../js/logica/paisaje.js';
import { OBRAS } from '../js/museo/catalogo.js';

const mitadAncho = SALA.ancho / 2;
const mitadFondo = SALA.fondo / 2;

test('el techo llega a la cumbrera en el centro y al alero sobre los postes', () => {
  assert.equal(alturaDelTecho(0), SALA.altoCumbrera);
  assert.ok(Math.abs(alturaDelTecho(mitadAncho) - SALA.altoAlero) < 1e-9);
  assert.equal(alturaDelTecho(-2), alturaDelTecho(2), 'las dos aguas son iguales');
  assert.ok(pendienteDelTecho() > 0);
  // Ni en la punta del alero el techo le queda bajo a un visitante de pie.
  assert.ok(alturaDelTecho(mitadAncho + TECHO.vuelo) > 2.2);
});

test('hay un poste a cada lado de cada fila, en el borde de la sala', () => {
  const { filas, postes } = armazon();
  assert.equal(postes.length, filas.length * 2);
  assert.equal(filas[0], -mitadFondo);
  assert.equal(filas[filas.length - 1], mitadFondo);
  for (const p of postes) {
    assert.equal(Math.abs(p.x), mitadAncho);
    assert.ok(filas.includes(p.z));
  }
});

test('los pares cubren el techo de punta a punta, sin huecos grandes', () => {
  const { pares } = armazon();
  const largo = mitadFondo + TECHO.voladizo;
  assert.ok(pares[0] <= -largo + 0.15 && pares[pares.length - 1] >= largo - 0.15);
  for (let i = 1; i < pares.length; i++) {
    const paso = pares[i] - pares[i - 1];
    assert.ok(paso > 0.5 && paso < 0.9, `pares a ${paso} m`);
  }
});

test('las varas van sobre la pendiente del techo, de la cumbrera al alero', () => {
  const { correas } = armazon();
  assert.ok(correas.length >= 10);
  for (let i = 0; i < correas.length; i++) {
    const c = correas[i];
    assert.ok(Math.abs(c.y - alturaDelTecho(c.x)) < 1e-9, 'la vara toca el techo');
    assert.ok(c.x > 0 && c.x < mitadAncho + TECHO.vuelo);
    if (i > 0) assert.ok(c.x > correas[i - 1].x && c.y < correas[i - 1].y, 'cada vara queda más afuera y más baja');
  }
});

test('la puerta queda frente a la entrada y las barandas la dejan libre', () => {
  const { puerta, barandas } = armazon();
  assert.equal(puerta.z, mitadFondo);
  assert.ok(puerta.x0 < ENTRADA.x && ENTRADA.x < puerta.x1);
  assert.ok(puerta.x1 - puerta.x0 >= 1.8, 'por la puerta se pasa con holgura');
  for (const b of barandas) {
    if (b.desde.z !== mitadFondo || b.hasta.z !== mitadFondo) continue;
    const [x0, x1] = [Math.min(b.desde.x, b.hasta.x), Math.max(b.desde.x, b.hasta.x)];
    assert.ok(x1 <= puerta.x0 || x0 >= puerta.x1, 'una baranda tapa la puerta');
  }
});

test('las barandas cierran los dos costados completos y el frente a lado y lado de la puerta', () => {
  const { puerta, barandas } = armazon();
  for (const x of [-mitadAncho, mitadAncho]) {
    const lado = barandas.filter((b) => b.desde.x === x && b.hasta.x === x);
    const cubierto = lado.reduce((suma, b) => suma + Math.abs(b.hasta.z - b.desde.z), 0);
    assert.ok(Math.abs(cubierto - SALA.fondo) < 1e-9, `el costado x=${x} tiene ${cubierto} m de baranda`);
  }
  const frente = barandas.filter((b) => b.desde.z === mitadFondo && b.hasta.z === mitadFondo);
  const cubierto = frente.reduce((suma, b) => suma + Math.abs(b.hasta.x - b.desde.x), 0);
  assert.ok(Math.abs(cubierto - (SALA.ancho - (puerta.x1 - puerta.x0))) < 1e-9);
  // Nadie se cae al río, y la baranda no tapa la vista.
  assert.ok(BARANDA.alto > 0.85 && BARANDA.alto < SALA.altoOjos - 0.4);
});

test('la escalera baja de la puerta al muelle con peldaños parejos', () => {
  const { puerta, escalera, muelle } = armazon();
  let anterior = { y: 0, z: puerta.z };
  for (const p of [...escalera, { y: muelle.y, z: muelle.z0 + 0.14 }]) {
    const baja = anterior.y - p.y;
    assert.ok(baja > 0.1 && baja < 0.22, `un peldaño baja ${baja} m`);
    assert.ok(p.z > anterior.z, 'la escalera se aleja de la casa');
    anterior = p;
  }
});

test('el muelle queda fuera de la sala, frente a la puerta y sobre el agua', () => {
  const { puerta, muelle } = armazon();
  assert.ok(muelle.z0 > mitadFondo && muelle.z1 > muelle.z0);
  assert.ok(muelle.x0 <= puerta.x0 && muelle.x1 >= puerta.x1);
  assert.ok(muelle.y > SALA.nivelRio + 0.3 && muelle.y < -0.5);
  for (const x of [muelle.x0, muelle.x1]) {
    for (const z of [muelle.z0, muelle.z1]) assert.ok(tierraAdentro(x, z) < -3, 'el muelle está dentro del río');
  }
});

test('la canoa flota en el río, pegada al muelle y fuera de la casa', () => {
  const { muelle, canoa } = armazon();
  assert.ok(tierraAdentro(canoa.x, canoa.z) < -3);
  assert.ok(canoa.z > muelle.z1 && canoa.z < muelle.z1 + 1.2, 'amarrada en la punta del muelle');
  assert.ok(canoa.x > muelle.x0 && canoa.x < muelle.x1);
});

test('sobre cada obra hay techo suficiente para colgarle su lámpara', () => {
  // La lámpara cuelga un metro delante de la pieza, a 2,9 m del piso como mucho.
  for (const obra of OBRAS) {
    const x = obra.x + obra.frente.x / Math.hypot(obra.frente.x, obra.frente.z);
    assert.ok(Math.abs(x) < mitadAncho, `${obra.id}: la lámpara queda fuera de la sala`);
    assert.ok(alturaDelTecho(x) - 2.9 > 0.4, `${obra.id}: no hay de dónde colgar la lámpara`);
  }
});
