# Plan de trabajo — Museo Vivo del Pacífico

Cómo se construye lo que pide `02-especificacion.md`, respetando
`01-constitucion.md`.

## Arquitectura

Sitio estático de una sola página. Sin servidor, sin compilación. Tiene dos
capas: el museo 3D (Three.js) y, encima, las experiencias interactivas en 2D.

```
index.html                    portada, lienzo 3D, invitación, experiencias
css/estilos.css               paleta, tipografía, texturas, animaciones
vendor/three/                 Three.js copiado en el repo (única dependencia)
js/app.js                     arranque, cambio entre museo y experiencias
js/audio.js                   motor de sonido (Web Audio)
js/museo/escena.js            escena, luces con sombras y ciclo de dibujo
js/museo/casa.js              la casa: estructura, techo, barandas, muelle y canoa
js/museo/texturas.js          madera, tejido y palma pintados por código, con relieve
js/museo/cielo.js             cielo con nubes, sol y cordillera
js/museo/vegetacion.js        las plantas de la selva, pintadas hoja por hoja
js/museo/selva.js             la selva sembrada en las orillas, terreno y bruma
js/museo/agua.js              el río y su reflejo
js/museo/ambiente.js          rumor del río mientras se recorre la sala
js/museo/obras.js             montaje de cada obra: materiales, placa, lámpara y luz
js/museo/piezas.js            las tres piezas, sus plintos y sus atriles, modelados
js/museo/texturasDePiezas.js  chonta, guadua, cabuya, fique y balso, con relieve
js/museo/taller.js            funde las piezas de un mismo material en una malla
js/museo/recorrido.js         cámara: mirar, caminar, tocar una obra
js/museo/invitacion.js        diálogo "¿Quieres vivir la experiencia?"
js/experiencias/cerbatana.js  micrófono, dardo, diana
js/experiencias/marimba.js    teclas táctiles
js/experiencias/guasa.js      acelerómetro, sonajero
js/logica/recorrido.js        función pura: límites de la sala, caminar, toque
js/logica/soplo.js            función pura: detectar soplo y medir su fuerza
js/logica/agitacion.js        función pura: detectar sacudidas y su intensidad
js/logica/marimba.js          función pura: notas y frecuencias
js/logica/diana.js            función pura: de fuerza de soplo a puntaje
js/logica/rio.js              función pura: oleaje del agua y gotas del sonido
js/logica/paisaje.js          función pura: forma del río, terreno y siembra
js/logica/casa.js             función pura: medidas de la casa y lugar de cada pieza
pruebas/*.test.js             pruebas automáticas de js/logica
specs/                        constitución, especificación, plan, tareas, pruebas
```

Los archivos de `js/logica` no tocan el DOM, Three.js ni los sensores. Por eso
se pueden probar con Node en milisegundos y el navegador los importa tal cual
(módulos ES).

## Decisiones técnicas

### El museo 3D

- Three.js como módulo ES, copiado en `vendor/three/` e importado por ruta
  relativa. Sin CDN y sin `importmap`, para que funcione también en versiones
  anteriores de iOS.
- Todo se modela por código con formas simples (cajas, cilindros, planos). Las
  texturas de madera y de tejido se pintan en un `canvas`. No se descarga ningún
  modelo ni imagen.
- La sala: piso de tablas, postes, vigas de techo y barandas bajas. Afuera, el
  río y la selva (ver "La selva y el paisaje").
- Cada obra: pedestal o soporte, la pieza modelada, una luz propia y una placa
  con texto dibujado en un `canvas` de buena resolución para que se lea al
  acercarse.
- Rendimiento en el iPhone: densidad de píxeles limitada a 2, pocas luces y
  materiales baratos. Las sombras del sol se calculan una sola vez, porque en
  la sala nada se mueve; bajo las piezas siguen las manchas oscuras de
  contacto. El dibujo se detiene mientras hay una experiencia abierta o la
  pestaña está oculta.

### Las obras

- Las piezas se modelan en `js/museo/piezas.js` con formas fieles: teclas y
  tablas de cantos matados, canutos huecos que se engrosan en cada nudo,
  cuerdas que pasan por encima y por debajo, clavos, tapas, amarres.
- Los materiales de las piezas tienen brillo y relieve: chonta y guadua
  pulidas, latón, caucho, semillas lustrosas. Para que lo pulido tenga qué
  reflejar se arma, una sola vez, un entorno borroso con los colores de la
  sala (el resplandor del río, la penumbra del techo, la lámpara). Si el
  celular no puede generarlo, las piezas se ven igual, solo menos pulidas.
