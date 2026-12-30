# Plan de implementación — Tejo Fútbol

## Análisis del GDD: dudas encontradas y cómo se resolvieron
| Duda | Decisión |
|---|---|
| ¿Contra quién se juega? | 1 vs 1 en el mismo teclado o contra un bot. |
| ¿Qué pasa si la pelota toca al jugador sin patear? | Rebota en el círculo y pierde un poco de velocidad (el cuerpo amortigua). |
| ¿Hacia dónde sale la patada? | En la dirección centro del jugador → pelota, como en Haxball. |
| ¿La patada acelera más que un rebote? | Sí: la patada da un empujón fuerte; la pared, uno chico. |
| ¿La velocidad sube para siempre? | Sube con cada rebote hasta un tope alto. La física usa sub-pasos para que nunca atraviese nada. |
| ¿Dónde rebota la pelota? | En todas las paredes y en los postes; solo sale por la boca del arco. |
| ¿Cómo se gana? | El primero en llegar a 5 goles. |
| ¿Qué pasa después de un gol? | La velocidad vuelve a la normal y la pelota sale del medio hacia el que recibió el gol. |
| ¿Dificultad del bot? | Fácil, medio y difícil. |
| ¿Celular? | No, solo PC por ahora. |
| ¿Puede la pelota quedar yendo de lado a lado sin avanzar? | Se le fuerza un mínimo de movimiento vertical. |

## Pasos
- [x] 1. Proyecto base con Phaser + Vite y cancha vertical dibujada.
- [x] 2. Jugadores que se mueven libres dentro de su mitad.
- [x] 3. Pelota con física propia: rebotes en paredes, postes y cuerpos; aceleración por rebote.
- [x] 4. Patada con tecla (Espacio / Enter) en la dirección jugador → pelota.
- [x] 5. Arcos, goles, marcador, reinicio desde el medio y victoria a los 5 goles.
- [x] 6. Menú (1 vs 1 o bot con dificultad) y pantalla de fin.
- [x] 7. Bot con tres dificultades.
  - Corrección: el bot se hacía goles en contra empujando la pelota con el cuerpo y no
    atajaba los rebotes. Ahora se queda siempre entre la pelota y su arco, la rodea en vez
    de atravesarla, ataja como arquero cuando la pelota viene y tapa el palo si queda atrás.
- [x] 8. Sonidos (rebote, cuerpo, patada, gol, victoria).
- [x] 8b. Estética cartoon (estilo *Golazo!*) y cancha más grande con esquinas redondeadas.
- [x] 8c. Modo Liga Argentina: 20 equipos con colores reales, fixture de 19 fechas,
  partidos de 90 s con empate, tabla, simulación de los otros partidos, guardado y campeón.
- [x] 8d. Cantos de hinchada, repique de fondo, grito de gol, "uuuh" y música del menú.
- [x] 8e. Game juice: hit-stop, squash & stretch, pelota prendida fuego, textos de
  historieta, red y tribuna en los goles, cuenta regresiva, cámara dinámica, cámara lenta,
  repetición del gol, ojitos, polvo y pasto, transiciones entre pantallas.
- [x] 8f. Elegir equipos también en 1 vs 1 y contra el bot.
- [x] 9. Publicar en Vercel: https://tejo-futbol.vercel.app
- [x] 10. Menú con tarjetas e íconos (copa, jugadores, robot); la dificultad del bot se
  elige dentro de su tarjeta (ajíes). Botón de sonido en todas las pantallas (o tecla M):
  volumen alto → medio → mudo, y se recuerda.
- [x] 11. Hielo y jabón se ganan con la pelota: cuando la pelota choca con uno, se lo lleva
  el último que la tocó y le cae al rival. Pisarlos ya no hace nada y el bot no los busca.
- [x] 12. Diana debajo de cada power-up, cartel "¡PEGALE CON LA PELOTA!" hasta ganar el
  primero (se recuerda), y se rompen al pegarles. Golpes más fuertes (con limitador) y
  música/hinchada más bajas; todos los volúmenes en `AUDIO` de `src/config.js`.

