# Tareas — Museo Vivo del Pacífico

Se hacen en orden. Una tarea está terminada cuando cumple su "Hecho cuando",
`npm test` pasa y el demo sigue funcionando. Un commit por tarea.

## Fase 0. Repositorio

### T00. Repo y publicación (Francisco, a mano)
- [x] Crear el repo en GitHub
- [x] Primer commit con los documentos y push
- [x] Activar GitHub Pages (rama `main`, carpeta raíz)

Hecho cuando: los documentos están en GitHub y Pages está activado.

## Fase 1. El museo 3D

### T01. Base y sala
- [x] `index.html` con portada, lienzo 3D y contenedores de invitación y
      experiencias
- [x] `css/estilos.css` con paleta, tipografía y texturas
- [x] Three.js copiado en `vendor/three/` e importado por ruta relativa
- [x] `js/museo/escena.js`: piso de tablas, postes, techo, luces, cielo
- [x] `js/audio.js`: `AudioContext` desbloqueado en el toque de "Entrar al
      museo", con un sonido corto de bienvenida
- [x] Bloqueo de zoom, selección de texto y rebote de scroll

Hecho cuando: en el iPhone toco "Entrar al museo", suena la bienvenida y veo la
sala 3D.
Estado: construida y revisada en local. Falta la revisión en el iPhone.
Commit: `T01: portada y sala 3D`

### T02. Recorrido
- [x] `js/logica/recorrido.js`: distinguir toque de arrastre, mantener la
      posición dentro de la sala, avance de la caminata, punto frente a una obra
- [x] `pruebas/recorrido.test.js`
- [x] `js/museo/recorrido.js`: arrastrar para mirar, tocar el piso para caminar

Hecho cuando: `npm test` pasa y en el iPhone miro alrededor y camino por la sala
sin salirme.
Estado: construida y revisada en local. Falta la revisión en el iPhone.
Commit: `T02: recorrido por la sala`

### T03. Obras, montaje e invitación
- [x] `js/museo/obras.js`: cerbatana con sus dardos, marimba de chonta y guasá,
      modelados por código
- [x] Pedestal o soporte, luz propia y placa con la descripción de cada obra
- [x] Tocar una obra: caminar hasta quedar frente a ella
- [x] `js/museo/invitacion.js`: diálogo con "Vivir la experiencia" y "Seguir
      recorriendo"
- [x] Pantalla de experiencia provisional ("llegará pronto") con botón para
      volver al museo en la misma posición
- [x] El dibujo 3D se detiene mientras hay una experiencia abierta

Hecho cuando: pasa la prueba de humo del museo en el iPhone.
Estado: construida y revisada en local. Falta la revisión en el iPhone.
Commit: `T03: obras, montaje e invitación`

## Fase 2. Cerbatana

### T04. Lógica del soplo y de la diana
- [x] `js/logica/soplo.js`: umbral a partir del ruido ambiente, detección de
      soplo sostenido, fuerza del soplo
- [x] `js/logica/diana.js`: de fuerza y vaivén de la cerbatana a posición y
      puntaje
- [x] `pruebas/soplo.test.js` y `pruebas/diana.test.js`

Hecho cuando: `npm test` pasa.
Commit: `T04: lógica de soplo y diana`

### T05. Experiencia de la cerbatana
- [x] Ilustración: cerbatana, dardo y diana de werregue
- [x] Permiso de micrófono al aceptar la invitación, con calibración al entrar
- [x] Animación del vuelo, sonido de soplido y de impacto, puntaje
- [x] Plan B: botón "Mantén para soplar", que lanza al soltar
- [x] La cerbatana se mece: el momento del soplo decide el lado del dardo
- [x] Apagar el micrófono al volver al museo

Hecho cuando: pasa la prueba de humo de la cerbatana en el iPhone.
Estado: construida y revisada en local con micrófono simulado y con el botón.
Falta la revisión en el iPhone, que es donde se ajustan el umbral y la fuerza
del soplo real.
Commit: `T05: experiencia de la cerbatana`

## Fase 3. Marimba

### T06. Lógica de notas y sonido de marimba
- [x] `js/logica/marimba.js`: lista de teclas con nota y frecuencia
- [x] `pruebas/marimba.test.js`
- [x] Sonido de tecla de madera en `js/audio.js`

Estado: construida, con sus pruebas automáticas.
Commit: `T06: lógica y sonido de marimba`

### T07. Experiencia de la marimba
- [x] Ilustración: teclas de chonta de distinto largo y tubos de guadua
- [x] Toque, multitáctil y deslizamiento
- [x] La tecla vibra o se ilumina al sonar
- [x] Botón "Escuchar un toque", que toca solo un bordón de muestra

