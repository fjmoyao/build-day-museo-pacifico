# Especificación — Museo Vivo del Pacífico

Qué se construye y cómo se sabe que está bien. El cómo técnico está en
`03-plan.md`.

## Visión

Un museo virtual en 3D, de bolsillo, donde la cultura afro e indígena del
Pacífico colombiano no solo se mira: se recorre, y después se sopla, se toca y
se agita. Es una cultura viva, contada por alguien del Pacífico.

## Contexto

- Claude Fable Build Day: 2 horas, una persona, demo funcionando.
- Ámbitos del evento: Delight (principal), Breakthrough, Everyday.
- Se presenta con un iPhone en la mano, frente a un jurado que habla español.

## Público

Todas las edades. Gente del Pacífico que quiere recordar y sentir su cultura, y
personas de otras regiones de Colombia y del exterior que no la conocen.

## El recorrido completo

1. Portada: "Entrar al museo".
2. El visitante aparece dentro de una sala 3D y la recorre.
3. Se acerca a una obra: ve la pieza montada y lee su descripción.
4. Toca la pieza: el museo pregunta "¿Quieres vivir la experiencia?".
5. Si acepta, pasa a la experiencia interactiva (soplar, tocar o agitar).
6. Al salir, vuelve al museo, frente a la misma obra.

## Historias de uso

### H1. Entrar al museo

Como visitante, abro la página y veo una portada con el nombre del museo y un
botón "Entrar al museo".

Criterios de aceptación:
- Un solo toque activa el sonido y me deja dentro de la sala 3D.
- La sala aparece en pocos segundos, sin pantallas de carga largas.

### H2. Recorrer la sala

Como visitante, me muevo por un espacio 3D en primera persona y veo las obras
repartidas por la sala.

Criterios de aceptación:
- Arrastro el dedo y miro alrededor.
- Toco el piso o una obra y camino hasta allí; no me teletransporto.
- No puedo salirme de la sala ni atravesar las obras.
- Desde el punto de entrada alcanzo a ver las tres obras.
- El movimiento es fluido en el iPhone.

### H3. El montaje de cada obra

Como visitante, al acercarme a una obra la veo exhibida como en un museo.

Criterios de aceptación:
- La pieza está modelada en 3D, sobre su pedestal o soporte, con su propia luz.
- A su lado hay una placa con el nombre, el pueblo o la región y una descripción
  corta, legible desde donde me detengo.
- La descripción responde: qué es, de qué está hecha, quién la usa, dónde vive
  hoy. Está escrita en presente.
- Las tres piezas se reconocen: la cerbatana larga con sus dardos, la marimba
  con sus teclas y tubos, el guasá.

### H4. La invitación

Como visitante, toco la pieza y el museo me pregunta si quiero vivir la
experiencia interactiva.

Criterios de aceptación:
- La invitación nombra el gesto: soplar, tocar o agitar.
- Tiene dos salidas claras: vivirla o seguir recorriendo.
- Si la acepto, entro a la experiencia; el permiso del sensor se pide en ese
  momento.
- Si la experiencia aún no está construida, la invitación lo dice y no rompe
  nada.
- Al salir de la experiencia vuelvo al museo, frente a la misma obra.

### H5. Experiencia de la cerbatana (soplar)

Como visitante, soplo hacia el celular y un dardo sale volando hacia una diana.

Criterios de aceptación:
- Un soplo lanza exactamente un dardo, y sale al dejar de soplar.
- Entre más largo el soplo, más fuerza: el dardo llega más lejos y más alto.
  Cuenta la duración, no qué tan duro se sopla.
- Un medidor muestra la fuerza creciendo mientras se sopla.
- Hablar normal o el ruido de la sala no lanzan dardos.
- Veo un resultado (dónde cayó, puntaje) y puedo volver a soplar de inmediato.
- Plan B: un botón "Soplar" que se mantiene presionado y lanza al soltar.

### H6. Experiencia de la marimba de chonta (tocar)

Como visitante, toco las teclas en la pantalla y suenan como madera.

Criterios de aceptación:
- Al menos 8 teclas, cada una con su nota.
- El sonido sale sin retraso perceptible al tocar.
- Puedo tocar varias teclas a la vez y deslizar el dedo por ellas.
- La tecla tocada se ve reaccionar.

### H7. Experiencia del guasá (agitar)

Como visitante, agito el celular y suenan las semillas.

Criterios de aceptación:
- Cada sacudida produce un sonido, más fuerte si agito más fuerte.
- Con el celular quieto no suena.
- La ilustración reacciona al movimiento.
- Plan B: tocar la ilustración del guasá lo hace sonar.

### H8. Cununo (opcional, solo si sobra tiempo)

Una cuarta obra en la sala. En su experiencia golpeo el cuero del tambor y suena
distinto en el centro y en el borde.

## La sala

Una casa de madera del Pacífico, levantada sobre pilotes y abierta a la selva y
al río: piso de tablas, postes, techo alto y la luz cálida entrando por los
lados. Las obras están repartidas de forma que al entrar se ven las tres.

La casa se ve construida de verdad, no dibujada:

- Piso de tablas gastadas, con sus ranuras, uniones y clavos.
- Postes rollizos amarrados con bejuco, soleras y cerchas a la vista.
- Techo de palma por dentro: pares, varas y las hileras de hoja amarradas a
  ellas, con el fleco colgando de los aleros.
- Barandas con esteras tejidas entre poste y poste, y cenefas tejidas bajo el
  alero.
- Al fondo, una pared de tablas con un tapiz tejido colgado de una vara.
- Una lámpara de pantalla tejida colgando sobre cada obra.
- La entrada: una puerta entre las barandas, la escalera que baja al muelle y
  una canoa amarrada, meciéndose en el agua.
