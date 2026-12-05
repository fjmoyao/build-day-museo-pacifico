import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ESPECIES,
  FRANJAS,
  ALCANCE,
  DESPEJE,
  orilla,
  tierraAdentro,
  alturaDelTerreno,
  sembrarSelva,
  jironesDeBruma,
  mapaDeOrillas,
} from '../js/logica/paisaje.js';

// La casa mide 8 × 12 metros y está en el origen.
const CASA = { mitadAncho: 4, mitadFondo: 6 };

test('la casa queda dentro del río, lejos de las dos orillas', () => {
  for (const x of [-CASA.mitadAncho, 0, CASA.mitadAncho]) {
    for (const z of [-CASA.mitadFondo, 0, CASA.mitadFondo]) {
      assert.ok(tierraAdentro(x, z) < -4, `(${x}, ${z}) está a ${-tierraAdentro(x, z)} m de la orilla`);
    }
  }
});

test('el río tiene dos orillas y siempre hay agua entre ellas', () => {
  for (let x = -ALCANCE; x <= ALCANCE; x += 5) {
    const ancho = orilla(x, 1) - orilla(x, -1);
    assert.ok(ancho > 35 && ancho < 75, `a la altura de ${x} el río mide ${ancho} m`);
  }
});

test('el terreno nace al nivel del agua y sube tierra adentro', () => {
  for (let x = -100; x <= 100; x += 20) {
    for (const lado of [-1, 1]) {
      const borde = orilla(x, lado);
      assert.equal(alturaDelTerreno(x, borde - lado * 3), 0, 'en el agua no hay terreno');
      const cerca = alturaDelTerreno(x, borde + lado * 1);
      const lejos = alturaDelTerreno(x, borde + lado * 60);
      assert.ok(cerca > 0 && cerca < 1.5, `barranco de ${cerca} m`);
      assert.ok(lejos > cerca + 2, 'tierra adentro el suelo sube');
    }
  }
});

test('la selva sale igual con la misma semilla y distinta con otra', () => {
  const a = sembrarSelva({ semilla: 5 });
  const b = sembrarSelva({ semilla: 5 });
  const c = sembrarSelva({ semilla: 6 });
  assert.deepEqual(a, b);
  assert.notDeepEqual(
    a.slice(0, 20).map((p) => p.x),
    c.slice(0, 20).map((p) => p.x)
  );
});

test('toda planta crece en tierra, fuera del despeje de la casa y dentro del alcance', () => {
  const plantas = sembrarSelva({ semilla: 20 });
  for (const p of plantas) {
    assert.ok(tierraAdentro(p.x, p.z) > 0, `${p.especie} en el agua: (${p.x}, ${p.z})`);
    assert.ok(p.lejos >= DESPEJE && p.lejos <= ALCANCE, `${p.especie} a ${p.lejos} m`);
    assert.ok(Math.abs(p.suelo - alturaDelTerreno(p.x, p.z)) < 1e-9, 'nace sobre el terreno');
  }
});

test('la selva es tupida sin pasarse del presupuesto de dibujo', () => {
  const plantas = sembrarSelva({ semilla: 20 });
  assert.ok(plantas.length > 250, `solo ${plantas.length} plantas`);
  assert.ok(plantas.length < 900, `${plantas.length} plantas son demasiadas para el celular`);
  // En las dos orillas, y con todas las especies.
  assert.ok(plantas.some((p) => p.z < 0) && plantas.some((p) => p.z > 0));
  const vistas = new Set(plantas.map((p) => p.especie));
  for (const especie of Object.keys(ESPECIES)) assert.ok(vistas.has(especie), `falta ${especie}`);
});

test('las plantas van ordenadas de la más cercana a la más lejana', () => {
  const plantas = sembrarSelva({ semilla: 20 });
  for (let i = 1; i < plantas.length; i++) assert.ok(plantas[i].lejos >= plantas[i - 1].lejos);
});

test('cada planta tiene el tamaño y la proporción de su especie', () => {
  const escalaMaxima = Math.max(...FRANJAS.map((f) => f.escala));
  for (const p of sembrarSelva({ semilla: 20 })) {
    const { proporcion, alto } = ESPECIES[p.especie];
    assert.ok(p.alto >= alto[0] && p.alto <= alto[1] * escalaMaxima + 1e-9, `${p.especie} de ${p.alto} m`);
    assert.ok(Math.abs(p.ancho / p.alto - proporcion) < 1e-9);
    for (const canal of p.tinte) assert.ok(canal > 0.8 && canal < 1.2);
  }
});

test('las franjas solo nombran especies que existen', () => {
  for (const franja of FRANJAS) {
    for (const especie of Object.keys(franja.especies)) assert.ok(ESPECIES[especie], `${franja.nombre}: ${especie}`);
  }
});

test('la luz le llega a cada planta del lado del sol', () => {
  // Con el sol hacia +x: mirando desde la casa una planta que está hacia -z,
  // el sol queda a la derecha; mirando una que está hacia +z, a la izquierda.
  const plantas = sembrarSelva({ semilla: 20, sol: { x: 1, z: 0 } });
  for (const p of plantas) {
    if (Math.abs(p.x) > 5) continue;
    assert.equal(p.espejo, p.z > 0, `planta en (${p.x}, ${p.z})`);
  }
  // Río abajo quedan a contraluz; río arriba, con el sol de frente.
  const abajo = plantas.filter((p) => p.x > 60);
  const arriba = plantas.filter((p) => p.x < -60);
  assert.ok(abajo.length > 0 && arriba.length > 0);
  for (const p of abajo) assert.ok(p.alSol < 0.35);
  for (const p of arriba) assert.ok(p.alSol > 0.65);
});

test('la bruma flota lejos de la casa y por encima del agua', () => {
  const jirones = jironesDeBruma({ semilla: 8 });
  assert.ok(jirones.length >= 6);
  assert.deepEqual(jirones, jironesDeBruma({ semilla: 8 }));
  for (const j of jirones) {
    assert.ok(Math.hypot(j.x, j.z) > 25, 'un jirón pegado a la casa taparía la vista');
    assert.ok(j.y > 0.5 && j.alto < j.ancho);
    assert.ok(j.densidad > 0 && j.densidad <= 0.6, 'la bruma no tapa del todo');
  }
});

test('el mapa de orillas marca el bajo junto a la tierra y nada en mitad del río', () => {
  const lado = 64;
  const metros = 256;
  const mapa = mapaDeOrillas(lado, metros);
  const en = (x, z) => mapa[Math.floor((z / metros + 0.5) * lado) * lado + Math.floor((x / metros + 0.5) * lado)];
  assert.equal(en(0, 0), 0, 'bajo la casa el río es hondo');
  assert.equal(en(0, orilla(0, -1) - 20), 255, 'tierra adentro');
  assert.equal(en(0, orilla(0, 1) + 20), 255, 'tierra adentro');
  const juntoALaOrilla = en(2, orilla(2, 1) - 2);
  assert.ok(juntoALaOrilla > 0 && juntoALaOrilla < 255, `junto a la orilla vale ${juntoALaOrilla}`);
});
