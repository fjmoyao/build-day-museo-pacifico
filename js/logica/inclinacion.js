// Lógica pura para leer hacia dónde está inclinado el celular a partir de la
// gravedad que mide el sensor de movimiento. Recibe lecturas { x, y, z } en
// m/s² (aceleración con la gravedad incluida); no toca los sensores, así que se
// prueba con Node.
//
// Con el celular quieto, esa lectura apunta hacia arriba en los ejes del
// aparato: x hacia su borde derecho, y hacia su borde de arriba y z saliendo
// de la pantalla. Safari de iOS la entrega con el signo contrario al de los
// demás navegadores; por eso cada función la endereza primero con lo que sabe
// de la postura: acostado, la pantalla mira al cielo; de pie, el borde de
// arriba queda arriba.

const GRAVEDAD = 9.81;

function esLectura(a) {
  return Boolean(a) && (a.x != null || a.y != null || a.z != null);
}

/**
 * Celular acostado, con la pantalla hacia arriba, como una batea. Devuelve
 * hacia qué lado de la pantalla correría el agua: { x, y }, con x hacia la
 * derecha e y hacia abajo. El largo va de 0 (plano) a 1 (inclinado `tope`
 * grados o más). Sin lectura, devuelve null.
 */
export function inclinacionAcostado(lectura, tope = 20) {
  if (!esLectura(lectura)) return null;
  let x = lectura.x || 0;
  let y = lectura.y || 0;
  let z = lectura.z || 0;
  if (z < 0) {
    x = -x;
    y = -y;
    z = -z;
  }
  const g = Math.hypot(x, y, z);
  if (g < 1) return { x: 0, y: 0 };
  const escala = 1 / Math.sin((tope * Math.PI) / 180);
  // El lado que baja es por donde corre el agua.
  let ix = (-x / g) * escala;
  let iy = (y / g) * escala;
  const largo = Math.hypot(ix, iy);
  if (largo > 1) {
    ix /= largo;
    iy /= largo;
  }
  return { x: ix, y: iy };
}

/**
 * Celular de pie, en vertical, ladeado como un timón. Devuelve el ladeo en
 * radianes: positivo si se recuesta hacia la derecha, negativo hacia la
 * izquierda. Con el celular acostado no se puede saber: devuelve 0. Sin
 * lectura, null.
 */
export function ladeoDePie(lectura) {
  if (!esLectura(lectura)) return null;
  let x = lectura.x || 0;
  let y = lectura.y || 0;
  if (y < 0) {
    x = -x;
    y = -y;
  }
  // Acostado, la gravedad casi no se siente en estos dos ejes.
  if (Math.hypot(x, y) < GRAVEDAD * 0.35) return 0;
  return Math.atan2(-x, y);
}