- [x] 13. Menú en dos secciones (Partido normal y Campeonato).
- [x] 14. Copa de naciones: 48 selecciones, fase de grupos o eliminación directa, tamaño
  elegible (48 a 4), gol de oro en eliminación, simular si te eliminan.
- [x] 15. Selector de clubes estilo FIFA (igual al de la copa) para la liga y los
  amistosos. Menú con dos botones (Partido normal y Torneo) que abren sus dos opciones.
- [x] 16. Los controles salen del menú y pasan a un panel con teclas dibujadas (botón del
  joystick arriba a la izquierda, o C / Y), también disponible en la pausa.
- [x] 17. Pausa nueva: tarjeta con el marcador (y el reloj en torneo) y cuatro botones con
  íconos: seguir, controles, sonido y salir/abandonar.
- [x] 18. Cuatro dificultades en escalones parejos: Muy fácil (el fácil para chicos de
  antes), Fácil nuevo intermedio, Medio un poco más blando y Difícil igual.
- [x] 19. Sonidos de aceptar y de volver/salir en todos los menús. Menú de sonido con
  volumen separado para música, hinchada y efectos, más "silenciar todo" (M).
- [x] 20. Dash más corto (120 ms, unos 130 px). En los menús, un control que aparece dos
  veces (por ejemplo con Steam abierto) ya no aprieta ni mueve dos veces.
- [x] 21. Un solo botón OPCIONES (engranaje) en todas las pantallas, con Controles y
  Sonido adentro. En la pausa también quedan juntos en "Opciones".
- [x] 22. Diana de los power-ups más chica.
- [x] 23. Marcador en un recuadro en la esquina de arriba a la izquierda (ya no tapa el
  arco), con la bolita de cada jugador y un aro que se llena con el dash. Dash se carga
  en 5 s. En el 1 vs 1 se elige antes de jugar de qué lado va el jugador 1.
- [x] 24. El proyecto pasa a https://github.com/lautaroperezcampos/tejo-futbol, conectado
  directo a Vercel (ya no hace falta el workflow de GitHub Actions para publicar).
- [x] 25. Reloj: aviso con silbato al quedar 1 minuto y pitido + número grande en los
  últimos 10 segundos. Tarjeta de fin de partido con estadísticas (`showEndCard`).
- [x] 26. Amistosos: elegir el largo del partido (a 3/5/7/10 goles o 1/2/3/5 minutos,
  `FRIENDLY_LENGTHS`); con reloj, si terminan empatados sigue con gol de oro. La tarjeta
  del final se maneja con flechas / cruz / palanca (y el mouse).
- [x] 27. Demora: 10 s seguidos con la pelota en una mitad es falta y se saca del lado
  del rival (`STALL`, `updateStall`, `stallFoul`).
- [x] 28. Power-up "arco gigante": agranda el arco del rival 6 s (cada arco tiene su
  ancho, `mouth(side)`, `bigGoal`).
- [x] 29. Canchas y clima en "Antes de jugar" de los amistosos: normal, lluvia (se patina
  un poco), en mal estado (pozos que desvían y charcos que frenan, en espejo) o al azar
  (`PITCHES`, `PITCH`, `setupPitch`, `terrainBall`).
- [x] 30. Idiomas: español (por defecto), inglés y portugués de Brasil, en OPCIONES →
  IDIOMA. Textos en `src/lang/`, `t()` de `src/i18n.js`; se guarda en `tejo-futbol-idioma`.
- [x] 31. Copa: Q / E y L1 / R1 (dibujados al lado de las pestañas) cambian de continente
  en el selector y ↑ ↓ cambian de fila; sorteo "lo armo
  yo" para armar los grupos o las llaves a mano (`CupDrawScene`, `drawSlots`/`setSlots`).
- [x] 32. Traducciones desde la API Traducila (`TRADUCILA`, `loadTranslations`), con
  `src/lang/` como respaldo. Proyecto "Tejo Fútbol" con las keys en en y pt.
