// Las obras del museo: sus textos y su lugar en la sala. Son solo datos, sin
// Three.js, para que el museo, la invitación y las experiencias los compartan.
//
// x, z        centro de la obra en la sala, en metros
// frente      hacia dónde da la obra; el visitante se para de ese lado
// radio       espacio que ocupa el montaje (pedestal y atril); no se puede pisar
// distancia   a cuántos metros se detiene el visitante para verla
// inclinacion cuánto baja la mirada al llegar, para ver pieza y placa a la vez

export const OBRAS = [
  {
    id: 'cerbatana',
    nombre: 'Cerbatana',
    origen: 'Pueblos Emberá y Wounaan · selva del Pacífico',
    descripcion:
      'Dos mitades de madera de palma, acanaladas y unidas en un tubo largo por el que se sopla un dardo liviano. Es el arma de caza tradicional de los pueblos Emberá y Wounaan. En el río Saija, los Emberá envenenan el dardo frotándolo en el lomo de una rana dorada viva: la más tóxica del mundo, que solo habita la selva del Pacífico colombiano. Acertar exige pulmones, pulso y silencio.',
    gesto: 'Soplar',
    invitacion: 'Sopla hacia tu celular y lanza un dardo a la diana.',
    x: -2.0,
    z: -2.2,
    frente: { x: 0.7, z: 0.7 },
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
    x: 0,
    z: -4.5,
    frente: { x: 0, z: 1 },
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
    x: 2.0,
    z: -2.2,
    frente: { x: -0.7, z: 0.7 },
    radio: 0.9,
    distancia: 1.8,
    inclinacion: -0.3,
  },
];

export function obraPorId(id) {
  return OBRAS.find((obra) => obra.id === id) || null;
}
