# Pruebas — Museo Vivo del Pacífico

Tres niveles, todos cortos. Ninguno necesita instalar nada.

| Nivel | Qué revisa | Cuándo | Duración |
|---|---|---|---|
| Automáticas | Lógica pura (`js/logica`) | Antes de cada commit | Menos de 5 s |
| Humo | El museo y cada experiencia en el iPhone real | Al terminar cada una | 30 a 45 s |
| Pre-demo | Todo el recorrido | Una vez, antes de presentar | 2 min |

## 1. Automáticas

Comando: `npm test`

Usa el ejecutor de pruebas que trae Node (`node --test`). Sin dependencias.
Cada archivo de `js/logica` tiene su archivo en `pruebas/`. Three.js no se carga
en las pruebas.

### `pruebas/recorrido.test.js`
- Un toque corto y casi sin movimiento cuenta como toque; uno largo o con
  arrastre, no.
- Un destino fuera de la sala se corrige a un punto dentro de ella.
- Un destino dentro de un pedestal se corrige a un punto fuera de él.
- La caminata empieza en el origen, termina en el destino y a mitad de camino
  está entre los dos.
- El punto frente a una obra queda a la distancia de lectura y mirando hacia
  ella.

### `pruebas/rio.test.js`
- El oleaje queda entre -1 y 1, es el mismo con la misma semilla y se repite sin
  costura.
- Las normales del agua miran hacia arriba y respetan la pendiente máxima; un
  agua quieta da normales rectas.
- Las gotas del sonido de fondo son suaves, cortas y espaciadas.

### `pruebas/casa.test.js`
- El techo llega a la cumbrera en el centro y al alero sobre los postes.
- Hay un poste a cada lado de cada fila, en el borde de la sala.
- Los pares cubren el techo de punta a punta, y las varas van sobre su
  pendiente.
- La puerta queda frente a la entrada y las barandas la dejan libre; el resto
  del frente y los dos costados quedan cerrados.
- La escalera baja de la puerta al muelle con peldaños parejos.
- El muelle queda fuera de la sala, frente a la puerta y sobre el agua, y la
  canoa flota en el río, amarrada a su punta.
- Sobre cada obra hay techo suficiente para colgarle su lámpara.

### `pruebas/paisaje.test.js`
- La casa queda dentro del río, lejos de las dos orillas, y entre orilla y
  orilla siempre hay agua.
- El terreno nace al nivel del agua y sube tierra adentro.
- La selva sale igual con la misma semilla.
- Toda planta crece en tierra, fuera del despeje de la casa y dentro del
  alcance, sobre el terreno.
- La selva es tupida, está en las dos orillas, usa todas las especies y no se
  pasa del presupuesto de dibujo del celular.
- Las plantas van ordenadas de la más cercana a la más lejana.
- Cada planta tiene el tamaño y la proporción de su especie.
- La luz le llega a cada planta del lado del sol; río abajo quedan a contraluz.
- La bruma flota lejos de la casa, por encima del agua, y no tapa del todo.
- El mapa de orillas marca el bajo junto a la tierra y nada en mitad del río.

### `pruebas/soplo.test.js`
- El umbral calculado queda por encima del ruido ambiente medido.
- Silencio (volumen bajo el umbral) no produce soplo.
- Un pico muy corto (un golpe, una sílaba) no produce soplo.
- El dardo sale al dejar de soplar, no antes.
- Un soplo produce exactamente un dardo, aunque sea muy largo; dos soplos
  separados son dos.
- Un soplo más largo da más fuerza que uno breve; la fuerza queda entre 0 y 1.
- Soplar más duro no cambia la fuerza: cuenta la duración.
- La carga crece mientras se sopla.
- Un bajón corto en medio del soplo no lo parte en dos.
- Durante la pausa posterior a un soplo no se detecta otro.

### `pruebas/diana.test.js`
- Fuerza 0 no llega a la diana.
- La fuerza ideal, sin desvío, da el puntaje máximo.
- Más fuerza llega más alto.
- Soplar con la cerbatana muy desviada falla la diana.
- El puntaje nunca es negativo ni supera el máximo.
- El vaivén de la cerbatana se mantiene entre -1 y 1.

### `pruebas/marimba.test.js`
- Hay al menos 8 teclas, cada una con nombre y frecuencia.
- Las frecuencias suben de la tecla más grave a la más aguda.
- Todas las frecuencias están en un rango audible razonable (100 a 2000 Hz).
- Las teclas graves son largas y las agudas cortas.
- El toque de muestra usa teclas que existen y va en orden de tiempo.
- El canuto que hace resonar una nota mide un cuarto de su onda; una octava más
  grave pide el doble de largo.
- La marimba de la sala va de la tecla más grave a la más aguda, con teclas y
  canutos cada vez más cortos, y todos caben en su burro.

