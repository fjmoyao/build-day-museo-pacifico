import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEJIDO, TINTES, FIGURAS, barrido, enFigura, crearTejido, formaDelCanasto } from '../js/logica/tejido.js';

const VUELTA = Math.PI * 2;

test('el barrido del dedo se mide por el camino más corto', () => {
  assert.ok(Math.abs(barrido(0.1, 0.4) - 0.3) < 1e-9);
  assert.ok(Math.abs(barrido(0.4, 0.1) + 0.3) < 1e-9);
  // Al cruzar de un lado al otro del círculo no da un salto de vuelta entera.
  assert.ok(Math.abs(barrido(Math.PI - 0.1, -Math.PI + 0.1) - 0.2) < 1e-9);
  assert.ok(Math.abs(barrido(-Math.PI + 0.1, Math.PI - 0.1) + 0.2) < 1e-9);
});

test('una vuelta completa del dedo teje una vuelta de puntadas', () => {
  const tejido = crearTejido();
  let nuevas = 0;
  // El dedo gira de a poquitos, como en la pantalla.
  for (let i = 0; i < 100; i++) nuevas += tejido.tejer(VUELTA / 100).length;
  assert.ok(Math.abs(nuevas - TEJIDO.sectores) <= 1, `${nuevas} puntadas`);
  assert.ok(Math.abs(tejido.avance - 1) < 0.03);
});

test('las puntadas salen en orden, en espiral', () => {
  const tejido = crearTejido();
  const nuevas = tejido.tejer(Math.PI).concat(tejido.tejer(Math.PI), tejido.tejer(1));
  nuevas.forEach((p, i) => {
    assert.equal(p.n, i);
    assert.equal(p.vuelta, Math.floor(i / TEJIDO.sectores));
    assert.equal(p.sector, i % TEJIDO.sectores);
  });
  assert.ok(nuevas.some((p) => p.vuelta === 1), 'ya va por la segunda vuelta');
});

test('girar hacia cualquier lado teje, pero un salto del dedo no regala puntadas', () => {
  const tejido = crearTejido();
  assert.ok(tejido.tejer(-1).length > 0);
  const antes = tejido.puntadas.length;
  tejido.tejer(40);
  assert.ok(tejido.puntadas.length - antes <= TEJIDO.sectores / 2 + 1);
});

test('el canasto se termina y no admite más puntadas', () => {
  const tejido = crearTejido();
  for (let i = 0; i < TEJIDO.vueltas * 4 + 4; i++) tejido.tejer(Math.PI / 2);
  assert.ok(tejido.terminado);
  assert.equal(tejido.puntadas.length, tejido.total);
  assert.equal(tejido.total, TEJIDO.sectores * TEJIDO.vueltas);
  assert.equal(tejido.tejer(1).length, 0);
});

test('sin elegir tinte, todo sale en fibra cruda', () => {
  const tejido = crearTejido();
  assert.equal(tejido.tinte, 'crudo');
  tejido.tejer(Math.PI);
  tejido.tejer(Math.PI);
  assert.ok(tejido.puntadas.every((t) => t === 0));
});

test('con un tinte, el dibujo se repite igual alrededor del canasto', () => {
  const tejido = crearTejido();
  assert.ok(tejido.elegir('barro'));
  assert.equal(tejido.figura, FIGURAS[0]);
  for (let i = 0; i < 12; i++) tejido.tejer(Math.PI / 2);
  const ancho = TEJIDO.sectores / TEJIDO.repeticiones;
  const barro = TINTES.findIndex((t) => t.id === 'barro');
  assert.ok(tejido.puntadas.includes(barro), 'hay puntadas teñidas');
  assert.ok(tejido.puntadas.includes(0), 'y fondo de fibra cruda');
  tejido.puntadas.forEach((tinte, n) => {
    // La misma puntada, una repetición más adelante en la misma vuelta.
    const gemela = n + ancho;
    if (gemela >= tejido.puntadas.length) return;
    if (Math.floor(gemela / TEJIDO.sectores) !== Math.floor(n / TEJIDO.sectores)) return;
    assert.equal(tejido.puntadas[gemela], tinte);
  });
});

test('cada tinte nuevo empieza una franja con otra figura; lo ya tejido no cambia', () => {
  const tejido = crearTejido();
  tejido.elegir('achiote');
  tejido.tejer(Math.PI);
  const copia = [...tejido.puntadas];
  const primera = tejido.figura;
  assert.ok(tejido.elegir('barro'));
  assert.notEqual(tejido.figura, primera);
  assert.equal(tejido.elegir('barro'), false, 'elegir el mismo tinte no hace nada');
  assert.equal(tejido.elegir('morado'), false, 'ni un tinte que no existe');
  tejido.tejer(Math.PI);
  assert.deepEqual(tejido.puntadas.slice(0, copia.length), copia);
  tejido.elegir('crudo');
  const desde = tejido.puntadas.length;
  tejido.tejer(Math.PI);
  assert.ok(tejido.puntadas.slice(desde).every((t) => t === 0), 'con fibra cruda no hay figura');
});

test('las tres figuras tiñen unas puntadas sí y otras no, y son simétricas o regulares', () => {
  const ancho = TEJIDO.sectores / TEJIDO.repeticiones;
  for (const figura of FIGURAS) {
    let conTinte = 0;
    let sinTinte = 0;
    for (let hilera = 0; hilera < 12; hilera++) {
      for (let paso = 0; paso < ancho; paso++) {
        if (enFigura(figura, paso, hilera, ancho)) conTinte++;
        else sinTinte++;
        if (figura !== 'escalera') {
          assert.equal(enFigura(figura, paso, hilera, ancho), enFigura(figura, ancho - 1 - paso, hilera, ancho), `${figura} es simétrica`);
        }
      }
    }
    assert.ok(conTinte > 10 && sinTinte > 10, figura);
  }
});

test('plano, el tejido es una espiral que crece hasta el borde', () => {
  let anterior = -1;
  for (let u = 0; u <= TEJIDO.vueltas; u += 0.25) {
    const { radio, alto } = formaDelCanasto(u, 0);
    assert.equal(alto, 0);
    assert.ok(radio > anterior);
    anterior = radio;
  }
  assert.ok(Math.abs(formaDelCanasto(TEJIDO.vueltas, 0).radio - 1) < 1e-9);
});

test('levantado, el canasto tiene asiento plano, panza y boca más cerrada', () => {
  const asiento = formaDelCanasto(TEJIDO.asiento, 1);
  assert.equal(formaDelCanasto(1, 1).alto, 0, 'el asiento no sube');
  let panza = 0;
  let anterior = -1;
  for (let u = TEJIDO.asiento; u <= TEJIDO.vueltas; u += 0.25) {
    const { radio, alto } = formaDelCanasto(u, 1);
    assert.ok(alto >= anterior, 'la pared siempre sube');
    anterior = alto;
    panza = Math.max(panza, radio);
  }
  const boca = formaDelCanasto(TEJIDO.vueltas, 1);
  assert.ok(panza > asiento.radio * 1.3, 'se abomba');
  assert.ok(boca.radio < panza * 0.85, 'y se cierra hacia la boca');
  assert.ok(boca.alto > 0.7);
  // A medio levantar queda entre el plano y el canasto.
  const medio = formaDelCanasto(TEJIDO.vueltas, 0.5);
  assert.ok(medio.alto > 0 && medio.alto < boca.alto);
});
