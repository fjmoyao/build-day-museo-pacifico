import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  REMO,
  PALADA,
  SALIDA,
  CASA,
  proa,
  corrienteEn,
  muelleDeLlegada,
  sembrarPalizadas,
  distanciaAPalizada,
  crearViaje,
  crearDetectorDePaladas,
} from '../js/logica/remo.js';
import { tierraAdentro } from '../js/logica/paisaje.js';

const PASO = 1 / 60;

/** Deja correr el viaje `segundos`, llamando a `cadaCuadro` antes de cada paso. Devuelve lo que pasó. */
function navegar(viaje, segundos, cadaCuadro = () => {}) {
  const eventos = [];
  for (let i = 0; i < Math.round(segundos / PASO); i++) {
    cadaCuadro(i * PASO, i);
    eventos.push(...viaje.avanzar(PASO));
  }
  return eventos;
}

/** Una boga que rema cada 0,7 s del lado que la acerca al muelle. */
function bogarAlMuelle(viaje, segundos) {
  let lado = 1;
  return navegar(viaje, segundos, (t, i) => {
    if (i % 42 !== 0) return;
    const desvio = viaje.haciaLaMeta;
    // Remar a la derecha gira a la izquierda: si el muelle queda a la
    // izquierda, se rema a la derecha. Si va derecho, se alterna.
    if (Math.abs(desvio) > 0.12) lado = desvio > 0 ? 1 : -1;
    else lado = -lado;
    viaje.palada(lado);
  });
}

test('la canoa sale del muelle de la casa, en el agua y mirando río abajo', () => {
  assert.ok(tierraAdentro(SALIDA.x, SALIDA.z) < -5, 'sale con agua alrededor');
  assert.ok(Math.hypot(SALIDA.x - CASA.x, SALIDA.z - CASA.z) > CASA.radio, 'sale fuera de la casa');
  const adelante = proa(SALIDA.rumbo);
  assert.ok(adelante.x > 0.99 && Math.abs(adelante.z) < 1e-9);
});

test('el muelle de llegada sale de la orilla y su punta queda en el agua', () => {
  const m = muelleDeLlegada();
  assert.ok(tierraAdentro(m.x, m.z) < -REMO.margenOrilla, 'a la punta se puede llegar sin encallar');
  assert.ok(tierraAdentro(m.raiz.x, m.raiz.z) > 0, 'el muelle nace en tierra');
  assert.ok(m.x - SALIDA.x > 60, 'queda río abajo, a un buen trecho');
});

test('sin remar, la corriente se lleva la canoa río abajo, despacio', () => {
  const viaje = crearViaje({ palizadas: [] });
  navegar(viaje, 10);
  const avance = viaje.estado.x - SALIDA.x;
  assert.ok(avance > 3 && avance < 8, `avanzó ${avance} m`);
  const c = corrienteEn(30);
  assert.ok(c.x > 0 && Math.abs(Math.hypot(c.x, c.z) - 1) < 1e-9);
});

test('una palada empuja la canoa y el agua la va frenando', () => {
  const viaje = crearViaje({ palizadas: [] });
  viaje.palada(1);
  assert.ok(Math.abs(viaje.estado.velocidad - REMO.impulso) < 1e-9);
  navegar(viaje, 8);
  assert.ok(viaje.estado.velocidad < 0.1);
  for (let i = 0; i < 30; i++) viaje.palada(i % 2 ? 1 : -1);
  assert.ok(viaje.estado.velocidad <= REMO.velocidadMaxima);
});

test('remar a la derecha gira a la izquierda; alternar lleva derecho', () => {
  const derecha = crearViaje({ palizadas: [] });
  navegar(derecha, 4, (t, i) => i % 40 === 0 && derecha.palada(1));
  assert.ok(derecha.estado.rumbo > SALIDA.rumbo + 0.5, 'la proa se fue a la izquierda');

  const izquierda = crearViaje({ palizadas: [] });
  navegar(izquierda, 4, (t, i) => i % 40 === 0 && izquierda.palada(-1));
  assert.ok(izquierda.estado.rumbo < SALIDA.rumbo - 0.5, 'la proa se fue a la derecha');

  const alternando = crearViaje({ palizadas: [] });
  let lado = 1;
  navegar(alternando, 6, (t, i) => {
    if (i % 40 !== 0) return;
    alternando.palada(lado);
    lado = -lado;
  });
  assert.ok(Math.abs(alternando.estado.rumbo - SALIDA.rumbo) < 0.35, 'el rumbo casi no cambia');
  assert.ok(alternando.estado.x - SALIDA.x > 9, 'y avanza');
});

test('la orilla no se deja pisar: la canoa encalla y vuelve al agua', () => {
  const viaje = crearViaje({ palizadas: [] });
  // Derecho hacia la orilla derecha, remando parejo.
  viaje.estado.rumbo = Math.PI;
  let lado = 1;
  const eventos = navegar(viaje, 40, (t, i) => {
    if (i % 40 !== 0) return;
    viaje.palada(lado);
    lado = -lado;
  });
  assert.ok(eventos.includes('orilla'));
  assert.ok(tierraAdentro(viaje.estado.x, viaje.estado.z) <= -REMO.margenOrilla + 1e-6);
});

