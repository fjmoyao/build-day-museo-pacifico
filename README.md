# Museo Vivo del Pacífico

Un museo virtual en 3D, de bolsillo, donde la cultura afro e indígena del
Pacífico colombiano no solo se mira: se recorre, y después se sopla, se toca y
se agita.

Proyecto del Claude Fable Build Day.

Link al museo: https://fjmoyao.github.io/build-day-museo-pacifico/

## Cómo es la visita

1. Entras a una sala 3D, una casa de madera con techo de palma, levantada
   sobre pilotes en un río que baja de la cordillera al mar, entre dos orillas
   de selva.
2. Caminas hasta una obra: ves la pieza montada y lees su descripción.
3. Tocas la pieza y el museo te pregunta si quieres vivir la experiencia.
4. Si aceptas, la usas de verdad con el celular.

| Obra | Experiencia | Sensor |
|---|---|---|
| Cerbatana Emberá y Wounaan | Soplas y lanzas un dardo | Micrófono |
| Marimba de chonta | Tocas las teclas | Pantalla táctil |
| Guasá | Agitas el celular | Acelerómetro |

Está pensado para usarse en un iPhone, en vertical. El mundo 3D usa Three.js,
copiado dentro del repo.

## Estado

Terminado y publicado. Las tres experiencias funcionan y hay 75 pruebas
automáticas. La selva y el paisaje realistas (T14), la casa realista (T15) y
las obras con detalle de vitrina (T16) ya están publicados. Falta ver las tres
en el iPhone.

Antes de presentar hay que pasar la lista pre-demo de
[specs/05-pruebas.md](specs/05-pruebas.md) con el iPhone en la mano: es la única
forma de comprobar el soplo real, la sacudida real y los permisos de Safari.

## Qué hay en el repo

| Carpeta | Contenido |
|---|---|
| `index.html`, `css/` | La página y sus estilos |
| `js/portada.js` | La escena de la portada |
| `js/museo/` | La casa, la selva, el cielo, el río, las obras, el recorrido y la invitación |
| `js/experiencias/` | Cerbatana, marimba y guasá |
| `js/logica/` | Reglas puras (soplo, diana, sacudidas, notas, recorrido, río, paisaje, casa) |
| `js/audio.js` | Todos los sonidos, sintetizados |
| `pruebas/` | Pruebas automáticas de `js/logica` |
| `specs/` | Constitución, especificación, plan, tareas y pruebas |
| `vendor/` | Three.js y las dos tipografías de la portada |

Abrir la página con `?sala` al final entra directo a la sala, sin sonido. Es un
atajo para desarrollo.

## Cómo se trabaja

El desarrollo sigue un esquema inspirado en SDD (desarrollo guiado por
especificaciones). Los documentos están en `specs/` y se leen en este orden:

1. [Constitución](specs/01-constitucion.md): los principios que no se negocian.
2. [Especificación](specs/02-especificacion.md): qué se construye y cómo se acepta.
3. [Plan de trabajo](specs/03-plan.md): arquitectura, decisiones técnicas y tiempos.
4. [Tareas](specs/04-tareas.md): la lista ordenada, un commit por tarea.
5. [Pruebas](specs/05-pruebas.md): automáticas, de humo y lista pre-demo.

## Probar en el computador

```
python3 -m http.server 8000
```

Luego abrir `http://localhost:8000`. El micrófono funciona en `localhost`; el
acelerómetro solo en el celular.

## Probar en el iPhone

El micrófono y el movimiento exigen HTTPS, así que se prueba sobre la versión
publicada en GitHub Pages.

## Pruebas automáticas

```
npm test
```

No hay que instalar nada: usa el ejecutor de pruebas de Node.