- [x] 33. Festejo de gol más liviano: los hinchas son imágenes de una hoja (`makeFanSheet`)
  dentro de una capa, en vez de dibujar 582 hinchas con círculos en cada cuadro.
- [x] 34. Solo español, inglés y portugués: se sacan francés, italiano, alemán y MyMemory.
- [x] 35. Créditos en OPCIONES con el logo de Lagartija Studio y los creadores
  (`creditsPanel`, `CREATORS`, `STUDIO_LOGO`).
- [x] 36. Celular: el botón de la barra es la pausa (las opciones, adentro) y un botón
  para saltar la repetición del gol.
- [x] 37. Dificultades del bot en escalones parejos (fácil más difícil, medio un poco
  más fácil) y el primer power-up a los 3 o 4 s de cada saque.
- [x] 38. PC: el botón de la esquina del partido es la pausa (las opciones, adentro), como
  en el celular.

- [x] 39. En prueba: botones que se achican y vibran al tocarlos (sin foco pegado en el
  celular), un solo botón de LIGA en Torneo (adentro, Primera o B Nacional), editor con
  cuatro filas y paleta de colores en cuadraditos, botón de volver arriba a la izquierda en
  todas las pantallas, banderas reales (`flag-icons`) y pestañas y botón ELEGIR más
  visibles en los selectores.
- [x] 43. En prueba: menú simplificado. Portada con el logo grande y JUGAR; después los
  cuatro modos a pantalla completa (Partido normal con una pelota, Campeonato con liga y
  copas, Modo carrera con un DT de traje y Editor con un lápiz). Todas las páginas con
  botones anchos uno abajo del otro y su título arriba ("SELECCIONÁ UN MODO"); nada
  inclinado; Partido normal va directo a elegir equipos (sin VS AMIGO); íconos de tabla
  de posiciones (liga) y copa del mundo (copa de selecciones).
- [x] 44. En prueba: ligas de otros países (Brasil, Uruguay, Colombia, Chile, Paraguay,
  Inglaterra, España, Italia, Alemania y Francia), una tabla a una rueda; en LIGA, una lista
  con la bandera de cada país. Después, cada una con su sistema real (dos ruedas con
  descensos, Apertura y Clausura, semifinal y final en Uruguay, cuadrangulares en Colombia)
  y todos sus clubes en el partido normal y el editor.

## Modo carrera (por hacer)
Sos el DT: elegís un club (Primera, B o uno propio) y jugás temporada tras temporada. Se
guarda aparte (`tejo-futbol-carrera-v1`) y no toca la liga, la copa ni el editor. La lógica
de temporadas que había hecho Fer está en el commit 44650a2 (`src/career/career.js`).
- [x] 45. En prueba: COPAS con las de América (Copa Libertad y Copa Sudamérica), las de
  Europa (Copa de Campeones y Copa Europa, fase liga de 36 y playoff), la Copa del Mundo y
  una copa personalizada (clubes o selecciones, grupos, eliminación o liga). Las tablas de
  las ligas marcan los lugares para cada copa.
- [x] 46. En prueba: el modo carrera con todas las ligas y copas: se puede arrancar con
  cualquier club (también de Brasil, Europa, etc.); cada liga con su sistema y sus lugares
  para las copas de su continente (Libertad / Sudamérica o Copa de Campeones / Copa
  Europa); ofertas de clubes de todos los países.