Hecho cuando: pasa la prueba de humo de la marimba en el iPhone.
Estado: construida. Falta la revisión en el iPhone.
Commit: `T07: experiencia de la marimba`

## Fase 4. Guasá

### T08. Lógica de agitación
- [x] `js/logica/agitacion.js`: detectar sacudida, intensidad, pausa mínima
- [x] `pruebas/agitacion.test.js`

Hecho cuando: `npm test` pasa.
Commit: `T08: lógica de agitación`

### T09. Experiencia del guasá
- [x] Permiso de movimiento al aceptar la invitación
- [x] Ilustración del guasá que se mueve con las sacudidas
- [x] Sonido de semillas según la intensidad
- [x] Plan B: tocar la ilustración

Hecho cuando: pasa la prueba de humo del guasá en el iPhone.
Estado: construida y revisada en local con sacudidas simuladas. Falta la
revisión en el iPhone, que es donde se ajusta la sensibilidad.
Commit: `T09: experiencia del guasá`

## Fase 5. Cierre

### T10. Pulido y preparación de la demo
- [ ] Francisco revisa y corrige las descripciones de las placas
- [ ] Ajustes visuales rápidos en la portada y la sala
- [ ] Lista pre-demo completa en el iPhone
- [ ] Grabar video de respaldo con la grabación de pantalla del iPhone
- [ ] Ensayar el pitch una vez (2 minutos)

Hecho cuando: la lista pre-demo pasa completa y existe el video.
Commit: `T10: pulido final`

### T12. Portada nueva y sonido de entrada
- [x] Portada según el diseño "Raíces que suenan", adaptada al celular en
      vertical
- [x] Tipografías Fraunces y Figtree copiadas en `vendor/fuentes/`
- [x] Al entrar suena selva y río (chapoteo, pájaros, ranas y grillos) en lugar
      de la subida de marimba

Estado: construida y revisada en local. Falta oír el sonido en el iPhone.
Commit: `Portada nueva y sonido de selva y río al entrar`

### T13. Río en movimiento y sonido de fondo
- [x] `js/museo/agua.js`: el río corre, refleja el cielo y la selva y brilla
      con el sol
- [x] `js/museo/ambiente.js`: rumor del río mientras se recorre la sala; se
      apaga al entrar a una experiencia
- [x] `js/logica/rio.js` y `pruebas/rio.test.js`

Estado: construida en la rama `agua-realista` y unida a `main`.

### T14. Selva y paisaje realistas
- [x] `js/logica/paisaje.js` y `pruebas/paisaje.test.js`: forma del río,
      terreno de las orillas, siembra de la selva por franjas, bruma
- [x] `js/museo/vegetacion.js`: quince plantas del Pacífico pintadas por código
      (árboles de copa, ceiba, yarumo, naidí, chontaduro, coco, plátano,
      heliconia, mangle, monte y selva cerrada)
- [x] `js/museo/selva.js`: la selva sembrada en profundidad en las dos orillas,
      mecida por el viento, con su terreno y jirones de bruma
- [x] `js/museo/cielo.js`: cielo con nubes, sol bajo río abajo y cordillera río
      arriba
- [x] `js/museo/agua.js`: el río refleja de verdad la selva, el cielo y la
      casa; agua baja junto a las orillas
- [x] Resguardo de fluidez: el reflejo se aligera solo si el celular va lento

Hecho cuando: desde las barandas se ve el río entre dos orillas de selva, con
profundidad y reflejo, y el recorrido sigue fluido en el iPhone.
Estado: construida, revisada en local y publicada. Falta la revisión en el
iPhone: fluidez de la sala y tiempo de entrada.
Commit: `T14: selva y paisaje realistas`

### T15. La casa del museo, realista
- [x] `js/logica/casa.js` y `pruebas/casa.test.js`: medidas de la casa y lugar
      de postes, pares, varas, barandas, puerta, escalera, muelle y canoa
- [x] `js/museo/texturas.js`: piso de tablas, tronco, viga, pared de tablas,
      tejido, palma y pilote, cada uno con su relieve
- [x] `js/museo/casa.js`: estructura completa del techo, techo de palma con
      fleco, barandas con esteras, pared del fondo con tapiz, escalera, muelle
      y canoa
- [x] Sol de la tarde con sombras de verdad sobre el piso y las obras
- [x] Una lámpara de pantalla tejida sobre cada obra; pedestales de madera
      pintada
- [x] Resguardo de fluidez ampliado: después del reflejo, baja la nitidez