- La guadua lleva color por vértice: oscurece los nudos y el hueco del canuto.
- La marimba de la sala sale de `js/logica/marimba.js`: 18 teclas, siete por
  octava. Cada canuto mide un cuarto de la onda de su nota, que es el largo
  que la hace resonar en un tubo cerrado por abajo, y cada tecla se acorta con
  la raíz de su frecuencia. Es una decisión del modelo para que las
  proporciones sean creíbles; no pretende ser la afinación tradicional.
- Como en la casa, las piezas de un mismo material se funden en una malla: cada
  obra son unos veinte dibujos para la tarjeta gráfica, aunque tenga cientos
  de piezas.
- La placa recibe algo de la luz de la sala (le caen el sol y las sombras),
  pero casi todo su brillo es propio, para que se lea siempre.
- Las obras no salen en el reflejo del río: desde el agua no se ven.

### La casa

- Las medidas y el lugar de cada pieza (postes, pares, varas, barandas, puerta,
  escalera, muelle, canoa) salen de `js/logica/casa.js`. `js/museo/casa.js`
  les da forma.
- Se arma como se construye de verdad: pilotes con riostras, postes rollizos,
  soleras, una cercha por fila de postes (tirante, pendolón y jabalcones),
  cumbrera, pares, varas y, encima, la palma.
- Las piezas de un mismo material se funden en una sola malla. Toda la casa son
  menos de veinte dibujos para la tarjeta gráfica, aunque tenga cientos de
  piezas.
- Cada textura trae su relieve, sacado de un mapa de alturas pintado junto con
  el color: la veta y las ranuras del piso, el lomo de cada fibra del tejido,
  las hojas de palma. El piso además tiene brillo: se ve pulido donde más se
  pisa y refleja el sol.
- Las hileras de palma del techo caen justo sobre las varas, una cada 40 cm.
- El sol de la sala usa el mismo rumbo que el sol del cielo, pero más alto (24
  grados en vez de 9): así deja una franja de luz en el piso sin atravesar toda
  la casa.
- La canoa se mece con un vaivén lento; es lo único que se mueve en la casa.

### La portada

- Sigue el diseño "Raíces que suenan": atardecer en el río, un canasto de
  werregue asomando sobre el agua como un sol, palmas, hojas y luciérnagas.
- La escena es un SVG que `js/portada.js` dibuja para el ancho real de la
  pantalla. Con el ancho del diseño (1440 × 900) queda idéntica; en un celular
  en vertical el canasto se achica y las palmas se arriman a los bordes para no
  cruzarse por delante.
- El resto del museo conserva su estilo; solo cambia la portada.

### La selva y el paisaje

- El río serpentea: su forma es una fórmula en `js/logica/paisaje.js`. La casa
  queda dentro del agua, cerca de la orilla de atrás. El sol está bajo, río
  abajo (hacia el mar), y la cordillera queda río arriba.
- Cada planta se pinta por código en un `canvas`, hoja por hoja, con su tronco,
  sus ramas y la luz entrando por un lado. Son quince dibujos (árboles de copa,
  ceiba, yarumo, naidí, chontaduro, coco, plátano, heliconia, mangle, monte
  bajo y tramos de selva cerrada) reunidos en una sola lámina.
- La selva son unas 600 plantas sembradas por franjas, de la orilla hacia
  adentro: mangle y monte en el borde, palmas en la ribera, árboles detrás y
  lomas al fondo. Cada planta es una lámina que gira para mirar al visitante.
  Todas van en una sola malla, así que la selva entera es un solo dibujo para
  la tarjeta gráfica.
- La profundidad sale sola: las plantas están a distintas distancias, así que
  al caminar unas pasan por delante de otras, y la bruma aclara las del fondo
  hacia el color del cielo que tienen detrás.
- El dibujo de cada planta trae la luz por la derecha. Si desde la casa el sol
  le queda a la izquierda, se voltea. Las que quedan a contraluz se oscurecen.
- El viento mece las puntas; el pie de cada planta no se mueve.
- El terreno de las orillas es una malla simple: barro en el filo del agua y
  suelo oscuro subiendo en lomas.
- El cielo se pinta píxel por píxel: degradado de la tarde, nubes con su lado
  al sol y el resplandor alrededor del sol. La cordillera es un arco aparte,
  con tres filas de montañas cada vez más borradas.
