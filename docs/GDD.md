# GDD — Tejo Fútbol

## Concepto
Juego de fútbol 1 vs 1 visto desde arriba, en una cancha **vertical**. Es una mezcla de
Pong, Haxball y el tejo (air hockey): cada jugador defiende su arco y trata de meter la
pelota en el arco rival. La pelota nunca frena y con cada rebote se hace más rápida.

## Plataforma
- Navegador de PC (teclado o joystick) y **celular o tablet en vertical** (en prueba,
  ver "Versión celular"). El mismo link: el juego se da cuenta solo de cuál es.
- Publicado en Vercel.

## Modos de juego
- **Modo carrera:** sos el DT de un club y jugás temporada tras temporada: liga, copas,
  ascensos, descensos y lo que pide la directiva (ver "Modo carrera").
- **Liga Argentina:** elegís uno de los 30 equipos y jugás un torneo de dos zonas con playoffs (ver abajo).
- **B Nacional:** 36 equipos, dos zonas de 18 y dos ascensos (ver "B Nacional").
- **Copas:** en Campeonato → COPAS hay cuatro botones: COPAS DE AMÉRICA (abre Copa Libertad y
  Copa Sudamérica), COPAS DE EUROPA (Copa de Campeones y Copa Europa), la Copa del Mundo y la
  Copa personalizada. Cada copa tiene su trofeo, parecido al original, en el menú y al salir
  campeón (ver "Copas de clubes", "Copas de Europa", "Copa de naciones" y "Copa
  personalizada").
- **Editor:** cambiar sigla, nombre y camisetas de cualquier club y crear clubes propios
  (ver "Editor").
- **1 vs 1 local:** dos personas en el mismo teclado.
- **Contra el bot:** dificultad fácil, media o difícil.
- En 1 vs 1 y contra el bot se eligen los dos equipos antes de jugar: primero el del
  jugador 1 y después el del jugador 2 (o el del bot). Cada uno puede ser un
  club o una selección (también club contra selección). Se puede repetir equipo; el
  segundo usa la camiseta suplente. Contra el bot, la dificultad la define el nivel
  elegido, no el equipo.

## Liga Argentina
- 30 equipos con los colores de los clubes de Primera, **sin escudos ni nombres reales**
  (son marcas registradas, y para la Play Store no se pueden usar): cada uno aparece con
  una **sigla de tres letras** (RIV, BOC, RAC, IND...) y su **ciudad**. En el editor cada
  jugador les puede poner el nombre que quiera. La lista con siglas y ciudades está en
  `src/league/teams.js`.
- **Dos zonas de 15**, sorteadas en cada liga nueva. Los clásicos van siempre separados,
  uno en cada zona: River-Boca, Racing-Independiente, San Lorenzo-Huracán,
  Estudiantes-Gimnasia, Central-Newell's, Talleres-Belgrano, Vélez-Argentinos,
  Lanús-Banfield, Platense-Tigre, Independiente Rivadavia-Gimnasia de Mendoza y
  Tucumán-Central Córdoba. Los 8 equipos sin clásico caen en una zona al azar.
- **16 fechas**, y en todas juegan los 30: 14 partidos contra tu zona y 2 interzonales.
  Uno es la **fecha de clásicos** (la 8, los que no tienen clásico juegan contra un rival
  al azar de la otra zona); el otro es contra un rival al azar de la otra zona, distinto
  del anterior. Los interzonales suman en la tabla de tu zona.
- **Playoffs:** al terminar la fecha 16 ves tu posición en la tabla y, con un botón, el
  **cuadro**: cuatro cruces de octavos de cada lado que se van cerrando hacia la final en
  el medio, y que se va llenando con los resultados. Los 8 primeros de cada zona pasan a
  octavos, a partido único y eliminación directa hasta la final: 1º contra el 8º de la otra zona, 2º contra 7º, etc.
  Los dos primeros de zona recién se pueden cruzar en la final. Si tu partido termina
  empatado se juega gol de oro; los partidos simulados se definen por penales.
- Si no clasificás o te eliminan, podés simular el resto para ver quién sale campeón.
- Partidos de **90 segundos**; se puede empatar. Cuando queda 1 minuto suena un silbato
  doble y aparece "¡QUEDA 1 MINUTO!". Los últimos 10 segundos el reloj se pone rojo,
  suena un pitido por segundo (más agudo en los últimos 3) y el número aparece grande y
  transparente en el medio. El reloj se frena durante el festejo de cada gol.
- Puntos: 3 por ganar, 1 por empatar (para los dos), 0 por perder.
- Tabla: Pts, PJ, G, E, P, GF, GC, DG. Desempate: diferencia de gol, después goles a favor.
- Cada fecha jugás tu partido; los otros 14 se simulan según la fuerza de cada equipo.
- **Fuerza de los equipos** (títulos, copas, historia y presente): define qué tan bien
  juega su bot y cómo le va en los partidos simulados. Se muestra con estrellas.
- **Dificultad de la liga** (fácil, medio o difícil), elegida al crearla: corre a todos
  los bots hacia arriba o hacia abajo, pero los grandes siempre juegan mejor que los chicos.
- Si dos camisetas se parecen, el visitante usa la alternativa.
- Esc, o el botón de pausa de la esquina de abajo, pausa el partido: podés seguir o abandonar (cuenta como derrota 0-3). El botón abre solo la pausa; las opciones son un botón adentro de ella.
- El progreso se guarda solo en el navegador; se puede empezar una liga nueva cuando quieras.
- Al terminar: pantalla de campeón con copa, o hasta dónde llegaste y quién salió campeón.

## B Nacional
- 36 clubes (sigla, ciudad y colores, como los de Primera), en **dos zonas de 18** sorteadas
  en cada torneo nuevo; los clásicos (por ejemplo los de Salta o los de Santiago del Estero)
  van en zonas opuestas.
- **Todos contra todos a dos ruedas** dentro de la zona (34 fechas) más una **fecha
  interzonal de clásicos** (la 18): 35 fechas, y en todas juegan los 36.
- **Primer ascenso:** los ganadores de cada zona juegan una **final** a partido único. El
  ganador sale campeón y asciende.
- **Segundo ascenso (reducido):** del 2º al 8º de cada zona, a partido único en la cancha del
  mejor ubicado (2º contra 8º de la otra zona, etc.); en cuartos se suma el perdedor de la
  final. Después semis y final; el ganador asciende.
- **Descensos:** los dos últimos de cada zona.
- Como son muchas fechas, además de JUGAR hay un botón **SIMULAR** que juega tu partido
  por vos. Si ascendés como campeón, el resto del reducido se simula.
- La tabla marca en dorado la final, en verde el reducido y en rojo el descenso.

## Ligas de otros países
- En CAMPEONATO → LIGA se elige la liga en una lista con la bandera de cada país: Argentina
  (Primera y B Nacional), Brasil, Uruguay, Colombia, Chile y Paraguay (las de Sudamérica
  cuyos clubes van siempre a la copa grande) e Inglaterra, España, Italia, Alemania y
  Francia (las 5 grandes de Europa).
- Sin nombres reales: cada club va con una sigla, su ciudad y sus colores, como los argentinos.
  Las de Sudamérica usan los clubes de las copas de clubes y suman los que faltan.
- Cada una con **su sistema real** (`WORLD_RULES` en `src/config.js`):
  - **Inglaterra, España e Italia:** 20 clubes a dos ruedas (38 fechas); el primero es
    campeón y descienden 3.
  - **Alemania y Francia:** 18 a dos ruedas (34 fechas); descienden 2 y el 16º juega la
    promoción (marcado en naranja).
  - **Brasil:** 20 a dos ruedas; descienden 4. **Chile:** 16 a dos ruedas (30 fechas);
    descienden 2.
  - **Paraguay:** Apertura y Clausura, cada uno a dos ruedas (22 fechas): un campeón por
    torneo.
  - **Uruguay:** Apertura y Clausura a una rueda (15 fechas cada uno). Si un club gana los
    dos, es campeón; si no, sus campeones juegan la semifinal y el ganador la final contra
    el mejor de la tabla anual (si es el mismo, sale campeón directo). Sin el Intermedio.
  - **Colombia:** todos contra todos a una rueda; los 8 primeros van a dos cuadrangulares
    de ida y vuelta (1º, 4º, 5º y 8º; 2º, 3º, 6º y 7º) y los ganadores juegan la final a
    partido único (gol de oro).
  - Las finales se juegan a partido único con gol de oro, como los playoffs argentinos.
- Como son muchas fechas, hay botón SIMULAR, como en la B.
- Cada una se guarda aparte: tener una empezada no toca las demás.
- En el menú, LIGA es una lista que se desliza con el dedo: cada fila tiene la bandera, el
  nombre, cuántos clubes y cómo se juega, y a qué copas clasifica (o por qué fecha va la
  liga guardada).
- **Copas internacionales:** la tabla que las decide (la única, o la anual en Uruguay y
  Paraguay; en Colombia la del todos contra todos) marca a la derecha quién va a cada copa:
  celeste la grande, rosa la segunda (`spots` en `WORLD_RULES`). Brasil: 6 a la Libertad y
  6 a la Sudamérica; Uruguay, Colombia, Chile y Paraguay: 4 y 4; Inglaterra, España,
  Italia y Alemania: 4 a la Copa de Campeones y 2 a la Copa Europa; Francia: 3 y 2. Si la
  liga de un país europeo está terminada, sus clasificados son los que juegan esas copas.

## Editor
- Desde el menú principal. Se elige el club con pestañas (Primera, B Nacional, Mis clubes)
  y la tira de camisetas, y se cambian: **nombre** (una sigla como RIV o hasta 14 letras, por ejemplo LOS PIBES FC), **ciudad** (hasta 20) y, de
  cada camiseta (titular y suplente), el **diseño** (lisa, con vivos, bastones, banda,
  diagonal, mitades, V, cuadros) y **dos colores**. Cada camiseta es una fila con su diseño
  (◀ ▶) y dos cuadraditos con sus colores: tocar uno abre la paleta con los 16 colores en
  cuadraditos y se elige tocando.
- **Nuevo club:** crea un club propio (hasta 8) y abre el teclado para su nombre. Los clubes
  propios aparecen en los amistosos, en la pestaña "Mis clubes".
- **Restaurar** devuelve un club a como venía; en un club propio el botón es **Borrar**.
  Los dos piden apretar dos veces.
- Todo se guarda al instante en el navegador (o en el celular) y se ve en todo el juego.

## Modo carrera
- Desde el menú principal (**MODO CARRERA**). Se elige un club de Primera, de la B, uno
  propio (un club propio arranca en la B) o de la liga de otro país, la dificultad y si hay
  power-ups.
- **Clubes de otros países:** juegan la liga de su país con su sistema. Los lugares de copa
  de esa liga (los de "Copas de Europa" y de las ligas de Sudamérica) llevan a la Copa
  Libertad / Copa Sudamérica (Sudamérica) o a la Copa de Campeones / Copa Europa (Europa),
  que se juegan durante la liga; en la primera temporada van los clubes de las últimas copas
  (en Europa, los más fuertes).
  Ganar la copa chica da lugar en la grande del año siguiente. Esas ligas no tienen segunda
  división: si tu club desciende, te echan. Objetivo: los 2 más fuertes de la liga, "salir
  campeón"; hasta la cantidad de lugares de copa, "clasificar a una copa"; el resto, "no
  descender". Ganar la Copa de Campeones suma +30 de prestigio y la Copa Europa +18.
- **Cada temporada:** la liga de tu división (la Primera o la B Nacional, igual que en sus
  modos) y, si el año anterior clasificaste, la **Copa Libertad** o la **Copa Sudamérica**,
  las dos **al mismo tiempo**: la liga los domingos y la copa los miércoles. En la primera
  temporada juegan las copas los clubes que vienen por defecto (los de las últimas reales). La otra división se simula entera, así que en las dos se sube y se baja.
- **Clasificación a las copas** (tabla general de Primera, las dos zonas juntas): los dos
  finalistas y los siguientes mejores, 7 en total, van a la Libertad (el 7º arranca en la
  fase previa); los 6 siguientes, a la Sudamérica. Ganar la Sudamérica también da lugar
  en la Libertad del año siguiente.
- **Ascensos y descensos:** suben los dos ascendidos de la B y bajan los 2 últimos de la tabla
  general de Primera. Si tu club desciende de la B, la carrera termina.
- **Objetivo de la directiva:** al empezar cada temporada, según qué tan fuerte es tu club en
  su división. En Primera: los 4 más fuertes, "salir campeón"; del 5º al 12º, "clasificar a
  una copa"; el resto, "no descender". En la B: los 6 más fuertes, "ascender"; del 7º al 18º,
  "entrar al reducido"; el resto, "no descender".
- **Prestigio:** cumplir el objetivo da +10 y no cumplirlo, -5 (nunca baja de 0). Salir
  campeón de Primera suma +15, ascender +10, ganar la Sudamérica +15 y la Libertad +25.
- **Despido:** si fallás el objetivo **dos temporadas seguidas**, la directiva te echa y tenés
  que elegir otro club entre las ofertas.
- **Ofertas:** al terminar cada temporada te llaman 3 clubes, de cualquier liga. Cuanto más prestigio, más
  fuertes pueden ser (el mejor que llama tiene una fuerza de 0,45 + 0,005 por punto de
  prestigio). Podés aceptar una o quedarte, salvo que te hayan echado. Al cambiar de club se
  arranca en su división y con su objetivo.
- **Vitrina:** los títulos (temporada, club y cuál) y los récords de la carrera: partidos
  ganados, empatados y perdidos, goles, mejor racha de victorias, racha sin perder y la mayor
  goleada.
- **Diario del club:** en la liga de la carrera, antes de cada fecha aparece la tapa del
  diario: el arranque de la temporada, el clásico que se viene o el último resultado
  (goleada, triunfo, empate o derrota), y abajo cómo va en la tabla (con rumores de despido
  si la directiva ya está disconforme).
- **Mundial cada 4 temporadas:** al terminar las temporadas 4, 8, 12... te llaman para
  dirigir una selección en un Mundial de 48 con grupos. Con 80 de prestigio o más elegís
  cualquiera de las 48; con 40 o más, entre la mitad menos fuerte; con menos, solo entre las
  8 más débiles. Ganarlo suma +20 de prestigio y va a la vitrina. Después siguen las ofertas.

## Clásicos
- Un partido de liga entre rivales clásicos (en cualquier liga, no solo en la carrera)
  arranca con el cartel **¡CLÁSICO!** y los dos equipos en el medio de la cancha, la tribuna
  saltando, y la cuenta regresiva espera a que se vaya el cartel. La hinchada está más
  caliente: el canto de "vamos perdiendo" arranca antes y se repite más seguido.
- **Calendario:** un mes por vez, con cada partido en su día (camiseta del rival, resultado,
  color de la liga o de la copa y el próximo en amarillo). Al tocar un día se ve el partido;
  los que dependen de clasificar aparecen "a definir". En Sudamérica la temporada va de
  febrero a noviembre y en Europa, de agosto a mayo.
- La pantalla de la carrera muestra el club, la temporada, el objetivo, el prestigio, el
  próximo partido (o cómo te fue al terminar la temporada), los títulos y las últimas temporadas.
  **ABANDONAR** borra la carrera (pregunta antes).
- Se guarda aparte: no toca la liga, las copas ni el editor.

## Partidas guardadas
- Liga, B Nacional, copa, carrera, editor y opciones se guardan en el navegador (o en el celular). Al
  abrir el juego se hace una **copia de seguridad** de todo (se guardan las dos últimas).
- Las partidas de versiones anteriores siguen andando en las nuevas.

## Cancha
- Rectángulo vertical grande (680 × 920) con **esquinas redondeadas**, un arco arriba
  (rival) y uno abajo (jugador 1). La pelota rebota también en la curva de las esquinas.
- Línea de mitad de cancha: cada jugador se mueve libre **solo dentro de su mitad**.
- La pelota rebota en **todas** las paredes. Solo puede salir por la boca de los arcos (gol).

## Jugadores
- Son círculos (como en Haxball).
- Movimiento libre en 8 direcciones dentro de su mitad.
- **Cuerpo:** si la pelota toca al jugador sin que patee, rebota en el círculo y
  **pierde un poco de velocidad** (el cuerpo amortigua).
- **Patada:** con una tecla. Si la pelota está cerca, sale disparada en la dirección
  *centro del jugador → pelota*, con un empujón fuerte. Hay una espera corta entre patadas.

## Dash
- Cada jugador arranca el partido **con el dash cargado**, y en cada saque después de un
  gol se vuelve a llenar. Una vez usado, la barra tarda **5 segundos** de juego en
  llenarse (no carga durante los festejos ni las repeticiones). Se ve abajo del marcador y
  como un anillo alrededor del jugador (amarillo cuando está lista).
- Con la barra llena y moviéndote, el dash te impulsa unos 130 px en la dirección en que
  vas: sirve para volver a defender o subir a atacar, pero no cruza la cancha (y nunca
  te deja pasar a la mitad rival).
- Teclas: Shift izquierdo (jugador 1), Shift derecho (jugador 2; contra el bot, cualquiera
  de los dos) y R1 en el joystick.
- **Super zapatazo:** si pateás en el medio de un dash, la patada sale un 35% más fuerte.
- El bot guarda el dash para cuando le conviene (ver "Bot").

## Copas de clubes
- En Campeonato → COPAS, al lado de la copa de selecciones. Nombres propios (no los reales):
  **Copa Libertad** (la grande) y **Copa Sudamérica** (la otra).
- Se juega solo con los clubes de esa copa, de cualquier país: el selector va país por país
  con su bandera y dos flechas, como el de las copas de Europa. Si tu club arranca en la fase previa, la jugás.
- **Copa Libertad:** 22 extranjeros y 6 argentinos directo a los grupos; 4 lugares más
  salen de una **fase previa** de ida y vuelta entre los 8 mejores del resto (el 7.º
  argentino entre ellos).
- **Copa Sudamérica:** 6 brasileños y 6 argentinos directo a los grupos; los otros países
  juegan antes una **fase previa** de llaves entre clubes del mismo país (16 ganadores), y
  se suman 4 que vienen de la fase previa de la Libertad.
- **8 grupos de 4 a ida y vuelta** (6 fechas), sorteados por bombos y separando clubes del
  mismo país. Pasan los 2 primeros; después octavos, cuartos y semis **de ida y vuelta**
  (la vuelta, en la cancha del mejor ubicado) y la **final a partido único**.
- Todas las llaves (también las de las fases previas) son de ida y vuelta, salvo la final.
  Si el global queda empatado al terminar la vuelta, el partido del jugador sigue con **gol
  de oro** (no cuenta el gol de visitante); los que no juega se definen por penales. Antes
  de la vuelta se ve el resultado de la ida, y al final del partido, el global.
- Los clubes extranjeros van con sigla, ciudad y colores, como los argentinos.

## Copas de Europa
- **Copa de Campeones** (la grande) y **Copa Europa** (la otra), nombres propios. 36 clubes
  cada una: los de las 5 ligas de Europa según sus lugares (arriba) y los más fuertes de
  otros 11 países (Portugal, Países Bajos, Bélgica, Turquía, Austria, Suiza, Croacia,
  Serbia, Dinamarca, Suecia y Polonia), que están solo para las copas. La Copa Europa toma
  los que siguen a los de la Copa de Campeones.
- **Fase liga:** una sola tabla de 36; cada club juega 8 fechas contra 8 rivales distintos
  (se evita cruzar clubes del mismo país). Del 1º al 8º pasan a octavos; del 9º al 24º
  juegan el **playoff** (9º contra 24º, 10º contra 23º...) y los ganadores enfrentan a los 8
  primeros (el 1º al ganador de 16º-17º). Después cuartos, semis y final, todo a partido
  único con gol de oro. Si quedaste entre los 8 primeros, el playoff se juega sin vos
  (botón SEGUIR).
- La tabla se ve en dos páginas (1-18 y 19-36), empezando por la tuya.

## Copa personalizada
- Primero el formato: **clubes o selecciones**, **grupos** (de 4, pasan 2; 8, 16 o 32
  equipos), **eliminación** directa (4, 8, 16 o 32) o **liga** todos contra todos (de 4 a 20,
  el primero es campeón), **solo ida o ida y vuelta**, dificultad y power-ups.
- Después se eligen los equipos en una grilla, liga por liga (o continente por
  continente): el primero que tocás es el tuyo (dice VOS) y AL AZAR completa el resto.
- Se juega en la misma pantalla que las copas de Europa y se guarda aparte.

## Copa de naciones
- 48 selecciones elegidas por historia y presente, repartidas como un Mundial de 48:
  16 de Europa, 8 de Sudamérica, 5 de Norte y Centroamérica, 10 de África, 8 de Asia y
  1 de Oceanía. Colores reales (Croacia con cuadros); cada una tiene su fuerza y su
  bandera real. Noruega, Escocia, República Checa y Bosnia reemplazaron a Italia, Dinamarca,
  Polonia y Serbia; RD Congo, Sudáfrica y Cabo Verde, a Nigeria, Camerún y Jamaica.
- Selector estilo FIFA: pestañas por confederación, una tarjeta grande con la bandera,
  la camiseta, el nivel, las estrellas y las Copas del Mundo ganadas, y abajo la tira de
  banderas de esa confederación. ← → recorre las 48 y ↑ ↓ pasa de una fila de banderas a
  la otra. **Q / E** (teclado) o **L1 / R1** (joystick) cambian de confederación; las
  teclas y los botones están dibujados a los costados de las pestañas.
- Después de elegir la selección, en "antes de jugar":
  - **Formato:** fase de grupos o eliminación directa.
  - **Equipos:** con grupos 48 (12 grupos), 32, 16 u 8 (2 grupos); en eliminación
    directa 32, 16, 8 o 4. Si se achica, juegan los mejores (y siempre tu selección).
  - **Sorteo:** al azar, o **lo armo yo**: se abre "ARMÁ LOS GRUPOS" (o "ARMÁ LAS
    LLAVES" en eliminación directa) con el sorteo hecho; elegís una selección y después
    otra y se cambian de lugar. MEZCLAR vuelve a sortear y ¡A JUGAR! empieza la copa con
    esos grupos.
  - **Dificultad** y **power-ups**, como en la liga.
- Grupos de 4 sorteados por bombos (como en el Mundial), 3 fechas, 3 puntos por ganar y
  1 por empatar. Pasan los 2 primeros; con 12 grupos también los 8 mejores terceros.
- Eliminación: llaves sembradas (los mejores se cruzan al final). Partidos de 90 s; si
  terminan empatados, **gol de oro**: se sigue jugando hasta el próximo gol. Los partidos
  simulados que empatan se definen por penales (marcados con *).
- Si te eliminan, podés simular el resto para ver quién sale campeón.
- Se guarda sola y se puede abandonar para empezar otra.

## Power-ups: hielo, jabón, arco gigante, hongo y poción (opcional)
- Se activa en la pantalla "ANTES DE JUGAR" (después de elegir los equipos en 1 vs 1 o
  contra el bot, y al crear la liga, junto con la dificultad).
- El primero sale a los 3 o 4 segundos de cada saque y después, cada 6 a 12 segundos de juego, aparece en una mitad al azar un **cubo de hielo**, un
  **jabón**, un **arco gigante**, un **hongo** o una **poción** (máximo 2 a la vez). Dura 9 segundos y titila antes de desaparecer.
- Casi todos son **power-ups contra el rival** (el hongo es para vos) y se ganan **con la pelota**: cuando la pelota choca
  con uno, se lo lleva el último que tocó la pelota (con una patada o con el cuerpo,
  aunque después haya rebotado en las paredes) y sale volando girando hacia el otro
  jugador. Pasar caminando por encima no hace nada. Justo después de un saque, antes de
  que alguien toque la pelota, la pelota pasa por encima sin activarlo.
- Cada uno aparece sobre una **diana roja y blanca** pintada en el pasto, para que se
  entienda que hay que pegarle. Hasta que el jugador gana uno por primera vez, también
  muestra el cartel "¡PEGALE CON LA PELOTA!"; después se guarda en el navegador y no
  aparece más.
- Al pegarle, el hielo **estalla en pedazos** ("¡CRASH!") y el jabón **en burbujas**
  ("¡PLOP!"), con un mini freno y temblor de cámara, y sale volando al rival.
- **Hielo:** el rival queda congelado 2 s: no se puede mover ni usar el dash.
- **Jabón:** el rival patina 3 s con muy poco agarre: le cuesta mucho frenar y doblar.
- **Arco gigante:** el arco del rival se agranda 6 s (de 200 a 320 px de ancho): los palos
  se abren con una animación, el marco se pone amarillo y titila antes de volver. Si hay
  gol mientras está grande, en el saque los dos arcos vuelven a la normalidad.
- **Hongo** (verde, con flecha para arriba): el que le pegó se hace un 50% más grande
  durante 6 s ("¡GIGANTE!"): tapa más arco y le pega a la pelota desde más lejos.
- **Poción** (violeta, con flecha para abajo): el rival se hace un 50% más chico durante
  6 s ("¡MINI!"). Un tamaño nuevo reemplaza al anterior (el hongo cancela la poción y al
  revés). El cambio de tamaño es suave y en cada saque todos vuelven al tamaño normal.
- Se borran en cada saque.

## Versión celular (en prueba)
- Se elige sola al abrir el juego: si lo principal es el dedo (celular o tablet) va esta
  versión; si es el mouse (PC, también una notebook con pantalla táctil), la de siempre.
  Para probarla desde la PC: agregar `?celular` al link (y `?pc` fuerza la de PC).
- Se juega con el celular **parado**. Acostado aparece "Girá el celular para jugar".
- En el partido se ve **solo la cancha**, sin tribunas, más grande (un 14% más que con
  tribunas), con una **barra arriba**: camiseta y nombre de cada equipo, el resultado en
  el medio (con el reloj abajo en los torneos) y el botón de **pausa**. Tocarlo abre solo
  la pausa (las opciones son un botón adentro de ella) y tocarlo de nuevo sigue el
  partido. La cámara no hace zoom ni sigue la pelota mientras se juega: siempre se ve la
  cancha entera.
- En la **repetición del gol** aparece un botón grande **SALTAR REPETICIÓN** sobre los
  controles táctiles.
- Abajo, la franja de **controles táctiles**:
  - **Joystick**, solo para moverse: está **fijo** en su lugar y responde a toda tu mitad
    de la franja. Con un empujoncito ya corre a toda velocidad
    (menos de la mitad del recorrido): en el celu el pulgar casi nunca llega al borde.
  - Del otro lado, **dos botones en diagonal**: **PATEAR** grande, abajo hacia el borde, y
    **DASH** más chico, arriba hacia el medio, para pasar el pulgar de DASH a PATEAR y
    meter el super zapatazo. El aro de DASH se llena con la carga y se pone amarillo
    cuando está listo. El dash va hacia donde te movés; quieto, hacia donde te moviste
    por última vez (al empezar, hacia el arco rival).
  - PATEAR toma toda esa mitad de la franja menos la zona de DASH.
  - Vibra al patear, al cargarse el dash y al tirarlo (en Android; los iPhone no vibran).
- El joystick va siempre a la izquierda y los botones a la derecha. En el celu, OPCIONES no
  tiene CONTROLES.
- Los menús son los mismos de la PC y se manejan tocando, pero **ocupan toda la pantalla**:
  el fondo del estadio se estira hasta arriba y abajo (sin bandas violetas) y lo de
  siempre queda centrado.

## Controles
| Acción | Jugador 1 (abajo) | Jugador 2 (arriba) |
|---|---|---|
| Moverse | W A S D | Flechas |
| Patear | Espacio | Enter |
| Pausa / menú | Esc | Esc |

## Pelota y velocidad
- Nunca frena (sin fricción).
- Cada rebote contra una pared la acelera un poco.
- La patada la acelera bastante más.
- Chocar contra un cuerpo la frena un poco.
- Tiene una velocidad máxima alta para que nunca atraviese paredes ni jugadores.

## Goles y partido
- En los amistosos (contra la IA o contra un amigo) se elige en "Antes de jugar" cómo es
  el partido: **a 3, 5, 7 o 10 goles** (gana el primero en llegar; por defecto 5) o **de
  1, 2, 3 o 5 minutos** con reloj (gana el que va arriba cuando termina; si están iguales
  sigue con **gol de oro**: el próximo gol gana). La elección queda recordada. Los torneos son siempre de 90 segundos.
- Después de cada gol la pelota vuelve a la velocidad normal y sale del centro hacia
  el jugador que **recibió** el gol.
- Al inicio del partido la pelota sale hacia un jugador al azar.
- **Demora:** la pelota no puede quedarse más de **10 segundos seguidos** en la mitad de un
  jugador. A los 5 segundos aparece una cuenta arriba de la pelota (en rojo los últimos
  2). Si llega a 0, suena el silbato, sale "¡DEMORA!" y la pelota se saca **desde el lado
  del rival** (delante de él) hacia el que la retuvo. La cuenta vuelve a cero cada vez que
  la pelota cruza la mitad de la cancha. Vale en todos los modos.
- En el 1 vs 1 contra un amigo, en "Antes de jugar" **eligen de qué lado juega el
  jugador 1** (abajo o arriba; el jugador 2 va al otro). No cambia durante el partido y
  queda recordado para el siguiente. Las teclas de cada uno no dependen del lado. Contra
  la IA y en los torneos el jugador juega siempre abajo.
- El marcador es un recuadro en la esquina de arriba a la izquierda (no tapa el arco):
  una fila por jugador, en el mismo orden que la cancha, con su bolita, los goles y un
  aro alrededor de la bolita que se llena con el dash (amarillo cuando está listo). En
  los torneos el reloj va a la derecha del recuadro.

## Bot
Cuatro niveles que suben de a escalones parejos: en cada nivel la velocidad, la reacción,
la chance de patear, la puntería, la fuerza y las ganas de ir a buscar la pelota avanzan
más o menos un tercio del camino entre muy fácil y difícil. Pensados para que alguien que
juega por primera vez pueda ganar:
- Muy fácil: casi no juega. Camina despacio, reacciona tardísimo, casi nunca patea y
  cuando patea es flojito; su cuerpo frena la pelota. No usa el dash.
- Fácil (pensado para chicos): muy lento, reacciona tarde, no anticipa la pelota,
  ataca poco, sus patadas son flojas y su cuerpo frena la pelota. No usa el dash.
- Medio: juega de verdad pero lento y se equivoca bastante; patea la mitad de las veces,
  con patadas y cuerpo un poco más flojos, y a veces no va a buscar la pelota. No usa el
  dash.
- Difícil: partido parejo. Defiende y patea casi siempre. Usa el dash solo para salvar un
  gol que caminando no llega a tapar.

## Aspecto y sonido
- Estilo cartoon inspirado en *Golazo!*: colores saturados, contornos oscuros gruesos,
  pasto verde lima con franjas, tribuna con público de colores y carteles de publicidad.
- Jugadores tipo dibujo animado con sombra, brillo y número (azul 10, rojo 9).
- Pelota clásica blanca y negra que gira, con estela cuando va rápida.
- Efectos: explosión amarilla en cada patada, cartel "¡GOLAZO!" con placa negra y
  papelitos en cada gol.
- Fuentes: Bungee (títulos) y Rubik (textos).
- Sonidos simples generados por el navegador: rebote, patada, gol y victoria.
- Música en loop en el menú, la elección de equipo y la tabla de la liga.
- Canción de campeón: cuando ganás una liga o una copa, su pantalla pasa a sonar la
  canción de campeón (en loop) en vez de la música del menú.
- Música de fondo del partido: después del canto de inicio suena una de 6 grabaciones de
  hinchada y bombos (con licencia, ver `docs/play-store.md`), al azar. La canción "alternar 4" queda para los goles hechos
  mientras algún power-up está activo (alguien congelado, enjabonado, grande o chico, o
  un arco gigante): ese gol la pone, o la deja sonando si ya estaba. Cada vez que hay un gol o que termina, cambia por otra distinta.
  Baja el volumen cuando suena un canto.
- Grito de gol grabado en cada gol y "uuuh" grabado en los palos y las que pasan cerca.
- Cantos de hinchada (grabaciones reales, volumen bajo): uno al empezar el partido y el
  de "perdiendo", que depende del **termómetro de la hinchada**.
- **Termómetro de la hinchada** (no se ve en pantalla: corre por detrás). Mide qué tan
  caliente está tu hinchada:
  - se calienta cuando te hacen un gol, cuando el rival te patea al arco y mientras la
    pelota está en tu mitad;
  - se enfría con tus goles, mientras atacás y solo con el paso del tiempo;
  - si vas perdiendo, nunca baja del todo (cuantos más goles abajo, más caliente queda);
  - si vas empatando o ganando, nunca llega al rojo (como mucho, nervios).
  El canto de "perdiendo" es **solo si vas abajo en el marcador**: cuando se pone rojo empieza el canto de "perdiendo" (el más enojado si está al máximo o
  vas 4 goles abajo). **Si hacés un gol, el canto se corta en el
  momento**, y también se corta si empatás o si la hinchada se calma. Si sigue caliente, vuelve a cantar
  después de unos segundos. Contra el bot es la hinchada del jugador 1; en 1 vs 1 cuentan
  las dos. Los números están en `CROWD_HEAT` de `src/config.js`.

## Game juice
- Hit-stop: el juego se congela un instante en las patadas fuertes y los pelotazos.
- Squash & stretch: la pelota se estira cuando va rápido y se aplasta al rebotar; los
  jugadores se achatan al patear o recibir un golpe.
- Pelota prendida fuego cerca de la velocidad máxima ("¡A FUEGO!").
- Textos de historieta: "¡ZAPATAZO!", "¡ATAJADA!", "¡PALO!" (con sonido metálico),
  "¡UUUH!" en las que pasan cerca del palo y "¡10 REBOTES!" en los peloteos largos.
- Gol: la red se infla y vibra, la tribuna salta, el marcador late, papelitos, flash.
- Cuenta regresiva "3, 2, 1, ¡YA!" al empezar; "¡YA!" en cada saque.
- Cámara dinámica (zoom suave que sigue la pelota), cámara lenta en las jugadas
  decisivas (punto de partido o últimos segundos de la liga) y al pegar en el palo.
- Repetición en cámara lenta de cada gol (se saltea con Espacio/Enter).
- Ojitos de dibujo animado que siguen la pelota: parpadean, se enojan al cargar la
  patada, festejan (^ ^) o quedan mareados (x x) después de un gol.
- Polvo al correr y pasto que salta en las patadas.
- Transiciones con franjas diagonales entre pantallas.

## Pantallas
1. Menú con dos secciones:
   - **Partido normal:** va directo a elegir los equipos, contra la IA (el 1 vs 1 en la misma compu ya no está en el menú: el juego apunta al celular).
   - **Campeonato:** LIGA (clubes) y COPA (selecciones).
2. Elegir equipos (uno en la liga, los dos en los partidos normales).
3. "Antes de jugar": dificultad (contra la IA y en la liga) y power-ups sí/no. Recuerda la
   última elección.
4. Partido: marcador arriba.
5. Fin: muestra quién ganó y deja jugar de nuevo o volver al menú.

## Fin del partido
En las eliminatorias es local el mejor ubicado en la tabla (en la liga, el que sacó más
puntos; en las copas, primero el puesto en el grupo y después los puntos). En las llaves de
ida y vuelta, el mejor ubicado juega la vuelta en su cancha. Las finales (también la del
reducido) y todo el Mundial son en cancha neutral.

En esos modos la tribuna lleva los colores del local, y en cancha neutral van las dos
hinchadas, cada una detrás de su arco. En los goles salta solo la hinchada del que lo hizo.
En los amistosos el público es de todos los colores. En el celular no se ven las tribunas.

En ligas, copas y modo carrera los dos juegan con la titular. Solo si se parecen, el
visitante cambia a la suplente (RIV contra BOC, por ejemplo, es siempre titular y titular). En el partido normal
cada uno elige.

Después de un partido de liga o de grupos se vuelve a la tabla de posiciones (la zona o el
grupo del jugador); después de uno de eliminación, a los cruces.

Al terminar cualquier partido aparece una tarjeta con las camisetas de los dos, el
resultado (trofeo arriba del ganador), cómo terminó y las **estadísticas** de cada uno:
tiros al arco, atajadas, patadas, dash usados, power-ups ganados (si estaban activados) y
dominio (porcentaje del tiempo que la pelota estuvo en la mitad del rival). El mejor
número de cada fila va en amarillo. Abajo: la pelota más rápida, la racha de rebotes más
larga y el tiempo jugado. Botones: "Jugar de nuevo" y "Menú" en los amistosos,
"Continuar" en los torneos.

## Canchas y clima (amistosos)
En "Antes de jugar" de los amistosos se elige la **CANCHA** (queda recordada):
- **Normal.**
- **Lluvia:** la cancha se ve más oscura y cae lluvia; los jugadores **patinan un poco**
  todo el partido (como el jabón pero mucho más suave).
- **En mal estado:** el pasto se ve seco y marrón, con manchas de tierra (más gastado en
  las áreas y en el medio), y hay **pozos** (cráteres de tierra) y **charcos** de agua
  embarrada en la cancha, puestos en espejo en las
  dos mitades para que sea justo. Un pozo **desvía** la pelota y la frena un poco; un
  charco la **frena fuerte** mientras pasa por él, y los jugadores se mueven más lento
  adentro de un charco.
- **Al azar:** una de las tres, distinta en cada partido.
Al empezar el partido aparece "¡ESTÁ LLOVIENDO!" o "¡CANCHA EN MAL ESTADO!". Los torneos
se juegan siempre en cancha normal. Los números están en `PITCH` de `src/config.js`.

## Créditos
En **OPCIONES → CRÉDITOS** aparecen el logo de **Lagartija Studio** y los creadores del
juego: Lautaro Perez Campos y Fernando Rodriguez.

## Idiomas
El juego está en **español** (el idioma de siempre, el que arranca por defecto),
**inglés** y **portugués de Brasil**. Se cambia en **OPCIONES → IDIOMA** con ← → (o
tocando el botón), desde cualquier pantalla; el panel y la pantalla de atrás cambian al
momento. En medio de un partido el cambio se ve desde la próxima pantalla (no se reinicia
el partido). La elección queda guardada en el navegador.
- Se traduce todo lo que se lee: menús, carteles del partido, estadísticas, liga, copa y
  los nombres de las 48 selecciones (Alemania → Germany / Alemanha).
- No se traducen el nombre del juego (TEJO FÚTBOL) ni los nombres de los clubes.
- Las traducciones vienen de **Traducila**, la API de traducción de Programación 2
  (UNRaf): al arrancar, el juego baja el inglés y el portugués del proyecto "Tejo Fútbol"
  (`GET /api/translations/{project_id}/{idioma}`). Espera como máximo 2,5 s.
- Si la API no responde o le falta un texto, se usa la copia de `src/lang/`, así que el
  juego nunca se queda sin textos.
- El español es la base y está en `src/lang/es.js`; todo se pide con `t()` de `src/i18n.js`.
