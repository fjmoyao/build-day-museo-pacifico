// El anfitrión de las experiencias: abre la pantalla de una experiencia sobre
// el museo y la cierra para volver a la sala.
//
// Una experiencia es un objeto con:
//   pedirPermiso()            opcional. Se llama dentro del toque de "Vivir la
//                             experiencia", sin esperar nada antes, porque iOS
//                             solo deja pedir permisos dentro de un toque.
//                             Devuelve una promesa con el resultado.
//   montar(cuerpo, contexto)  construye la experiencia dentro de `cuerpo`.
//                             contexto = { obra, permiso, salir }.
//                             Devuelve una función que apaga sensores y limpia.

const contenedor = document.getElementById('experiencia');
const registro = new Map();
let abierta = null;

export function registrarExperiencia(id, experiencia) {
  registro.set(id, experiencia);
}

function elemento(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

/** Lo que se muestra mientras una experiencia todavía no está construida. */
const proximamente = {
  montar(cuerpo, { obra, salir }) {
    const caja = elemento('div', 'exp-pronto');
    const boton = elemento('button', 'boton', 'Volver al museo');
    boton.type = 'button';
    boton.addEventListener('click', salir);
    caja.append(
      elemento('p', 'exp-pronto-gesto', obra.gesto),
      elemento('h2', 'exp-pronto-titulo', 'Esta experiencia llegará pronto'),
      elemento('p', 'exp-pronto-texto', `Muy pronto vas a poder ${obra.gesto.toLowerCase()} aquí mismo. Por ahora, sigue recorriendo el museo.`),
      boton
    );
    cuerpo.append(caja);
    return () => {};
  },
};

/**
 * Abre la experiencia de una obra. Debe llamarse dentro del toque que la
 * acepta. `alSalir` corre cuando el visitante vuelve al museo.
 */
export function abrirExperiencia(obra, { alSalir } = {}) {
  if (abierta) return;

  const experiencia = registro.get(obra.id) || proximamente;

  // Dentro del toque, sin esperar nada antes.
  let permiso = Promise.resolve(null);
  if (experiencia.pedirPermiso) {
    try {
      permiso = Promise.resolve(experiencia.pedirPermiso()).catch(() => null);
    } catch {
      permiso = Promise.resolve(null);
    }
  }

  const barra = elemento('header', 'exp-barra');
  const volver = elemento('button', 'exp-volver', '‹ Museo');
  volver.type = 'button';
  volver.setAttribute('aria-label', 'Volver al museo');
  barra.append(volver, elemento('h2', 'exp-nombre', obra.nombre), elemento('span', 'exp-relleno'));

  const cuerpo = elemento('div', 'exp-cuerpo');
  contenedor.replaceChildren(barra, cuerpo);
  contenedor.hidden = false;
  document.body.classList.add('en-experiencia');

  let desmontar = null;
  let cerrada = false;

  function salir() {
    if (cerrada) return;
    cerrada = true;
    try {
      if (desmontar) desmontar();
    } catch (error) {
      console.warn('La experiencia no cerró limpia:', error);
    }
    contenedor.hidden = true;
    contenedor.replaceChildren();
    document.body.classList.remove('en-experiencia');
    abierta = null;
    if (alSalir) alSalir();
  }

  abierta = { obra, salir };
  volver.addEventListener('click', salir);

  try {
    desmontar = experiencia.montar(cuerpo, { obra, permiso, salir });
  } catch (error) {
    console.error('No se pudo abrir la experiencia:', error);
    desmontar = proximamente.montar(cuerpo, { obra, salir });
  }
}