- Unos jirones de bruma flotan sobre el agua y entre las lomas.
- Pintar la lámina toma cerca de medio segundo en un computador y más en un
  celular. Se hace mientras el visitante mira la portada, con pausas entre
  planta y planta para no congelarla; si toca "Entrar" antes, la sala espera a
  que la selva esté lista.

### El río

- El río es un solo plano. Todo el movimiento se calcula en la tarjeta gráfica
  al pintar cada píxel: rizos que viajan con la corriente, el destello del sol
  y la sombra de la casa.
- El reflejo es real: en cada cuadro se toma una segunda foto de la escena
  desde debajo del agua, como si la superficie fuera un espejo, y los rizos la
  deforman. Así el agua refleja la selva de cada orilla, el cielo, las nubes y
  la propia casa. La foto se toma a la mitad del tamaño de la pantalla y deja
  por fuera lo que hay sobre el piso de la casa, que desde el agua no se ve.
- Junto a las orillas el agua es más baja y más mansa, y deja ver el barro del
  fondo.
- Resguardo de fluidez: si el celular no alcanza unos 40 cuadros por segundo,
  la foto del reflejo se achica y se toma cada dos o tres cuadros. Si ni así
  alcanza, se baja la nitidez de la pantalla. Primero se sacrifica calidad,
  nunca la fluidez del recorrido.
- Mientras se recorre la sala suena el rumor del río, con gotas sueltas. Se
  apaga al entrar a una experiencia, porque la cerbatana necesita silencio para
  oír el soplo, y vuelve al regresar a la sala.

### Recorrer la sala

- Cámara en primera persona a la altura de los ojos.
- Arrastrar el dedo gira la mirada (libre hacia los lados, limitada hacia arriba
  y abajo).
- Un toque corto y sin arrastre es una orden de caminar. Se lanza un rayo desde
  el dedo: si cae en el piso, se camina hasta ese punto; si cae en una obra, se
  camina hasta quedar frente a ella, mirándola.
- Caminar es una animación de alrededor de un segundo, con un leve vaivén. La
  posición final siempre queda dentro de la sala y fuera de los pedestales.
- No hay palanca virtual: tocar el destino es más fácil con una mano y no se
  puede fallar en plena demo.

### La invitación

- Tocar una obra de lejos lleva al visitante hasta ella y lo deja leyendo la
  placa. Tocar la pieza estando ya frente a ella abre un diálogo HTML sobre el
  3D: nombre de la obra, el gesto que pide y dos botones, "Vivir la experiencia"
  y "Seguir recorriendo". No se abre solo al llegar, para no tapar el montaje.
- Cada montaje tiene una zona de toque invisible y generosa: piezas delgadas
  como el guasá serían difíciles de acertar con el dedo.
- El toque en "Vivir la experiencia" es el que pide el permiso del sensor:
  micrófono para la cerbatana, movimiento para el guasá. iOS solo deja pedir
  permisos dentro de un toque, y así cada permiso aparece cuando tiene sentido.
- Al cerrar una experiencia se apagan sus sensores y se vuelve al museo en la
  misma posición.

### Sonido

- Un solo `AudioContext`, creado dentro del toque de "Entrar al museo" (iOS no
  deja sonar nada antes de un toque).
- Al entrar suenan unos ocho segundos de selva y río: agua que chapotea en la
  orilla, pájaros, ranas y grillos, todo sintetizado. Empieza con un chapoteo
  para que el toque se oiga de inmediato y se desvanece solo.
- Marimba: onda senoidal con un armónico agudo y caída rápida, más un clic corto
  de golpe. Polifónica.
- Guasá: ráfagas cortas de ruido filtrado en agudos; el volumen sigue la fuerza
  de la sacudida.
- Cerbatana: soplido de ruido al lanzar y golpe seco al clavar.

### Experiencia de la cerbatana (micrófono)

- `getUserMedia` con cancelación de eco, supresión de ruido y ganancia
  automática desactivadas, para que el soplo llegue crudo.
- `AnalyserNode` mide el volumen (RMS) unas 60 veces por segundo.
- Al entrar se mide un segundo de ruido ambiente y el umbral se fija por encima
  de ese nivel. Así no se dispara con el ruido de la sala. El umbral es bajo a
  propósito: en el iPhone un soplo normal llega con poco volumen.
- Una barra pequeña ("micrófono") muestra en vivo lo que se escucha y una raya
  marca el umbral, para saber si el soplo está llegando.
