import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inclinacionAcostado, ladeoDePie } from '../js/logica/inclinacion.js';

const G = 9.81;
const grados = (g) => (g * Math.PI) / 180;

/** Lectura del sensor con el celular acostado y un borde abajo, como la dan Chrome y Firefox. */
function acostado({ derechaAbajo = 0, arribaAbajo = 0 }) {
  return {
    x: -G * Math.sin(grados(derechaAbajo)),
    y: -G * Math.sin(grados(arribaAbajo)),
    z: G * Math.cos(grados(Math.hypot(derechaAbajo, arribaAbajo))),
  };
}

/** Lectura con el celular de pie y ladeado hacia la derecha. */
function dePie(ladeo) {
  return { x: -G * Math.sin(grados(ladeo)), y: G * Math.cos(grados(ladeo)), z: 0.4 };
}

const alReves = (a) => ({ x: -a.x, y: -a.y, z: -a.z });

test('acostado y plano, el agua no corre hacia ningún lado', () => {
  const i = inclinacionAcostado({ x: 0, y: 0, z: G });
  assert.ok(Math.hypot(i.x, i.y) < 1e-9);
});

test('el agua corre hacia el borde que baja', () => {
  const derecha = inclinacionAcostado(acostado({ derechaAbajo: 10 }));
  assert.ok(derecha.x > 0.4 && Math.abs(derecha.y) < 1e-9, 'borde derecho abajo: hacia la derecha de la pantalla');
  const arriba = inclinacionAcostado(acostado({ arribaAbajo: 10 }));
  assert.ok(arriba.y < -0.4 && Math.abs(arriba.x) < 1e-9, 'borde de arriba abajo: hacia arriba de la pantalla');
});

test('la inclinación nunca pasa de 1, por más que se incline', () => {
  const i = inclinacionAcostado(acostado({ derechaAbajo: 50, arribaAbajo: 30 }));
  assert.ok(Math.abs(Math.hypot(i.x, i.y) - 1) < 1e-9);
  const media = inclinacionAcostado(acostado({ derechaAbajo: 10 }), 20);
  assert.ok(media.x > 0.45 && media.x < 0.55, 'a medio camino del tope vale la mitad');
});

test('Safari da la lectura con el signo contrario y el resultado es el mismo', () => {
  for (const lectura of [acostado({ derechaAbajo: 12, arribaAbajo: -7 }), acostado({ derechaAbajo: -4, arribaAbajo: 15 })]) {
    const a = inclinacionAcostado(lectura);
    const b = inclinacionAcostado(alReves(lectura));
    assert.ok(Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9);
  }
  for (const ladeo of [-25, 8, 30]) {
    assert.ok(Math.abs(ladeoDePie(dePie(ladeo)) - ladeoDePie(alReves(dePie(ladeo)))) < 1e-9);
  }
});

test('de pie, el ladeo es positivo a la derecha y negativo a la izquierda', () => {
  assert.ok(Math.abs(ladeoDePie(dePie(0))) < 1e-9);
  assert.ok(Math.abs(ladeoDePie(dePie(20)) - grados(20)) < 1e-9);
  assert.ok(Math.abs(ladeoDePie(dePie(-35)) + grados(35)) < 1e-9);
});

test('con el celular acostado no hay ladeo, y sin lectura no hay respuesta', () => {
  assert.equal(ladeoDePie({ x: 0.8, y: -0.5, z: G }), 0);
  assert.equal(ladeoDePie(null), null);
  assert.equal(ladeoDePie({ x: null, y: null, z: null }), null);
  assert.equal(inclinacionAcostado(null), null);
  assert.equal(inclinacionAcostado({ x: null, y: null, z: null }), null);
});