### `pruebas/agitacion.test.js`
- Celular quieto no produce sacudida, ni siquiera con el temblor de la mano.
- La primera lectura del sensor nunca cuenta.
- Una lectura vacía del sensor se ignora y no provoca una sacudida falsa.
- Un golpe brusco produce una sacudida.
- Agitar normal suena, y suena dos veces por cada ida y vuelta.
- Agitar más fuerte da más intensidad; la intensidad queda entre 0 y 1.
- Girar el celular despacio no cuenta como sacudida.
- Dos golpes dentro de la pausa mínima cuentan como uno.

## 2. Humo (iPhone, página publicada)

### Museo
- [ ] Al entrar veo la sala y, desde ahí, las tres obras.
- [ ] Arrastrar gira la mirada con fluidez, sin mover la página.
- [ ] Tocar el piso me lleva caminando a ese punto.
- [ ] Tocar una obra me deja frente a ella y su placa se lee.
- [ ] Tocar la pieza abre la invitación.
- [ ] "Seguir recorriendo" cierra la invitación y sigo en el mismo lugar.
- [ ] "Vivir la experiencia" abre la experiencia, y al volver estoy frente a la
      misma obra.

### Las obras
- [ ] De cerca se distinguen la chonta pulida, la guadua, la cabuya y el latón,
      y lo pulido brilla.
- [ ] En la cerbatana se ven los dardos, el carcaj y la rana dorada en su
      repisa.
- [ ] En el guasá abierto se ven los clavos y las semillas.
- [ ] Tocar cada obra sigue llevando hasta ella, y tocar la pieza abre la
      invitación.

### La casa
- [ ] El sol deja una franja de luz en el piso, con la sombra de los postes.
- [ ] Mirando hacia arriba se ven los pares, las varas y la palma del techo.
- [ ] Desde la puerta se ven la escalera, el muelle y la canoa meciéndose.
- [ ] Las tres placas se leen bien, les dé el sol o la sombra.
- [ ] Caminar y girar la mirada dentro de la sala sigue fluido.

### Paisaje
- [ ] Al tocar "Entrar", la sala aparece en uno o dos segundos, ya con la selva.
- [ ] Desde la baranda derecha se ve el sol bajo sobre el río; desde la
      izquierda, la cordillera.
- [ ] El agua refleja la selva y el cielo, y el reflejo se mueve con los rizos.
- [ ] Al caminar de un lado a otro, las plantas cercanas pasan por delante de
      las lejanas.
- [ ] Girar la mirada frente al río sigue fluido, sin tirones.

### Cerbatana
- [ ] Soplo breve: el dardo sale y cae corto.
- [ ] Soplo largo: el medidor sube mientras soplo y el dardo llega a la diana.
- [ ] El dardo sale al dejar de soplar, no antes.
- [ ] Soplar con la mira en el centro da más puntos que con la mira a un lado.
- [ ] Un soplo largo lanza un solo dardo.
- [ ] Hablar normal 5 segundos: no sale ningún dardo.
- [ ] Los sonidos del propio juego no lanzan dardos.
- [ ] El botón "Mantén para soplar" lanza sin usar el micrófono.
- [ ] Al volver al museo desaparece el indicador de micrófono de iOS.

### Marimba
- [ ] Cada tecla suena distinto, de grave a agudo.
- [ ] Dos dedos a la vez: suenan dos notas.
- [ ] Deslizar el dedo recorre las teclas sin mover la página.

### Guasá
- [ ] Celular quieto: silencio.
- [ ] Sacudida suave y fuerte: se oye la diferencia.
- [ ] Tocar la ilustración suena sin agitar.

## 3. Lista pre-demo (2 minutos)

- [ ] Modo silencio del iPhone desactivado y volumen alto.
- [ ] Batería suficiente y brillo alto.
- [ ] No molestar activado (sin notificaciones en plena demo).
- [ ] "Agitar para deshacer" desactivado (Ajustes → Accesibilidad → Tocar), para
      que agitar el guasá no abra el aviso de deshacer de iOS.
- [ ] Bloqueo automático de pantalla en "Nunca".
- [ ] Bloqueo de orientación vertical activado, para que agitar el guasá no
      gire la pantalla.
- [ ] Aceptar los permisos de micrófono y de movimiento la primera vez. Si se
      niega el de movimiento, Safari no vuelve a preguntar hasta reabrirlo.
- [ ] En la cerbatana, no hablar junto al celular: una voz fuerte cuenta como
      soplo.
- [ ] Página publicada abierta en Safari y recargada.
- [ ] Portada: toque en "Entrar", suenan la selva y el río, aparece la sala.
- [ ] Recorrido: mirar alrededor y caminar hasta las tres obras.
- [ ] Cerbatana: invitación, permiso aceptado, un soplo, un dardo.
- [ ] Marimba: invitación y suenan las teclas.
- [ ] Guasá: invitación, permiso aceptado, suena al agitar.
- [ ] Desde cada experiencia se vuelve al museo.
- [ ] Video de respaldo guardado en el carrete.
