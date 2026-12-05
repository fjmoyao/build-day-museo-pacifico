// El visitante: una cámara en primera persona. Arrastrar gira la mirada; un
// toque corto es una orden de caminar hasta ese punto o hasta esa obra.

import * as THREE from '../../vendor/three/three.module.js';
import {
  esToque,
  girarMirada,
  destinoValido,
  posicionCaminando,
  duracionCaminata,
  giroMasCorto,
  distancia,
  suavizar,
} from '../logica/recorrido.js';

export function crearRecorrido(museo, { sala, entrada, alMoverse = () => {} }) {
  const { camara, canvas, escena } = museo;

  let activo = true;
  let mirada = { rumbo: 0, inclinacion: 0 };
  let posicion = { x: entrada.x, z: entrada.z };
  let caminata = null;
  let obstaculos = [];
  let tocables = [];
  let alTocarObra = null;

  // ----- Marca en el piso: muestra a dónde se va a caminar -----
  const marca = new THREE.Mesh(
    new THREE.RingGeometry(0.2, 0.3, 32),
    new THREE.MeshBasicMaterial({ color: 0xf2b01e, transparent: true, opacity: 0, depthWrite: false })
  );
  marca.rotation.x = -Math.PI / 2;
  marca.position.y = 0.02;
  marca.visible = false;
  escena.add(marca);

  function aplicarCamara(alturaExtra = 0) {
    camara.position.set(posicion.x, sala.altoOjos + alturaExtra, posicion.z);
    camara.rotation.set(mirada.inclinacion, mirada.rumbo, 0);
  }

  // ----- Caminar -----
  /**
   * Camina hasta un punto. Si se da un rumbo, la mirada gira hacia él mientras
   * se camina (así se llega mirando la obra).
   */
  function caminarA(destino, { rumbo = null, inclinacion = null, alLlegar = null, conMarca = true } = {}) {
    const origen = { ...posicion };
    const largo = distancia(origen, destino);
    caminata = {
      origen,
      destino: { x: destino.x, z: destino.z },
      avance: 0,
      duracion: duracionCaminata(origen, destino),
      pasos: Math.max(1, Math.round(largo / 0.75)),
      miradaInicial: { ...mirada },
      rumbo,
      inclinacion,
      alLlegar,
    };
    if (conMarca && largo > 0.3) {
      marca.position.set(destino.x, 0.02, destino.z);
      marca.visible = true;
      marca.material.opacity = 0.95;
      marca.scale.setScalar(1);
    }
    alMoverse('caminar');
  }

  function avanzar(dt) {
    if (!caminata) return;
    const c = caminata;
    c.avance = Math.min(c.avance + dt / c.duracion, 1);
    posicion = posicionCaminando(c.origen, c.destino, c.avance);

    const s = suavizar(c.avance);
    if (c.rumbo !== null) {
      mirada.rumbo = c.miradaInicial.rumbo + giroMasCorto(c.miradaInicial.rumbo, c.rumbo) * s;
    }
    if (c.inclinacion !== null) {
      mirada.inclinacion = c.miradaInicial.inclinacion + (c.inclinacion - c.miradaInicial.inclinacion) * s;
    }

    // Vaivén de los pasos, que se apaga al llegar.
    const vaiven = Math.abs(Math.sin(c.avance * Math.PI * c.pasos)) * 0.035 * Math.sin(c.avance * Math.PI);
    aplicarCamara(vaiven);

    marca.material.opacity = 0.95 * (1 - s);
    marca.scale.setScalar(1 + s * 0.6);

    if (c.avance >= 1) {
      caminata = null;
      marca.visible = false;
      aplicarCamara();
      if (c.alLlegar) c.alLlegar();
    }
  }
  museo.enCadaCuadro(avanzar);

  // ----- Tocar: caminar al piso o a una obra -----
  const rayo = new THREE.Raycaster();
  const planoPiso = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const puntero = new THREE.Vector2();
  const puntoPiso = new THREE.Vector3();

  function tocar(clienteX, clienteY) {
    const caja = canvas.getBoundingClientRect();
    puntero.set(
      ((clienteX - caja.left) / caja.width) * 2 - 1,
      -((clienteY - caja.top) / caja.height) * 2 + 1
    );
    rayo.setFromCamera(puntero, camara);

    // Primero las obras: tocarlas tiene prioridad sobre el piso.
    if (tocables.length && alTocarObra) {
      const golpes = rayo.intersectObjects(tocables, true);
      if (golpes.length) {
        let objeto = golpes[0].object;
        while (objeto && !objeto.userData.obra) objeto = objeto.parent;
        if (objeto) {
          alTocarObra(objeto.userData.obra);
          return;
        }
      }
    }

    // Después el piso. Se usa el plano completo y se corrige hacia dentro de la
    // sala, así tocar una baranda o el río también sirve para acercarse al borde.
    if (!rayo.ray.intersectPlane(planoPiso, puntoPiso)) return;
    const destino = destinoValido(posicion, { x: puntoPiso.x, z: puntoPiso.z }, sala, obstaculos);
    if (distancia(posicion, destino) < 0.15) return;
    caminarA(destino);
  }

  // ----- Gestos -----
  let gesto = null;

  function alBajar(e) {
    if (!activo || gesto) return;
    gesto = {
      id: e.pointerId,
      x0: e.clientX,
      y0: e.clientY,
      x: e.clientX,
      y: e.clientY,
      inicio: performance.now(),
      recorrido: 0,
    };
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Algunos navegadores no capturan punteros sintéticos; no es grave.
    }
  }

  function alMover(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    const dx = e.clientX - gesto.x;
    const dy = e.clientY - gesto.y;
    gesto.x = e.clientX;
    gesto.y = e.clientY;
    gesto.recorrido += Math.hypot(dx, dy);
    if (!activo) return;

    // Los primeros píxeles no giran: pueden ser el temblor de un toque.
    if (gesto.recorrido < 6) return;

    mirada = girarMirada(mirada, dx, dy);
    // Si el visitante mueve la mirada mientras camina, manda él: la caminata
    // deja de girarle la cabeza.
    if (caminata) {
      caminata.rumbo = null;
      caminata.inclinacion = null;
    } else {
      aplicarCamara();
    }
    alMoverse('mirar');
  }

  function alSubir(e) {
    if (!gesto || e.pointerId !== gesto.id) return;
    const g = gesto;
    gesto = null;
    if (!activo) return;
    const fueToque = esToque(e.clientX - g.x0, e.clientY - g.y0, performance.now() - g.inicio) && g.recorrido < 20;
    if (fueToque) tocar(e.clientX, e.clientY);
  }

  function alCancelar(e) {
    if (gesto && e.pointerId === gesto.id) gesto = null;
  }

  canvas.addEventListener('pointerdown', alBajar);
  canvas.addEventListener('pointermove', alMover);
  canvas.addEventListener('pointerup', alSubir);
  canvas.addEventListener('pointercancel', alCancelar);

  aplicarCamara();

  return {
    caminarA,
    /** Obstáculos que no se pueden pisar: [{ x, z, radio }]. */
    fijarObstaculos(lista) {
      obstaculos = lista;
    },
    /** Objetos 3D que responden al toque; cada uno lleva userData.obra. */
    fijarTocables(lista, alTocar) {
      tocables = lista;
      alTocarObra = alTocar;
    },
    /** Apaga o enciende los gestos (por ejemplo, con una invitación abierta). */
    activar(valor) {
      activo = valor;
      if (!valor) gesto = null;
    },
    get posicion() {
      return { ...posicion };
    },
    get mirada() {
      return { ...mirada };
    },
    get caminando() {
      return caminata !== null;
    },
  };
}
