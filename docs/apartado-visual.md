# Apartado visual

Cómo se ve Tejo Fútbol y por qué. Leerlo antes de tocar una pantalla, un color o una letra.
Si se cambia una decisión, se cambia también acá.

## La idea
Es un **juego de celular**: dibujo animado con contorno negro grueso, colores planos y fuertes,
y poco texto. Todo se tiene que entender de un vistazo y tocar con el pulgar.

1. **Limpio.** Sin textos que expliquen cómo se juega o qué es cada modo. Si algo necesita una
   explicación, se mejora el ícono o el nombre.
2. **Grande.** Títulos, botones y ventanas ocupan casi todo el ancho del celular.
3. **Parejo.** Mismos colores, bordes y formas en todas las pantallas.
4. **Un solo botón principal** por pantalla, en verde flúo.

## Logo
- Dos cabecitas, azul y roja, **enfrentadas y mirándose**: el juego es un 1 contra 1.
- Los ojos son iguales y sin puntos negros; los de la roja están dados vuelta para mirar a la azul.
- Va en un **cartel negro inclinado con línea verde**. Antes tenía mucho borde negro abajo y
  quedaba pesado; de las opciones probadas se eligió esta ("la B").
- Archivos y cómo generarlos: `marca/LEEME.md`. No editar a mano `public/logo-tejo-futbol.png`.

## Títulos: la placa
Los títulos de los menús, ligas y copas van en una placa negra inclinada con línea verde, la
misma forma que el cartel del logo (`titlePlate` en `src/ui.js`, medidas en `PLATE` de
`src/config.js`).
- **Por qué:** antes era una cinta con puntas de banderín; no pegaba con el logo y la letra
  quedaba chica en el celular.
- El ancho sale del texto. Si es muy largo, se achica la letra para no tapar los botones de
  volver y de opciones.

## Colores
Están en `PALETTE` (`src/config.js`); no escribir colores sueltos en las pantallas nuevas.

| Color | Código | Para qué |
|---|---|---|
| Verde flúo | `#c6f135` | Lo principal: el botón más importante, lo elegido, el equipo del usuario |
| Negro | `#16181d` | Contornos, placas y texto sobre el verde |
| Gris | `#3b4252` | Botones comunes |
| Gris oscuro | `#242833` | Fondo de ventanas y tarjetas |
| Azul | `#4a7dff` | Jugador 1 |
| Rojo | `#ff5470` | Jugador 2, salir y abandonar |
| Celeste | `#6fb4ff` | Secundario |
| Dorado | `#ffc42e` | Trofeos y campeones |
| Azul oscuro | `#1f3f94` | Días de liga en el calendario |
| Naranja oscuro | `#c2560a` | Días de copa internacional en el calendario |

- Sobre el verde el texto va en negro y sin contorno; sobre los demás, blanco con contorno negro.
- En el código, `yellow` es el verde y `purple` los grises: son nombres de la paleta vieja.
- **Liga azul y copa naranja:** se juegan al mismo tiempo y hay que distinguirlas sin leer.

## Letras
| Dónde | Hoy |
|---|---|
| Títulos y botones | Bungee |
| Textos chicos y tablas | Rubik (900) |
| Números de camisetas | Lilita One |
| Logo | Tejo Futbol (propia, `marca/TejoFutbol.ttf`) |

- **La letra del logo es propia**: se dibujó completa a partir de las letras del logo, porque
  ninguna de las fuentes comparadas era igual.
- **Pendiente de decidir:** cambiar Bungee. Se recomienda **Lilita One** para títulos y botones:
  se parece a la del logo, se lee bien chica y ya está en el juego.
- La del logo queda para el logo y palabras gigantes: es muy apretada en tamaño chico y sus
  vocales con acento (Á, Ó, Í) salen más bajas que el resto. Para usarla en todo el juego,
  primero hay que corregir eso.

## Textos
- **No van** explicaciones, descripciones de modos ni leyendas de tablas.
- **Sí van** los nombres, los resultados, en qué fecha o ronda está lo guardado y los avisos de
  algo que se pierde ("Perdés el partido 0-3").
- La única ayuda dentro del partido es el cartel corto del primer power-up.
- Las teclas se muestran solo en la PC.

## Celular
- Ventanas de casi todo el ancho (`growWindow`, `confirmWindow`, `growPanel`).
- **Joystick fijo**, para que el dedo siempre lo encuentre en el mismo lugar.
- Reloj y marcador grandes. Sin botón CONTROLES en las opciones, porque ahí no se usa.
- "Saltar repetición" va centrado y abajo, sin tapar la jugada.

## Partido
- Menús de día; los partidos se turnan entre día y noche.
- La tribuna lleva los colores del local, o de los dos en cancha neutral.
- Los jugadores son bolitas con ojos que miran a la pelota.
- **Los FPS mandan:** un efecto nuevo que los baja no entra (ver `Brush.js` en `AGENTS.md`).

## Marcas
Sin escudos, nombres ni camisetas copiadas de las reales: la Play Store puede rechazar el juego.

## Para que se vea más profesional
En orden de lo que más se nota:

1. **Ícono, pantalla de carga e imágenes de la tienda.** Todavía son las violetas de antes. El
   ícono tendría que ser las dos cabecitas enfrentadas: es lo primero que ve alguien en la tienda.
2. **Una sola letra** en títulos y botones, parecida a la del logo.
3. **Primer partido guiado sin texto:** una mano que muestra el joystick, PATEAR y DASH.
4. **Premios que se sienten:** al ganar, los puntos suben contando, la posición en la tabla se
   mueve y el trofeo entra con brillo.
5. **Fondo del menú con vida:** nubes que pasan, hinchada que se mueve, las dos cabecitas jugando.
6. **Personalización:** ojos, estelas de pelota y festejos que se desbloquean jugando.
7. **Misiones del día y vitrina de logros**, para tener un motivo para volver.
8. **Capturas de la tienda con una frase corta cada una** y un video de 20 a 30 segundos con goles.