- [x] 40. Etapa 1 — Temporadas y objetivos: la liga del club, después la Copa Libertad
  o la Sudamérica si clasificó (ganar la Sudamérica mete en la Libertad del año
  siguiente), ascensos y descensos (la otra división se simula). Al empezar cada temporada,
  un objetivo de la directiva según la fuerza del club ("salir campeón", "clasificar a una
  copa", "no descender"): cumplirlo da **prestigio**.
- [x] 41. Etapa 2 — Despido, ofertas y vitrina: dos objetivos fallados seguidos y te echan;
  al final de cada temporada, ofertas de otros clubes según el prestigio; vitrina con los
  títulos de cada temporada y récords (goles, rachas, goleadas).
- [x] 42. Etapa 3 — Clásicos especiales (cartel y más hinchada), diario del club entre
  fechas y **Mundial cada 4 temporadas**: según el prestigio te ofrecen dirigir una
  selección en la copa de 48. Mucho prestigio: podés elegir cualquiera de las 48. Prestigio
  medio: la mitad (las menos fuertes). Poco: unas pocas, de las más débiles.
- [x] 47. En prueba: calendario de la carrera (liga y copa al mismo tiempo, con fechas) y más
  cuadros por segundo en los partidos.
- [x] 48. En prueba: joystick fijo, PATEAR entero en pantalla y todas las ventanas más grandes
  en el celu.
- [x] 49. En prueba: marca nueva (logo derecho en verde y negro) y paleta "noche de cancha" en
  todo el juego: menús, tablas, carrera, partido y controles del celu.
- [x] 50. En prueba: las 526 camisetas que no tenían dibujo propio las pinta el juego con el
  mismo borde, luz y sombra que las dibujadas a mano.
- [x] 51. En prueba: menús de día (cielo celeste) y partidos que se turnan: uno de día, el
  siguiente de noche.
- [x] 52. En prueba: el canto de inicio solo suena si juega Argentina; los demás partidos
  arrancan con un tema de fondo al azar, y RIV, BOC, IND y RAC tienen su propia canción.
- [x] 53. En prueba: 22 camisetas con dibujos propios en lugar de las hechas con IA a partir de
  fotos de las reales (para la Play Store), con los mismos colores.
- [x] 54. En prueba: la tribuna lleva los colores del local en ligas, copas y carrera; las
  finales y el Mundial son en cancha neutral, con las dos hinchadas. En las eliminatorias el
  mejor ubicado es local (en las llaves de ida y vuelta, define en su cancha).
- [x] En prueba: en el logo, las dos cabecitas se miran de frente y todo va en un
  cartel negro inclinado; la letra del logo quedó
  completa como fuente propia (`marca/`).
- [x] 55. En prueba: titular contra titular siempre que se pueda; el visitante usa la suplente
  solo si las dos titulares se parecen.
- [x] En prueba: en el calendario, los días de liga van en azul oscuro y los de copa en
  naranja oscuro (el próximo partido, con marco verde); en el celu, el botón principal de cada
  pantalla va en verde flúo también en ligas, copas, opciones, pausa y final.
- [x] En prueba: los títulos van en una placa como la del logo (sin la cinta de banderín), más
  grandes; se sacaron los textos de explicación de todo el juego.
- [x] En prueba: Lilita One en títulos y botones; al abrir el juego aparece el logo de Lagartija
  Studio; nubes que se mueven en los menús; al terminar
  un partido los números suben contando, la tabla se acomoda y el trofeo entra rebotando.
- [x] En prueba: antes del primer partido en el celular, una mano muestra el joystick, PATEAR y
  DASH y espera a que el jugador haga cada cosa. Al elegir rival ya no queda marcado el mismo
  club, y contra la IA el cartel final dice GANASTE o PERDISTE.
- [x] En prueba: Copa Libertad con trofeo propio (bocha plateada, base de tres escalones y el TJ
  arriba) en lugar del que se parecía al real.
- [x] En prueba: Copa Sudamérica con trofeo propio (manijas abiertas y el TJ sosteniendo la bocha).
- [x] En prueba: Copa de Campeones con trofeo propio (manijas en punta y el TJ grabado).
- [x] En prueba: Copa Europa con trofeo propio (manijas redondas, base dorada y plateada, TJ grabado).
- [x] En prueba: Copa del Mundo con trofeo propio (bocha con el TJ, pétalos y base verde y dorada). Antes de publicar, volver a mirar el verde de la base: es lo que más la acerca a la real.

## Ideas para después
- Controles táctiles para celular.
- Efectos visuales (estela de la pelota cuando va rápida).
- Modo carrera, entrenamiento (**pendiente, no se hace por ahora**): ganar partidos y
  títulos da puntos para mejorar al jugador (velocidad, patada, carga del dash), con tope
  para no romper el juego. Más adelante, un anuncio opcional podría dar puntos extra.
