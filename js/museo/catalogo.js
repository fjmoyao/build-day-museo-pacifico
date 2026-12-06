// Las obras del museo: sus textos y su lugar en la sala. Son solo datos, sin
// Three.js, para que el museo, la invitación y las experiencias los compartan.
//
// Cada obra va en una ventana: uno de los vanos abiertos de los costados, entre
// poste y poste, con la selva y el río de fondo. A la izquierda de quien entra
// (río arriba) quedan el río y la selva: el potrillo, la batea y la cerbatana.
// A la derecha (río abajo), la música y las manos: el guasá, la marimba y el
// canasto de werregue. Las dos ventanas junto a la puerta quedan libres.
//
// x, z        centro de la obra en la sala, en metros
// frente      hacia dónde da la obra; el visitante se para de ese lado
// radio       espacio que ocupa el montaje (pedestal y atril); no se puede pisar
// distancia   a cuántos metros se detiene el visitante para verla
// inclinacion cuánto baja la mirada al llegar, para ver pieza y placa a la vez

const HACIA_LA_DERECHA = { x: 1, z: 0 };
const HACIA_LA_IZQUIERDA = { x: -1, z: 0 };

export const OBRAS = [
  {
    id: 'cerbatana',
    nombre: 'Cerbatana',
    origen: 'Pueblos Emberá y Wounaan · selva del Pacífico',
    descripcion:
      'Dos mitades de madera de palma, acanaladas y unidas en un tubo largo por el que se sopla un dardo liviano. Es el arma de caza tradicional de los pueblos Emberá y Wounaan. En el río Saija, los Emberá envenenan el dardo frotándolo en el lomo de una rana dorada viva: la más tóxica del mundo, que solo habita la selva del Pacífico colombiano. Acertar exige pulmones, pulso y silencio.',
    gesto: 'Soplar',
    invitacion: 'Sopla hacia tu celular y lanza un dardo a la diana.',
    x: -3.35,
    z: -4.5,
    frente: HACIA_LA_DERECHA,
    radio: 0.95,
    distancia: 2.1,
    inclinacion: -0.18,
  },
  {
    id: 'marimba',
    nombre: 'Marimba de chonta',
    origen: 'Pacífico sur · Guapi, Timbiquí, Tumaco, Buenaventura',
    descripcion:
      'La llaman el piano de la selva. Heredera del balafón africano, sus teclas de palma de chonta dan la nota y los tubos de guadua la hacen resonar. Se toca entre dos: uno lleva el bordón, los graves, y otro el tiple, los agudos. Es el corazón del currulao y, desde 2010, sus músicas son patrimonio inmaterial de la humanidad de la UNESCO.',
    gesto: 'Tocar',
    invitacion: 'Toca las teclas de chonta y haz sonar la marimba.',
    x: 3.2,
    z: -1.5,
    frente: HACIA_LA_IZQUIERDA,
    radio: 1.2,
    distancia: 2.5,
    inclinacion: -0.36,
  },
  {
    id: 'guasa',
    nombre: 'Guasá',
    origen: 'Pacífico sur · la voz de las cantadoras',
    descripcion:
      'Un trozo de guadua cerrado con tapas de balso, atravesado por puntillas de chonta y lleno de semillas de achira. Al agitarlo suena como la lluvia sobre la selva; entre más lleno, más grave. Lo tocan sobre todo las cantadoras: con el guasá en la mano marcan el pulso mientras llevan la voz de los arrullos y el currulao.',
    gesto: 'Agitar',
    invitacion: 'Agita tu celular y haz sonar las semillas.',
    x: 3.35,
    z: 1.5,
    frente: HACIA_LA_IZQUIERDA,
    radio: 0.9,
    distancia: 1.8,
    inclinacion: -0.3,
  },
  {
    id: 'potrillo',
    nombre: 'Potrillo y canalete',
    origen: 'Ríos del Pacífico · comunidades afro e indígenas',
    descripcion:
      'En el Pacífico los ríos son los caminos. El potrillo es la canoa pequeña, labrada en un solo tronco, y el canalete es su remo. En potrillo se va a la escuela, a la finca, a pescar y a visitar a la familia. Remar aquí se dice bogar: el canalete se hunde a un lado y al otro para ir derecho, y la corriente ayuda río abajo.',
    gesto: 'Remar',
    invitacion: 'Inclina tu celular a un lado y al otro, y boga río abajo hasta el muelle.',
    x: -3.2,
    z: 1.5,
    frente: HACIA_LA_DERECHA,
    radio: 1.25,
    distancia: 2.5,
    inclinacion: -0.34,
  },
  {
    id: 'batea',
    nombre: 'Batea de barequeo',
    origen: 'Chocó · ríos San Juan y Atrato',
    descripcion:
      'Un plato hondo de madera, labrado en una sola pieza. Con él se lava la arena del río para sacar el oro a mano: eso es barequear, o mazamorrear. La batea se menea en círculos: el agua se lleva la arena liviana y el oro, que pesa más, se queda en el fondo. Es un oficio heredado que en el Chocó hacen, sobre todo, las mujeres.',
    gesto: 'Menear',
    invitacion: 'Acuesta tu celular y menéalo suave, en círculos, hasta que aparezca el oro.',
    x: -3.3,
    z: -1.5,
    frente: HACIA_LA_DERECHA,
    radio: 0.9,
    distancia: 1.9,
    inclinacion: -0.32,
  },
  {
    id: 'werregue',
    nombre: 'Canasto de werregue',
    origen: 'Pueblo Wounaan · bajo San Juan',
    descripcion:
      'Lo tejen las mujeres Wounaan con la fibra de la palma de werregue. La fibra se enrolla en espiral y se cose puntada a puntada, vuelta sobre vuelta, hasta levantar el canasto. Los colores salen de tintes naturales, como el achiote; el negro se logra enterrando la fibra en el barro del río. Hoy es el sustento de muchas familias Wounaan.',
    gesto: 'Tejer',
    invitacion: 'Gira el dedo en espiral y teje tu propio canasto, vuelta a vuelta.',
    x: 3.3,
    z: -4.5,
    frente: HACIA_LA_IZQUIERDA,
    radio: 0.95,
    distancia: 2.0,
    inclinacion: -0.3,
  },
];

export function obraPorId(id) {
  return OBRAS.find((obra) => obra.id === id) || null;
}
