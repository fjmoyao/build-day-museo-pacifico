// El sensor de movimiento del celular, para las experiencias que lo usan: el
// guasá (agitar), la batea (menear) y el potrillo (remar).

/**
 * Pide el sensor de movimiento. En iOS hay que pedirlo dentro de un toque; en
 * otros navegadores no hace falta permiso. Devuelve una promesa: true si se
 * puede usar.
 */
export function pedirMovimiento() {
  if (typeof DeviceMotionEvent === 'undefined') return Promise.resolve(false);
  if (typeof DeviceMotionEvent.requestPermission === 'function') {
    return DeviceMotionEvent.requestPermission()
      .then((respuesta) => respuesta === 'granted')
      .catch(() => false);
  }
  return Promise.resolve(true);
}

/** Si este navegador tiene sensor de movimiento al que pedirle permiso. */
export function hayMovimiento() {
  return typeof DeviceMotionEvent !== 'undefined';
}

/**
 * Escucha el sensor. `alLeer` recibe la aceleración con la gravedad incluida
 * ({ x, y, z } en m/s²) y el tiempo en milisegundos. Devuelve la función que
 * deja de escuchar.
 */
export function escucharMovimiento(alLeer) {
  function alMoverse(e) {
    const a = e.accelerationIncludingGravity;
    if (!a || (a.x == null && a.y == null && a.z == null)) return;
    alLeer(a, e.timeStamp || performance.now());
  }
  window.addEventListener('devicemotion', alMoverse);
  return () => window.removeEventListener('devicemotion', alMoverse);
}
