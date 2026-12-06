import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BATEA, crearBatea } from '../js/logica/batea.js';

const PASO = 1 / 60;

/** Menea la batea en círculos: `largo` de inclinación, `vueltas` por segundo, durante `segundos`. */
function menear(batea, { largo, vueltas, segundos }) {
  const suma = { lavados: 0, aparecidas: 0, perdidas: 0, brusco: 0 };
  for (let i = 0; i < Math.round(segundos / PASO); i++) {
    const a = 2 * Math.PI * vueltas * i * PASO;
    const r = batea.avanzar(PASO, { x: largo * Math.cos(a), y: largo * Math.sin(a) });
    suma.lavados += r.lavados;
    suma.aparecidas += r.aparecidas;
    suma.perdidas += r.perdidas;
    if (r.brusco) suma.brusco += 1;
    if (batea.terminada) break;
  }
  return suma;
}

test('la batea empieza llena de arena, con el oro escondido', () => {
  const batea = crearBatea();
  assert.equal(batea.arena, 1);
  assert.equal(batea.oro, BATEA.pepitas);
  assert.equal(batea.oroALaVista, 0);
  assert.ok(!batea.terminada);
  for (const g of batea.granos) assert.ok(g.r > 0 && g.r < 1);
  for (const p of batea.pepitas) assert.ok(p.r < 0.5, 'el oro está en el fondo');
});

test('con la batea quieta no se va nada, ni plana ni inclinada', () => {
  const plana = crearBatea();
  for (let i = 0; i < 600; i++) plana.avanzar(PASO, { x: 0, y: 0 });
  assert.equal(plana.arena, 1);

  // Inclinarla despacio y sostenerla tampoco lava: hace falta el remolino.
  const inclinada = crearBatea();
  for (let i = 0; i < 600; i++) inclinada.avanzar(PASO, { x: Math.min(0.9, i / 120), y: 0 });
  assert.equal(inclinada.arena, 1);
  assert.equal(inclinada.oro, BATEA.pepitas);
});

test('meneando suave, en círculos, el agua se lleva la arena y deja todo el oro', () => {
  const batea = crearBatea();
  const r = menear(batea, { largo: 0.6, vueltas: 0.9, segundos: 40 });
  assert.ok(batea.terminada, `quedó ${Math.round(batea.arena * 100)} % de arena`);
  assert.ok(batea.arena <= BATEA.limpia);
  assert.equal(batea.oro, BATEA.pepitas);
  assert.equal(r.perdidas, 0);
  assert.equal(r.aparecidas, BATEA.pepitas, 'todas las pepitas quedaron a la vista');
  assert.equal(r.brusco, 0);
  assert.ok(batea.tiempo > 8 && batea.tiempo < 30, `tardó ${batea.tiempo} s`);
});

test('da lo mismo menear hacia un lado que hacia el otro', () => {
  const uno = crearBatea();
  const otro = crearBatea();
  menear(uno, { largo: 0.6, vueltas: 0.9, segundos: 40 });
  menear(otro, { largo: 0.6, vueltas: -0.9, segundos: 40 });
  assert.ok(uno.terminada && otro.terminada);
  assert.ok(Math.abs(uno.tiempo - otro.tiempo) < 0.5);
});

test('el oro va apareciendo a medida que se va la arena', () => {
  const batea = crearBatea();
  let anterior = 0;
  for (let i = 0; i < 40 * 60 && !batea.terminada; i++) {
    const a = 2 * Math.PI * 0.9 * i * PASO;
    batea.avanzar(PASO, { x: 0.6 * Math.cos(a), y: 0.6 * Math.sin(a) });
    assert.ok(batea.oroALaVista >= anterior, 'una pepita a la vista no se vuelve a tapar');
    anterior = batea.oroALaVista;
    if (batea.arena > 0.8) assert.equal(batea.oroALaVista, 0, 'con tanta arena no se ve nada');
  }
  assert.equal(anterior, BATEA.pepitas);
});

test('un meneo muy débil no alcanza a arrastrar la arena', () => {
  const batea = crearBatea();
  menear(batea, { largo: 0.2, vueltas: 0.5, segundos: 15 });
  assert.equal(batea.arena, 1);
});

test('meneando brusco el agua se riega y se lleva el oro', () => {
  const batea = crearBatea();
  const r = menear(batea, { largo: 1, vueltas: 2.6, segundos: 8 });
  assert.ok(r.brusco > 0);
  assert.ok(r.perdidas > 0, 'se perdió oro');
  assert.ok(batea.oro < BATEA.pepitas);
});

test('un sacudón suelto se perdona: no bota el oro', () => {
  const batea = crearBatea();
  for (let i = 0; i < 120; i++) batea.avanzar(PASO, { x: 0, y: 0 });
  // El dedo toca de golpe el borde de la batea y la suelta.
  for (let i = 0; i < 20; i++) batea.avanzar(PASO, { x: 0.8, y: 0 });
  for (let i = 0; i < 60; i++) batea.avanzar(PASO, { x: 0, y: 0 });
  assert.equal(batea.oro, BATEA.pepitas);
});

test('sin inclinación (sensor mudo) la batea no se rompe', () => {
  const batea = crearBatea();
  const r = batea.avanzar(PASO, null);
  assert.deepEqual(r, { lavados: 0, aparecidas: 0, perdidas: 0, brusco: false });
  assert.deepEqual(batea.avanzar(0, { x: 1, y: 0 }), { lavados: 0, aparecidas: 0, perdidas: 0, brusco: false });
});