- Un soplo es volumen sobre el umbral sostenido al menos 120 ms. La fuerza
  crece con la duración del soplo (1,3 segundos dan la fuerza completa) y el
  dardo sale al dejar de soplar. Se midió por duración y no por volumen porque
  en el iPhone el volumen del soplo quedaba siempre bajo y el dardo salía antes
  de terminar de soplar.
- A un soplo se le perdonan bajones cortos de volumen, para que no se parta en
  dos. Tras lanzar hay una pausa corta antes de aceptar otro.

### Experiencia del guasá (movimiento)

- Evento `devicemotion`. Se lleva una estimación lenta de la gravedad y se le
  resta a cada lectura; lo que queda es el movimiento de la mano. Cada tope de
  ese movimiento por encima del umbral es una sacudida, así que agitar de ida y
  vuelta suena dos veces por ciclo. Comparar cada lectura con la anterior no
  sirvió: a 60 lecturas por segundo una sacudida normal casi no cambia entre
  una y otra, y había que agitar con mucha brusquedad.
- Pausa mínima de unos 70 ms entre sonidos para que no se amontonen.

### Experiencia de la marimba (táctil)

- Eventos de puntero con `touch-action: none` para que deslizar no mueva la
  página y funcione el multitáctil.
- El sonido se dispara al tocar, no al soltar.

### Particularidades de iOS que hay que respetar

- Con el micrófono encendido, iOS baja el volumen y la calidad del parlante. Por
  eso el micrófono solo está activo dentro de la experiencia de la cerbatana.
- El interruptor de silencio puede callar el audio web. Se intenta
  `navigator.audioSession.type = 'playback'` cuando existe y, además, se
  desactiva el modo silencio antes de presentar.
- Se bloquean el zoom por doble toque, la selección de texto y el rebote de
  scroll, que estorban al arrastrar para mirar.

### Publicación

GitHub Pages desde la rama `main`, carpeta raíz. Da HTTPS, que es obligatorio
para micrófono y movimiento. Alternativa si Pages falla: arrastrar la carpeta a
Netlify Drop.

Se publica apenas exista la sala, no al final: la fluidez del 3D y los sensores
solo se pueden probar en el iPhone real.

## Fases y presupuesto de tiempo

| Fase | Contenido | Minutos |
|---|---|---|
| 0 | Repo, primer commit, GitHub Pages activo | hecho |
| 1 | Museo 3D: sala, recorrido, tres obras montadas, invitación | 25 |
| 2 | Experiencia de la cerbatana | 20 |
| 3 | Experiencia de la marimba | 12 |
| 4 | Experiencia del guasá | 10 |
| 5 | Pulido, descripciones revisadas, lista pre-demo, video de respaldo | 10 |
| 6 | Opcional: cununo | lo que sobre |

Total: unos 77 minutos de construcción. El mundo 3D agrega cerca de 10 minutos
frente a la versión de tarjetas y se los quita a las experiencias, así que los
puntos de corte importan más que antes.

## Puntos de corte

- Si el museo pasa de 30 minutos: se congela la escena como esté (sin selva ni
  río afuera, sin vaivén al caminar) y se pasa a la cerbatana.
- Si la cerbatana pasa de 25 minutos: se deja con umbral fijo (sin calibración)
  y se sigue con la marimba.
- Si faltan 20 minutos y el guasá no ha empezado: queda como obra exhibida, con
  la invitación avisando que su experiencia llegará pronto.
- Los últimos 10 minutos son intocables: solo pruebas en el iPhone, lista
  pre-demo y grabar el video de respaldo. No se escribe código nuevo.

## Riesgos

| Riesgo | Mitigación |
|---|---|
| El 3D va lento en el iPhone | Escena simple, sin sombras reales, píxeles limitados; probar desde la primera publicación |
| El paisaje (selva y reflejo) pesa demasiado en el iPhone | La selva es un solo dibujo; el reflejo va a media resolución y se aligera solo si bajan los cuadros por segundo |
| El 3D se come el tiempo de las experiencias | Presupuesto fijo de 25 minutos y punto de corte a los 30 |
| Un toque para caminar se confunde con arrastrar | Regla clara de toque (corto y casi sin movimiento), con prueba automática |
| La placa no se lee en pantalla pequeña | Texto grande, pocas líneas, y la cámara se detiene cerca |
| Ruido de la sala dispara dardos | Calibración al entrar y soplo sostenido |
| Permiso negado o que no aparece | Botón de reintento y plan B táctil |
| Sin sonido por modo silencio | `audioSession` y revisar el interruptor |
| Falla la red en la demo | Three.js va en el repo; abrir la página antes de presentar; video de respaldo |