- El sol de la tarde entra por el costado de río abajo y dibuja en el piso la
  sombra de los postes, las barandas y el alero.

Criterios de aceptación:
- Recorrer la sala sigue igual: los mismos gestos, las mismas obras en el
  mismo sitio y los mismos límites.
- Las placas se siguen leyendo, les dé el sol o la sombra.
- La casa nueva no le quita fluidez al recorrido.

## El paisaje

La casa está dentro de un río que baja de la cordillera hacia el mar. Desde las
barandas se ve:

- Río abajo, el sol de la tarde bajo sobre el agua, con su brillo en los rizos.
- Río arriba, la cordillera entre la bruma.
- A los dos lados, las orillas de selva: árboles de copa, ceibas, yarumos,
  palmas de naidí, de chontaduro y de coco, plátano, heliconias y, en el borde
  del agua, mangle con sus raíces en arco.
- El cielo con nubes, y todo ello reflejado en el río.

Criterios de aceptación:
- La selva se ve con profundidad: al caminar, las plantas cercanas pasan por
  delante de las lejanas, y las lejanas se pierden en la bruma.
- El agua refleja lo que tiene encima: la selva de cada orilla, el cielo y la
  casa.
- Ninguna planta crece en el agua ni tapa la casa.
- El paisaje no le quita fluidez al recorrido.

## Las piezas son modelos, no fotos

Las piezas "reales" del montaje son modelos 3D hechos por código, fieles en
forma, proporción y material (la cerbatana larga y delgada, las teclas de chonta
de distinto largo sobre sus tubos de guadua, el guasá de guadua). No se usan
fotos ni escaneos de piezas reales: no hay tiempo de conseguirlos con permiso.

Las obras son las protagonistas, así que cada montaje se ve como una pieza de
vitrina:

- **Cerbatana**: el tubo largo forrado y amarrado con cabuya, con su boquilla,
  en un tablero de tela de fique; cinco dardos con su mota de algodón, el
  carcaj de guadua colgado de su cuerda con más dardos, el totumo del algodón
  y, en una repisa, una rana dorada sobre una hoja (es una figura: nada se
  apunta contra ella).
- **Marimba de chonta**: 18 teclas de chonta pulida, de mayor a menor, amarradas
  con cabuya sobre su burro; bajo cada una, su canuto de guadua con nudos y la
  boca abierta; dos bolillos de caucho encima. Va sobre una tarima con estera.
- **Guasá**: uno acostado en sus horquetas, uno de pie con su cuerda y uno
  abierto a lo largo para ver por dentro los clavos de chonta y las semillas,
  junto a un totumo con semillas de achira.
- Cada obra tiene su plinto de madera lacada con tapa de nogal, su atril con
  marco y tachuelas de latón, y su lámpara de pantalla tejida.

Criterios de aceptación:
- Los materiales se distinguen a simple vista: la chonta oscura y pulida, la
  guadua amarilla y brillante, la cabuya, el algodón, el latón.
- Las obras siguen en el mismo sitio, con el mismo espacio alrededor, y se
  tocan igual de fácil.
- Las placas se leen igual que antes.

## Borrador de las descripciones

Pendiente de revisión por Francisco antes de la demo (principio 2: solo datos
verificables).

**Cerbatana** · Pueblos Emberá y Wounaan
Los pueblos Emberá y Wounaan del Pacífico cazan con cerbatana: un tubo largo de
madera de palma por el que se sopla un dardo liviano. La punta del dardo se unta
con el veneno de ranas del género Phyllobates, como la rana dorada, que solo
vive en la selva del Pacífico colombiano. Disparar bien exige pulmones, pulso y
silencio.

**Marimba de chonta** · Pacífico sur
La llaman el piano de la selva. Sus teclas se tallan en palma de chonta y debajo
llevan tubos de guadua que hacen crecer el sonido. Es el corazón del currulao en
Guapi, Timbiquí, Tumaco y Buenaventura. En 2010 la UNESCO reconoció las músicas
de marimba y los cantos tradicionales del Pacífico sur como patrimonio de la
humanidad.

**Guasá** · Pacífico sur
Un tubo de guadua lleno de semillas que suena como la lluvia sobre la selva. Lo
tocan sobre todo las cantadoras, que con el guasá en la mano marcan el pulso y
llevan la voz de los arrullos y el currulao.

**Cununo (opcional)** · Pacífico sur
Tambor de un solo cuero, con forma de cono, que se toca con las manos. Va en
pareja, macho y hembra, y conversa con la marimba en el currulao.

### Nota sobre regiones

La marimba de chonta, el guasá y el cununo son del Pacífico sur (Nariño, Cauca,
Valle). En el Chocó la música tradicional más conocida es la chirimía. El museo
habla del Pacífico completo, así que las descripciones nombran el lugar real de
cada pieza y no dicen que todo es del Chocó.

## Estilo

Colorido, vibrante y artesanal. Colores de la selva y del Pacífico: verde
profundo, ocre, terracota, amarillo chontaduro, turquesa de río. Texturas de
tejido y de madera, formas algo irregulares, como hechas a mano. Los tejidos de
la sala y la diana de la cerbatana se inspiran en la cestería de werregue del
pueblo Wounaan.

## Fuera del alcance de hoy

- Inglés u otros idiomas.
- Cuentas de usuario, guardar puntajes, compartir en redes.
- Fotos, escaneos 3D o grabaciones de audio de piezas reales.
- Realidad aumentada, gafas de realidad virtual, varios visitantes a la vez.
- Varias salas o pisos: hoy es una sola sala.
- Palanca virtual para caminar libremente (se camina tocando el destino).
- Versión de escritorio cuidada (debe abrir, pero no se pule).
