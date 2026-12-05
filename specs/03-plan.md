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
js/museo/escena.js            sala, luces, cielo, texturas hechas por código
js/museo/obras.js             modelos de las piezas, pedestales y placas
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
- La sala: piso de tablas, postes, vigas de techo, barandas bajas y, afuera, un
  cielo cálido con siluetas de selva y una franja de río.
- Cada obra: pedestal o soporte, la pieza modelada, una luz propia y una placa
  con texto dibujado en un `canvas` de buena resolución para que se lea al
  acercarse.
- Rendimiento en el iPhone: densidad de píxeles limitada a 2, sin sombras en
  tiempo real (se simulan con manchas oscuras bajo las piezas), pocas luces y
  materiales baratos. El dibujo se detiene mientras hay una experiencia abierta
  o la pestaña está oculta.

### La portada

- Sigue el diseño "Raíces que suenan": atardecer en el río, un canasto de
  werregue asomando sobre el agua como un sol, palmas, hojas y luciérnagas.
- La escena es un SVG que `js/portada.js` dibuja para el ancho real de la
  pantalla. Con el ancho del diseño (1440 × 900) queda idéntica; en un celular
  en vertical el canasto se achica y las palmas se arriman a los bordes para no
  cruzarse por delante.
- El resto del museo conserva su estilo; solo cambia la portada.

### El río

- El río que rodea la casa es un solo plano. Todo el movimiento se calcula en
  la tarjeta gráfica al pintar cada píxel: rizos que viajan con la corriente,
  el reflejo del cielo y de los dos anillos de selva, el destello del sol y la
  sombra de la casa.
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
| El 3D se come el tiempo de las experiencias | Presupuesto fijo de 25 minutos y punto de corte a los 30 |
| Un toque para caminar se confunde con arrastrar | Regla clara de toque (corto y casi sin movimiento), con prueba automática |
| La placa no se lee en pantalla pequeña | Texto grande, pocas líneas, y la cámara se detiene cerca |
| Ruido de la sala dispara dardos | Calibración al entrar y soplo sostenido |
| Permiso negado o que no aparece | Botón de reintento y plan B táctil |
| Sin sonido por modo silencio | `audioSession` y revisar el interruptor |
| Falla la red en la demo | Three.js va en el repo; abrir la página antes de presentar; video de respaldo |
