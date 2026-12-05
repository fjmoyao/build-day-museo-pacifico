# Constitución — Museo Vivo del Pacífico

Principios que no se negocian durante la construcción. Si una decisión choca con
alguno, gana la constitución. Si dos principios chocan entre sí, gana el que
aparece primero.

## 1. El demo funciona, siempre

- La rama `main` siempre se puede abrir y mostrar. Nada roto se sube.
- Cada sensor tiene un plan B táctil: si el micrófono o el movimiento fallan o
  se niega el permiso, la experiencia se puede vivir igual con el dedo.
- Ante la duda entre agregar algo nuevo y asegurar lo que ya existe, se asegura
  lo que ya existe.

## 2. Cultura viva, contada con respeto

- Se habla en presente: estas tradiciones siguen sonando hoy.
- Se nombra a los pueblos y los lugares (Emberá, Wounaan, comunidades
  afrocolombianas, Guapi, Tumaco, Quibdó...). Nada de "tribus" ni exotismo.
- Sin caricaturas. La cerbatana apunta a una diana, nunca a personas ni animales.
- Todo dato de una descripción es verificable. Si no hay certeza, no se escribe.

## 3. Un museo que se recorre y se vive

- Es un mundo 3D: el visitante camina por la sala y se acerca a las obras. No es
  un menú de tarjetas.
- Cada obra tiene su montaje: la pieza, su descripción y su luz, como en un
  museo de verdad.
- La experiencia interactiva es una invitación. Al tocar la obra el museo
  pregunta si se quiere vivir, y el visitante decide.
- Recorrer el museo no necesita instrucciones, y cada experiencia se entiende en
  menos de 5 segundos.
- Textos cortos: una descripción se lee completa sin hacer scroll.

## 4. Pensado para el iPhone en la mano

- Safari de iOS, vertical, usable con una sola mano.
- Lo que no funciona en el iPhone real no cuenta como terminado.
- El mundo 3D se mueve fluido. Si no, se simplifica la escena; la fluidez no se
  sacrifica.
- En español, con tono cálido y cercano.

## 5. Simple, con una sola dependencia

- HTML, CSS y JavaScript puro, sin paso de compilación.
- La única librería permitida es Three.js, y va copiada dentro del repo. El demo
  no depende de un servidor de terceros.
- Sin archivos externos de arte ni de audio: la sala y las piezas se modelan por
  código y los sonidos se sintetizan con Web Audio.
- Las dos tipografías de la portada (Fraunces y Figtree) van copiadas dentro
  del repo, igual que Three.js. Nada se carga desde servidores de terceros.
- La lógica (detectar un soplo, una agitación, calcular una nota, mover al
  visitante) vive en funciones puras, separadas de la pantalla y de los
  sensores.

## 6. Primero el museo, después las experiencias

- El museo con las tres obras montadas y descritas se termina antes de empezar
  la primera experiencia.
- Luego se hace una experiencia a la vez, completa (interacción, sonido, plan B)
  antes de empezar la siguiente.
- Una obra cuya experiencia no está lista se exhibe igual; su invitación avisa
  que llegará pronto.
- Un commit por tarea terminada, con el demo funcionando.
- El orden de las experiencias es el orden de prioridad: cerbatana, marimba,
  guasá.

## 7. Pruebas cortas y rápidas

- Las pruebas automáticas corren en menos de 5 segundos y sin instalar nada.
- Solo se prueba la lógica pura; lo demás se revisa con una lista manual de
  menos de 2 minutos en el iPhone.
- No se hace commit de una tarea si `npm test` falla.

## Regla de corte

Cuando el tiempo no alcanza se recorta en este orden: primero lo opcional
(cununo), luego el pulido visual, luego el detalle de la escena 3D, luego la
profundidad de una experiencia y por último la experiencia del guasá, que
quedaría solo como obra exhibida. Nunca se recorta el principio 1.
