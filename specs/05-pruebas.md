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
