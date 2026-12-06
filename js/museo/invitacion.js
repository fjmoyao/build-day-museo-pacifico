// La invitación: al tocar una pieza, el museo pregunta si el visitante quiere
// vivir la experiencia. Es un cartel HTML sobre el mundo 3D.

const contenedor = document.getElementById('invitacion');
let cerrarActual = null;

function elemento(etiqueta, clase, texto) {
  const e = document.createElement(etiqueta);
  if (clase) e.className = clase;
  if (texto) e.textContent = texto;
  return e;
}

/**
 * Abre la invitación de una obra.
 * - alAceptar corre dentro del toque en "Vivir la experiencia": ahí es donde
 *   iOS deja pedir permisos de micrófono o de movimiento.
 * - alCerrar corre siempre que el cartel se cierra, se acepte o no.
 */
export function abrirInvitacion(obra, { alAceptar, alCerrar }) {
  if (cerrarActual) cerrarActual();

  const cartel = elemento('div', 'invitacion-cartel');
  cartel.setAttribute('role', 'dialog');
  cartel.setAttribute('aria-modal', 'true');
  cartel.setAttribute('aria-label', `Experiencia: ${obra.nombre}`);

  const cuerpo = elemento('div', 'invitacion-cuerpo');
  cuerpo.append(
    elemento('p', 'invitacion-gesto', obra.gesto),
    elemento('h2', 'invitacion-titulo', obra.nombre),
    elemento('p', 'invitacion-pregunta', '¿Quieres vivir la experiencia?'),
    elemento('p', 'invitacion-texto', obra.invitacion)
  );

  const aceptar = elemento('button', 'boton', 'Vivir la experiencia');
  aceptar.type = 'button';
  const seguir = elemento('button', 'boton boton-claro boton-chico', 'Seguir recorriendo');
  seguir.type = 'button';
  const botones = elemento('div', 'invitacion-botones');
  botones.append(aceptar, seguir);
  cuerpo.append(botones);

  cartel.append(elemento('div', 'cenefa'), cuerpo);
  contenedor.replaceChildren(cartel);
  contenedor.hidden = false;
  document.body.classList.add('con-invitacion');

  let cerrado = false;
  function cerrar() {
    if (cerrado) return;
    cerrado = true;
    cerrarActual = null;
    contenedor.hidden = true;
    contenedor.replaceChildren();
    contenedor.removeEventListener('click', alFondo);
    document.body.classList.remove('con-invitacion');
    if (alCerrar) alCerrar();
  }
  cerrarActual = cerrar;

  // Tocar fuera del cartel equivale a seguir recorriendo. El toque que abrió
  // el cartel no cuenta: en pantallas táctiles el navegador manda después un
  // clic en el mismo punto, que ya cae sobre el fondo y lo cerraría enseguida.
  const abierto = performance.now();
  function alFondo(e) {
    if (e.target !== contenedor || performance.now() - abierto < 450) return;
    cerrar();
  }
  contenedor.addEventListener('click', alFondo);

  seguir.addEventListener('click', cerrar);
  aceptar.addEventListener('click', () => {
    // Primero lo que necesita el toque (permisos); después se cierra el cartel.
    if (alAceptar) alAceptar();
    cerrar();
  });
}