Hecho cuando: la casa se ve construida de verdad, el recorrido funciona igual
que antes y sigue fluido en el iPhone.
Estado: construida, revisada en local (en vertical y en horizontal, con el
recorrido completo) y publicada. Falta la revisión en el iPhone: fluidez y que
las placas se lean bien con la luz nueva.
Commit: `T15: la casa del museo, realista`

### T16. Las obras, con detalle de vitrina
- [x] `js/museo/piezas.js`: cerbatana, marimba y guasá modelados en detalle,
      con sus plintos y sus atriles
- [x] `js/museo/texturasDePiezas.js`: chonta, guadua, cabuya, tela de fique,
      cera y balso, con relieve
- [x] `js/museo/taller.js`: el taller que funde las piezas por material, ahora
      compartido por la casa y las obras
- [x] Materiales con brillo y reflejos; placas que reciben la luz de la sala
- [x] `js/logica/marimba.js`: largo de cada tecla y de cada canuto de la
      marimba de la sala, con sus pruebas

Hecho cuando: cada montaje se ve como una pieza de museo y el recorrido, los
toques y las placas funcionan igual que antes.
Estado: construida, revisada en local (en vertical y en horizontal, con el
recorrido completo) y publicada. Falta la revisión en el iPhone: fluidez frente
a las obras, tiempo de entrada y que los reflejos se vean.
Commit: `T16: las obras, con detalle de vitrina`

### T17. Tres obras más, en las ventanas
- [x] `js/logica/casa.js` y `js/museo/catalogo.js`: las seis obras, cada una
      frente a una ventana de la sala
- [x] Potrillo y canalete (Remar): `js/logica/remo.js`, `js/museo/canoa.js`,
      `js/museo/viajeEnPotrillo.js`, `js/experiencias/potrillo.js`. Viaje río
      abajo esquivando palizadas hasta el muelle; la canoa choca por el centro,
      la proa y la popa
- [x] Batea de barequeo (Menear): `js/logica/batea.js`,
      `js/experiencias/batea.js`. Menear en círculos lava la arena y deja ver
      el oro; el meneo brusco lo bota
- [x] Canasto de werregue (Tejer): `js/logica/tejido.js`,
      `js/experiencias/werregue.js`. Tinte y figura por franja; al terminar, el
      canasto se levanta
- [x] `js/logica/inclinacion.js` y `js/experiencias/movimiento.js`: el sensor
      de movimiento compartido; plan B con toques en las tres
- [x] Piezas 3D, texturas, sonidos y anfitrión de las tres obras nuevas
- [x] Pruebas de remo, batea, tejido e inclinación

Hecho cuando: las tres experiencias nuevas se pueden vivir de principio a fin
y volver a la sala.
Estado: construida y revisada en local (las tres de principio a fin, con el
dedo; el potrillo también con un piloto automático: 25 s, 52 paladas, 1
choque). 114 pruebas automáticas, que pasan. Falta publicarla y verla en el
iPhone, sobre todo los gestos con el sensor de movimiento.
Commit: `T17: tres obras más, en las ventanas`

## Fase 6. Opcional

### T11. Cununo
- [ ] Cuarta obra en la sala, con su montaje y su placa
- [ ] Experiencia: tambor con dos zonas (centro y borde) y dos sonidos

Solo se empieza si T10 está terminada y quedan más de 15 minutos.
Commit: `T11: cununo`

## Estado al cierre

Cierre del 5 de diciembre de 2026.

Terminado y publicado:
- El museo 3D, las tres obras con su montaje, la invitación y las tres
  experiencias (cerbatana, marimba y guasá).
- La portada nueva, el sonido de selva y río al entrar y el río en movimiento.
- 50 pruebas automáticas, que pasan. Las pruebas de uso en navegador pasan
  sobre el código local y sobre el sitio publicado.

Después del cierre:
- T14, la selva y el paisaje realistas. Publicada; falta verla en el iPhone.
- T15, la casa del museo realista. Publicada; falta verla en el iPhone.
- T16, las obras con detalle de vitrina. Con ella son 75 pruebas automáticas.
  Publicada; falta verla en el iPhone.
- GitHub Pages sirve la última versión de `main`.

Pendiente, y solo se puede hacer con el iPhone en la mano (T10):
- Revisar en el iPhone lo que el navegador de escritorio no puede simular: el
  soplo real en la cerbatana, la sacudida real en el guasá, el sonido de entrada
  y la fluidez de la sala con el río nuevo.
- Completar la lista pre-demo de `05-pruebas.md`.
- Grabar el video de respaldo y ensayar el pitch.

No se hizo:
- T11, el cununo. Era opcional.