test('las palizadas quedan en el agua, entre la salida y el muelle, y estorban el camino recto', () => {
  const palizadas = sembrarPalizadas();
  const meta = muelleDeLlegada();
  assert.ok(palizadas.length >= 5);
  for (const p of palizadas) {
    assert.ok(tierraAdentro(p.x, p.z) < -4, 'palizada en la orilla');
    assert.ok(p.x > SALIDA.x + 8 && p.x < meta.x - 8, 'ni encima de la salida ni del muelle');
  }
  // Quien rema derecho al muelle sin esquivar, choca.
  const viaje = crearViaje();
  const eventos = bogarAlMuelle(viaje, 60);
  assert.ok(eventos.includes('choque'));
});

test('una palizada frena la canoa y no se deja atravesar', () => {
  const tronco = { x: 20, z: 15, giro: Math.PI / 2, largo: 6, radio: 0.3 };
  const viaje = crearViaje({ palizadas: [tronco] });
  let lado = 1;
  const eventos = navegar(viaje, 8, (t, i) => {
    if (i % 40 === 0) {
      viaje.palada(lado);
      lado = -lado;
    }
    // En ningún momento la canoa queda metida en el tronco: ni el centro ni la proa.
    if (i > 0) {
      const e = viaje.estado;
      const adelante = proa(e.rumbo);
      const punta = { x: e.x + adelante.x * REMO.eslora, z: e.z + adelante.z * REMO.eslora };
      assert.ok(distanciaAPalizada(e, tronco).distancia >= tronco.radio + REMO.radioCanoa - 1e-6);
      assert.ok(distanciaAPalizada(punta, tronco).distancia >= tronco.radio + REMO.radioPunta - 1e-6, 'la proa atravesó el tronco');
    }
  });
  assert.equal(eventos.filter((e) => e === 'choque').length, 1, 'un choque, no uno por cuadro');
  assert.equal(viaje.estado.choques, 1);
  assert.ok(viaje.estado.velocidad < REMO.velocidadMaxima);
});

test('bogando hacia el muelle se llega en menos de un minuto y medio', () => {
  const viaje = crearViaje({ palizadas: [] });
  const eventos = bogarAlMuelle(viaje, 90);
  assert.equal(eventos.filter((e) => e === 'llegada').length, 1);
  assert.ok(viaje.estado.llegada);
  assert.ok(viaje.estado.tiempo > 20 && viaje.estado.tiempo < 70, `tardó ${viaje.estado.tiempo} s`);
  // Ya en el muelle, las paladas no cuentan y el reloj se detiene.
  const tiempo = viaje.estado.tiempo;
  assert.equal(viaje.palada(1), false);
  navegar(viaje, 2);
  assert.equal(viaje.estado.tiempo, tiempo);
});

test('la canoa no puede meterse debajo de la casa del museo', () => {
  const viaje = crearViaje({ palizadas: [] });
  viaje.estado.rumbo = Math.PI / 2 + 0.9;
  let lado = 1;
  navegar(viaje, 20, (t, i) => {
    if (i % 40 !== 0) return;
    viaje.palada(lado);
    lado = -lado;
  });
  assert.ok(Math.hypot(viaje.estado.x - CASA.x, viaje.estado.z - CASA.z) >= CASA.radio - 1e-6);
});

test('ladear el celular a un lado y al otro da una palada por cada ladeo', () => {
  const detector = crearDetectorDePaladas();
  const paladas = [];
  // Un vaivén por segundo, de 25 grados, durante 4 segundos.
  for (let i = 0; i < 240; i++) {
    const p = detector.procesar(0.44 * Math.sin((2 * Math.PI * i) / 60), i * (1000 / 60));
    if (p) paladas.push(p.lado);
  }
  assert.equal(paladas.length, 8);
  paladas.forEach((lado, i) => assert.equal(lado, i % 2 ? -1 : 1, 'se alternan los lados'));
});

test('el temblor de la mano no rema, y sostener el ladeo da una sola palada', () => {
  const quieto = crearDetectorDePaladas();
  let cuenta = 0;
  for (let i = 0; i < 180; i++) if (quieto.procesar(0.08 * Math.sin(i * 1.3), i * 16)) cuenta++;
  assert.equal(cuenta, 0);

  const sostenido = crearDetectorDePaladas();
  cuenta = 0;
  for (let i = 0; i < 180; i++) if (sostenido.procesar(0.5, i * 16)) cuenta++;
  assert.equal(cuenta, 1);
  assert.ok(PALADA.rearme < PALADA.umbral);

  // Sin lectura no pasa nada.
  assert.equal(sostenido.procesar(null, 5000), null);
});

test('se puede remar dos veces del mismo lado si el celular vuelve al centro', () => {
  const detector = crearDetectorDePaladas();
  const paladas = [];
  for (let i = 0; i < 240; i++) {
    // Se recuesta a la derecha, vuelve al centro, y otra vez a la derecha.
    const ladeo = Math.max(0, 0.45 * Math.sin((2 * Math.PI * i) / 60));
    const p = detector.procesar(ladeo, i * (1000 / 60));
    if (p) paladas.push(p.lado);
  }
  assert.deepEqual(paladas, [1, 1, 1, 1]);
});
