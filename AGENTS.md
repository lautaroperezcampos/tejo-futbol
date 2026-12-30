# AGENTS.md — Tejo Fútbol

Guía para agentes de IA (OpenCode, Claude Code, etc.) que trabajen en este proyecto.

## Proyecto
Juego de fútbol 1 vs 1 en cancha vertical (mezcla de Pong, Haxball y tejo) hecho con
**Phaser 4** y **Vite**, en JavaScript (ES modules). Se publica en **Vercel**.

- Diseño del juego: `docs/GDD.md` (leerlo antes de cambiar reglas).
- Plan de implementación y estado de cada paso: `docs/plan.md`.

## Comandos
- `npm install` — instala dependencias.
- `npm run dev` — servidor de desarrollo (http://localhost:5173).
- `npm run build` — genera la versión final en `dist/` (es lo que publica Vercel).
- `npm run preview` — sirve `dist/` para probar la build.
- `npm run android` — build y copia al proyecto de Android (`android/`, Capacitor);
  `npm run android:open` lo abre en Android Studio. Todo sobre la app y la Play Store en
  `docs/play-store.md`.

## Estructura
- `marca/` — el logo en vectores, la letra del logo completa (`TejoFutbol.ttf`, diseño propio) y
  cómo generarlos (`marca/LEEME.md`). `public/logo-tejo-futbol.png` sale de ahí: no editarlo a mano.
- `index.html` — página que carga el juego.
- `src/main.js` — configuración de Phaser y lista de escenas.
- `src/config.js` — todas las constantes del juego (tamaños, velocidades, goles para ganar).
- `src/i18n.js` — idiomas: español (por defecto), inglés y portugués de Brasil. Todo texto
  que ve el jugador sale de `t('clave', { datos })`. El inglés y el portugués vienen de la
  API **Traducila** (`TRADUCILA` en `src/config.js`, `loadTranslations()` al arrancar), cuyas
  keys son los textos en español. `src/lang/es.js` tiene el español; `en.js` y `pt.js`, la
  copia de respaldo si la API no responde o le falta un texto (mismas claves; si falta una
  se usa la de español). Los nombres de las selecciones en otros idiomas están en `NATIONS`
  de esos archivos. El idioma se guarda en localStorage (`tejo-futbol-idioma`) y se cambia
  en Opciones. **Al agregar o cambiar un texto**, actualizar los tres archivos y cargarlo
  también en el panel de Traducila (key en español + phrases en y pt): la key tiene que ser
  idéntica al texto de `es.js`, incluidos los `{datos}`.
- `src/sound.js` — efectos de sonido generados con Web Audio (no hay archivos de audio).
  Pasan por un refuerzo y un limitador; los volúmenes base de todo el audio están en
  `AUDIO` de `src/config.js`. También guarda los tres volúmenes que elige el jugador
  (`CHANNELS`: música, hinchada, efectos; `getChannel`/`setChannel`) y el "silenciar
  todo" (`toggleMute`, tecla M), en localStorage (`tejo-futbol-audio`). Los sonidos de
  menú son `sfx.select` (moverse), `sfx.confirm` (aceptar) y `sfx.back` (volver/salir).
- `src/music.js` — audio grabado (en `public/audio/`, copiado de `musica futbol tejo/`):
  música del menú (loop), canción de campeón (loop en la liga o copa ganada, con
  `playMenuMusic(scene, { champion: true })`), música de fondo del partido (rotación de
  4 temas que cambia en cada gol; un gol con un power-up activo pone el quinto; si el jugador usa RIV, BOC, IND o RAC, también la canción de ese club, `CLUB_SONGS` y `AUDIO.clubSongChance`), el canto de inicio (solo si juega Argentina, `CHANT_TEAM` en `GameScene`), cantos de hinchada (bajan la música mientras suenan), grito de gol y "uuuh". Los cantos se disparan desde
  `GameScene.updateChant()`; la música del menú, con `playMenuMusic()` de `src/ui.js`.
- `src/art.js` — todos los gráficos (cancha, tribuna, jugadores, pelota, explosión),
  dibujados con Canvas 2D al iniciar. Las únicas imágenes son el logo del juego
  (`public/logo-tejo-futbol.png`, `LOGO` en `src/config.js`, lo carga `MenuScene`) y el del
  estudio (`public/logo-lagartija.png`), que carga `OptionsScene` para los créditos,
  y las copas Libertad, Sudamérica y de Campeones (`public/copas/`, `src/cupImages.js`; diseños propios con el TJ:
  **no dibujar trofeos parecidos a los reales**).
  La cancha tiene versión de día y de noche (`STADIUM` en `src/config.js`, texturas `field` y
  `fieldNight`): los partidos se turnan (`this.night` en `GameScene`; `data.night` la fija) y los
  menús son siempre de día.
  Los colores salen de `PALETTE` (paleta "noche de cancha"): `yellow` es el verde flúo que
  resalta y `purple` / `purpleDark` los grises de botones y paneles (conservan el nombre de
  la paleta anterior). Sobre el verde flúo, los textos van en `ink` y sin contorno.
- `src/ui.js` — textos con contorno, la placa negra de los títulos (`titlePlate`, medidas en `PLATE`) y el botón de
  opciones (`optionsButton`, engranaje arriba a la derecha en cada pantalla; también con
  la tecla O, y la M silencia todo). `openOptions(scene)` abre las opciones,
  `openSoundPanel(scene)` el sonido y `controlsPanel` el panel de controles. También
  `iconButton` (botón ancho con ícono) y los íconos `draw*Icon` que usa la pausa
  (`GameScene.makePauseMenu`). `backButton` es el botón redondo de volver, arriba a la
  izquierda en cada pantalla (`BACK_POS`; Esc / B siguen funcionando), y `tabBar` la fila de
  pestañas (Primera · B Nacional · Mis clubes). Al tocar un botón se achica un instante y
  vibra (`pressFeedback`). En el celular (`SHOW_FOCUS` falso) no se pinta el foco de
  teclado: los botones se ponen amarillos solo mientras se tocan, salvo el principal de
  cada pantalla, que se marca con `setPrimary(true)` o `markMain`. Las líneas de ayuda de teclado y
  joystick ("↑ ↓ elegir · Enter / A...") se ocultan en el celular con `SHOW_KEY_HINTS`.
- `src/scenes/StudioScene.js` — la primera pantalla: el logo de Lagartija Studio sobre negro y
  después la portada (`STUDIO_INTRO` en `src/config.js`); un toque la saltea. En Android, la
  pantalla de carga (`splash.png`) es toda negra para que empalme con esta.
- `src/menuLife.js` — lo que se mueve en los menús: las nubes (`MENU_LIFE`). El cielo es una textura aparte (`menuSky`).
- `src/rewards.js` — números que suben contando, papelitos y la entrada del trofeo (`REWARDS`).
  La tabla de la liga se acomoda después de cada partido (`data.fresh` en `LeagueScene`).
- `src/scenes/OptionsScene.js` — "OPCIONES": botones CONTROLES (abre `controlsPanel`; no está en el celu),
  SONIDO (abre `SoundScene`), IDIOMA (← → cambia el idioma y redibuja la pantalla de atrás,
  salvo un partido en curso) y CRÉDITOS (abre `creditsPanel`, nombres en `CREATORS` de
  `src/config.js`). Se abre encima de cualquier pantalla (también desde la
  pausa) y la deja en pausa hasta cerrarse.
- `src/scenes/SoundScene.js` — menú de sonido (un deslizador por canal + silenciar todo),
  abierto desde las opciones. `music.js` aplica a cada audio grabado el volumen de su
  canal (`CHANNEL`).
- `src/scenes/MenuScene.js` — portada (el logo grande y JUGAR) y, al tocar JUGAR, los cuatro
  modos uno abajo del otro ocupando toda la pantalla (`layoutModes`, medidas en `MODES`):
  Partido normal (ícono pelota; va directo a elegir equipos contra la IA), Campeonato (LIGA y COPAS;
  LIGA abre otra página con Primera y B Nacional, y COPAS con cuatro botones: COPAS DE AMÉRICA y COPAS DE EUROPA, que abren cada una su página con sus dos copas, la Copa del Mundo y la personalizada; cada copa tiene su trofeo en `art.js`: `libCup`, `sudCup` y `uclCup` (imágenes), `uelCup` y `worldCup`), Modo carrera (ícono del DT con traje, textura `coach`) y Editor
  (ícono del lápiz, textura `pencil`; abre `EditorScene`). Cada página sabe a cuál vuelve (`PAGES[...].parent`). La dificultad y
  los power-ups se eligen en la pantalla "antes de jugar" (`src/setupPanel.js`, clase
  `SetupPanel`, usada por `TeamSelectScene` y `NationSelectScene`). Cada fila es una barra
  con botones ◀ ▶ a los costados y puntitos que marcan la opción (medidas en `SETUP_ROW`);
  en los amistosos, "JUGAR: POR GOLES / POR TIEMPO" elige qué opciones muestra "PARTIDO".
- `src/scenes/GameScene.js` — partido: movimiento, física de la pelota, goles, fin.
  En modo liga además: reloj de 90 s, pausa y guardado del resultado. Cada jugador tiene
  `side` ('top' / 'bottom'); en 1 vs 1 el jugador 1 puede jugar arriba (`data.p1Side`),
  así que para saber quién está en un lado usar `playerOn(side)`, no dar por hecho que
  p1 está abajo. El marcador es un recuadro en la esquina (`makeHud`, medidas en
  `SCORE_BOX`) con el dash como aro alrededor de cada bolita (`drawDashBars`).
- `src/scenes/TeamSelectScene.js` — selector de club estilo FIFA (mismo look que el de
  la copa) para una liga nueva o un amistoso. En el amistoso también se eligen selecciones
  (`this.type`, botón CLUBES / SELECCIONES o Tab / Y): por eso los ids de clubes y
  selecciones no se pueden repetir. La tarjeta (`sportsCard`) y el círculo de
  nivel (`levelBadge`, `levelOf`, `starsOf`) que comparten los dos están en `src/ui.js`.
- `src/scenes/NationSelectScene.js` — selector de selección estilo FIFA para una copa nueva.
  Q / E (L1 / R1 en el joystick, que `padMenu` manda como KeyQ / KeyE) cambian de continente
  (dibujados con `keycap` y `padButton` de `src/ui.js`); ↑ ↓ cambian de fila de banderas.
- `src/scenes/CupDrawScene.js` — "ARMÁ LOS GRUPOS": si en el sorteo se elige "lo armo yo",
  el jugador cambia selecciones de lugar en los grupos (o en los cruces de la primera ronda)
  antes de guardar la copa (`drawSlots`, `setSlots`, `randomSlots` de `src/cup/cup.js`).
- `src/scenes/LeagueScene.js` — tablas de las dos zonas, resultados, playoffs, próximo partido y campeón.
- `src/scenes/CupScene.js` — copa: grupos, llaves, resultados, próximo partido y campeón.
  Lo que cambia entre copas (lógica, guardado, nombre, bandera o camiseta) está en sus
  métodos de arriba; `ClubCupScene` los cambia para las copas de clubes.
- `src/scenes/ClubCupScene.js` — las dos copas de clubes (`data.kind`: `'lib'`, Copa
  Libertad, o `'sud'`, Copa Sudamérica), con la pantalla de `CupScene` y camisetas.
  Con `data.storage` es la copa del modo carrera (`inCareer`: vuelve a `Career` y no se abandona).
- `src/career/career.js` — modo carrera (con clubes de cualquier liga: `clubLeague`, división
  `'W'`, copas de su continente con `seasonCupKind` / `nextCupKind`; las de Europa se
  guardan con `tournament.js` en `CAREER_CUP` y se abren en `TournamentScene` con `storage`):
  temporadas (liga del club en `LEAGUE_KEYS.career`,
  copa en `CAREER_CUP`), la otra división simulada (`simulateSeason` de `league.js`),
  ascensos, descensos, clasificación a copas (`combinedStandings`), objetivo de la directiva
  y prestigio, despido (`firedAfter` objetivos fallados seguidos), ofertas de otros clubes
  (`makeOffers`, según el prestigio) y récords (`records`, armados con los partidos de la
  liga y la copa al terminar cada una). Números en `CAREER` de `src/config.js`.
  Cada `CAREER.worldCup.every` temporadas, el Mundial (`worldCupNations` según el prestigio,
  `startWorldCup`, copa de selecciones guardada en `WORLD_CUP`; `NationSelectScene` con
  `purpose: 'career'` y `CupScene` con `data.storage`). `careerNews` arma la tapa del diario
  que `LeagueScene` muestra una vez por fecha (`newsSeen`).
- Clásicos: `isClassicMatch` (`league.js`) marca el partido (`data.match.classic`) y
  `GameScene.classicIntro` pone el cartel; la cuenta regresiva espera (`classicWait`) y la
  hinchada usa `CLASSIC_CROWD` de `src/config.js`. Se guarda en
  `tejo-futbol-carrera-v1`, aparte de todo lo demás. `syncCareer` avanza la carrera cuando
  terminan su liga o su copa.
- `src/career/calendar.js` — el calendario de la carrera: la liga (domingos) y la copa
  (miércoles) se juegan al mismo tiempo, en fechas reales (`CAREER.calendar`). Cada
  competencia tiene sus lugares en orden (fechas, rondas, ida y vuelta) con una fecha fija, y
  `nextCompetition` dice cuál va. Solo lee; la carrera la mueve `career.js`: `careerTurn` (a
  cuál le toca), `careerNext` (la pantalla donde sigue) y `syncCareer` (simula lo que el
  usuario no juega y cierra la temporada cuando terminan las dos). Si no es su turno
  (`this.waiting`), `LeagueScene` y `CupScene` muestran "SEGUIR CON LA COPA / LA LIGA". Las
  carreras guardadas de antes suman su copa en lo que queda de la temporada (`addCalendar`).
- `src/scenes/CalendarScene.js` — la pantalla del calendario: un mes por vez y, abajo, el
  partido elegido. Lo que comparte con `CareerScene` está en `src/career/tiles.js`.
- `src/scenes/CareerScene.js` — la pantalla de la carrera: club, temporada, objetivo,
  prestigio, el próximo partido con la liga y la copa abajo (o el resumen de la temporada),
  títulos y botones. Todo va en tarjetas con íconos (`tile`, `badge`, `icon`). La liga y la
  copa se juegan en `LeagueScene` y `ClubCupScene` con la `storage` de la carrera: ahí el
  botón de volver va a `Career`, no se puede abandonar y al terminar el botón dice "CONTINUAR
  LA CARRERA".
- `src/cup/nations.js` — las 48 selecciones (colores, fuerza, confederación, Mundiales).
  `RETIRED` son las que salieron de las 48: no se ofrecen ni entran al Mundial, pero siguen en
  `NATION_BY_ID` por las partidas guardadas y las banderas de las ligas. No borrarlas.
- `src/cup/flags.js` — banderas de las 48 con el estilo del juego (`flagTexture`). La bandera
  en sí es la real: `src/cup/flagImages.js` carga al arrancar los SVG del paquete
  `flag-icons` (licencia MIT) y `flags.js` los recorta a 3:2; sus dibujos a mano quedan solo
  por si un archivo no carga.
- `src/cup/cup.js` — copa: sorteo de grupos, mejores terceros, llaves, simulación
  (penales), guardado en localStorage.
- `src/cup/clubs.js` — los clubes extranjeros de las copas de clubes (sigla, ciudad, país,
  colores, fuerza) y quién entra en cada fase; también los argentinos de cada copa.
  `cupClubs(kind)` son todos los de una copa: los únicos que ofrece `TeamSelectScene` para
  esa copa, con una pestaña por país (`COUNTRIES`).
- `src/cup/clubCup.js` — copas de clubes: fase previa (solo la Libertad), 8 grupos de 4
  a ida y vuelta, octavos a final; las llaves (también las previas) son de ida y vuelta
  (`legs: 2`, cada partido en `l1` / `l2`, `ag` / `bg` es el global) salvo la final, y
  `GameScene` recibe `match.aggregate` en la vuelta para el gol de oro; cada una se guarda en su clave (`CLUB_CUP_KEYS`). Se
  juega con uno de los clubes de la copa; si el suyo arranca en la fase previa, la juega. Los
  clubes extranjeros están en `TEAM_BY_ID`. **Sin nombres reales de torneos**: "Copa Libertad" y "Copa Sudamérica".
- `src/cup/hosts.js` — quién es local en las eliminatorias: `hostBest(cruces, orden)` pone al
  mejor ubicado en `a` (el local, o el que define en su cancha) e `isNeutral` dice si es una final.
  El orden sale de `hostOrder` en `league.js`, `clubCup.js` y `tournament.js`. El partido
  lleva `match.ground` ('user', 'rival' o 'neutral') y con eso `matchCrowd` (`src/art.js`,
  `CROWD_SHIRTS` en `src/config.js`) pinta la tribuna con los colores del local o de los dos.
- `src/cup/tournament.js` — las copas de Europa (`'ucl'` Copa de Campeones, `'uel'` Copa
  Europa: fase liga de 36 a 8 fechas, playoff y llaves; los clubes salen de `euroCupClubs`,
  con los lugares de `spots` en `WORLD_RULES` y `EURO_CUP` de `src/config.js`) y la copa
  personalizada (`'custom'`: grupos, eliminación o liga, con clubes o selecciones). Se
  guardan en `TOURNAMENT_KEYS`. Los clubes del resto de Europa están en
  `src/league/worldTeams.js` (`EURO_REST_BY_COUNTRY`, bandera en `EURO_NATION`).
- `src/scenes/TournamentScene.js` — la pantalla de esas copas: la de `CupScene` más la
  tabla de la fase liga (en páginas de 18). Si el usuario no juega una ronda (top 8 en el
  playoff), el botón dice SEGUIR y la juega sin él (`simulateRound`).
- `src/scenes/CustomCupScene.js` — arma la copa personalizada: el panel de "antes de
  jugar" (`SetupPanel` con `title` y `playLabel`) con el formato y una grilla para elegir
  los equipos (el primero es el del usuario; AL AZAR completa).
- Partidos de torneo: `GameScene` recibe `data.match` con `record(userGoals, rivalGoals)`
  y `back` (a dónde vuelve), así sirve igual para la liga y la copa; `knockout: true`
  activa el gol de oro.
- `src/league/teams.js` — los 30 equipos de Primera: sigla, ciudad, colores (titular y
  suplente), fuerza, choque de camisetas y `CLASSICS` (los clásicos, en zonas opuestas).
  **No se usan nombres reales de clubes ni de torneos** (marcas registradas; la Play Store no
  los acepta). `TEAM_BY_ID` tiene todos los clubes: Primera, B y los propios del editor.
  Camiseta del jugador: en `TeamSelectScene`, la grande es la que usa (también la del rival) y tocando la chica (o C)
  cambia entre titular y suplente; se guarda por club (`kitChoice` / `setKitChoice`,
  `tejo-futbol-camisetas`) y vale solo en los amistosos. En ligas, copas y carrera
  (`matchKits(local, visitante)`) van titular contra titular, y el visitante de suplente solo si
  se parecen (`kitDistance` menor que `KIT_CLASH` de `src/config.js`). `pickKits(local, visitante, user)` con
  `user` ('home' / 'away', cuál es el club del jugador) le da su camiseta elegida; el rival usa la
  titular, o la suplente si se parece (contra el mismo club, siempre la contraria).
- `src/league/teamsB.js` — los 36 de la B Nacional (`B_TEAMS`) y sus clásicos (`B_CLASSICS`).
- `src/league/worldTeams.js` — las ligas de otros países (`WORLD_LEAGUES`: id, selección
  de la bandera y clubes) y sus clubes nuevos (`WORLD_CLUBS`; las de Sudamérica también usan
  los de `src/cup/clubs.js`). En `league.js` son el formato `'world'` (`league.country`), con el sistema
  de cada país (`WORLD_RULES` de `src/config.js`): sus torneos en `league.phases`,
  `advanceWorld` pasa de uno a otro y arma los cuadrangulares o las finales
  (`league.rounds`); guardadas en `worldLeagueKey(id)`; `purposeFor(storage)` dice qué
  selector abre cada liga. En el menú, la página LIGA es una lista (`PAGES.leagues.list`) de filas grandes que se desliza con el dedo o la rueda (`makeListScroll`, `scrollList`; un recorte del fondo tapa las filas bajo el título).
- `src/league/clubEdits.js` — lo que cambia el editor (sigla, nombre, camisetas) y los clubes
  propios (`CUSTOM_CLUBS`), en localStorage (`tejo-futbol-editor-v1`); se aplica al arrancar.
- `src/scenes/EditorScene.js` — el editor: todos los clubes (Primera, B, las ligas de otros países y
  Mis clubes, de `allClubGroups` en `src/league/clubGroups.js`, elegidos con `groupStepper`
  de `src/ui.js`: bandera y nombre entre dos flechas), cuatro filas
  (sigla, nombre, y una por camiseta con su diseño y sus dos colores; los textos se escriben
  en un cuadro HTML que en el celu abre el teclado, los colores se eligen en una paleta de
  cuadraditos) y botones para crear, restaurar y borrar clubes.
- `src/league/league.js` — las dos ligas (`league.format`): Primera (dos zonas de 15 + 2
  interzonales, 16 fechas, playoffs desde octavos) y B Nacional (`'b'`: dos zonas de 18 a dos
  ruedas + fecha de clásicos, 35 fechas; final por el primer ascenso, reducido por el
  segundo y descensos). Sorteo, fixture, simulación (también del partido propio,
  `simulateUserMatch`), tablas, guardado y bots por fuerza. Cada liga se guarda en su clave
  (`LEAGUE_KEYS`, `league.storage`); `LeagueScene` recibe cuál en `data.storage`.
  `loadLeague` completa los campos que les faltan a las partidas viejas: **una versión nueva
  nunca tiene que dejar inservible una partida guardada** (agregar campos con valor por
  defecto, no cambiar claves ni ids de clubes).
  El link `?trailer=<id del equipo>[&dificultad=<nivel>]` (`src/main.js`, `trailerLeague`)
  reemplaza la liga guardada por una con las 16 fechas jugadas y ese equipo clasificado,
  para grabar los playoffs sin jugar las zonas.
- `src/saves.js` — al abrir el juego copia todo lo guardado (`tejo-futbol-*`) a
  `tejo-futbol-respaldo-1` (y la copia anterior a `-2`); `restoreBackup()` lo recupera.
- `src/native.js` — solo en la app de Android: barra de notificaciones oculta, botón "atrás"
  como Esc (en el menú principal cierra la app) y pausa al salir de la app.
- `src/bracketView.js` — dibujo compartido del cuadro de playoffs y de la lista de partidos.
- `src/game/Bot.js` — inteligencia del bot (muy fácil, fácil, medio, difícil; valores en `BOT_LEVELS`).
- `src/game/juice.js` — efectos: ojitos, red que se mueve, tribuna que salta, textos
  flotantes y detección de tiros al arco. La tribuna son imágenes de la hoja `fans` (`art.js`) en una
  capa que solo se muestra en el festejo: no dibujarla con `Graphics`, cuesta 20 ms por cuadro.
- `src/game/FirstMatch.js` — la mano que enseña los controles antes del primer partido en el
  celular (joystick, PATEAR, DASH; `TUTORIAL` en `src/config.js`, dibujo `handTexture` en `art.js`).
  El partido está en `state: 'tutorial'` y arranca con `openMatch()` al terminar o con SALTAR. Se
  muestra una sola vez (`tejo-futbol-primer-partido`); para verla de nuevo, borrar esa clave.
- `src/game/Brush.js` — dibuja lo que cambia en cada cuadro del partido (ojos, aros, sombras,
  partículas, controles táctiles) con imágenes ya hechas; se usa como un `Graphics`. **No usar
  `Graphics` en el partido para cosas que se redibujan en cada cuadro** (recalcula cada círculo
  punto por punto y baja los FPS); lo que no cambia se pasa a imagen con `bake()` de
  `src/ui.js`. Tampoco llamar a `setText` / `setColor` en cada cuadro: solo si cambió.
- `src/game/Particles.js` — partículas livianas (polvo, pasto, fuego) dibujadas con un Brush.
- `src/game/Replay.js` — graba los últimos segundos para la repetición del gol.
- `src/game/Hazards.js` — power-ups opcionales (hielo, jabón, arco gigante, hongo y poción):
  aparición, choque con la pelota (se los lleva `ball.lastTouch`, el último que la tocó),
  tiro al rival (el hongo vuelve al dueño) y efectos. El tamaño de cada jugador vive en
  `p.size` / `p.r` (radio actual): usar `p.r` y no `PLAYER_R` en choques del jugador.
  `kitTexture(scene, kit, número, radio)` dibuja la camiseta: en la cancha con `PLAYER_R`; en
  menús, tablas y marcador con `KIT_MENU_R` (el tamaño para el que están armadas esas
  pantallas), así agrandar a los jugadores no desarma ningún menú.
- `src/kitImages.js` — camisetas dibujadas a mano: un PNG por camiseta en `public/kits/` (512 x 512,
  fondo transparente, el jugador redondo visto desde arriba con su contorno, brillo y
  sombreado, **sin número**). Se usan con `image: 'nombre-del-archivo'` en el kit
  (`src/league/teams.js`, por ejemplo RIV; en los clubes de las copas, cuarto dato de `kit()` en `src/cup/clubs.js`; en los de Europa, `DRAWN_KITS` de `src/league/worldTeams.js`, con archivos `<id>-titular` / `<id>-suplente`; en las selecciones, `DRAWN_KITS` de `src/cup/nations.js`, con `sel-<id>-titular` / `sel-<id>-suplente`); el `pattern` y los `colors` quedan de respaldo y
  para el choque de camisetas. Se cargan antes de arrancar el juego. El número de los menús lo
  escribe el juego encima (Lilita One con contorno y sombra, `KIT_NUMBER` en `src/config.js`).
  Si el editor cambia el diseño o un color de esa camiseta, deja de usar el dibujo; RESTAURAR
  lo devuelve.
  **No usar diseños copiados de camisetas reales** (ni hechos con IA a partir de una foto): los
  colores y la idea pueden parecerse, las figuras tienen que ser propias.
  Las camisetas se dibujan derechas (mirando hacia arriba de la cancha); en el partido giran
  con los ojitos, hacia la pelota (`renderFrame`), así el cuello queda siempre donde miran.
- `src/kitArt.js` — las camisetas sin PNG propio las pinta el juego con el mismo estilo: la tela
  (`paintKit`: diseño, aro de `trim` y dibujo suave, `WEAVES`) y encima `public/kits/_luz.png`,
  el borde, la luz y la sombra sacados de las dibujadas a mano. `dressClubs()` (al arrancar)
  le da a cada club su dibujo, por turnos; los elegidos a mano están en `PICKED`.
- `src/gamepads.js` — joystick (Gamepad API); `padMenu()` lo conecta a los menús.
- `src/mobile.js` — versión celular: `MOBILE` (pantalla táctil, o `?celular` / `?pc` en el
  link), `vibrate()` y ajustes de la página.
  `SCREEN_H` es el alto del juego: en celular, el de la forma de la pantalla (más de
  1120), así no quedan bandas. Las pantallas principales (selectores, carrera, liga, copas,
  editor, opciones y el panel "antes de jugar") pasan cada y por `tallY` de `src/mobile.js`
  (y los altos por `STRETCH`, lo que se agranda por `GROW`): así ocupan todo el alto del celu;
  en la PC no cambia nada. Cada pantalla centra lo armado para 820 x 1120
  (`centerOnTallScreen`, que ya llama `wipeIn`) y dibuja el fondo con `menuBackground()`
  de `src/ui.js`, que lo estira a toda la pantalla. Los fondos oscuros de los carteles
  van de `-GAME_H` a `GAME_H * 3` para tapar todo.
  En celular, `GameScene.layoutMobile()` cambia el tamaño del juego a la forma de la
  pantalla mientras dura el partido (y lo devuelve a 820 x 1120 al salir): barra del
  marcador arriba (`makeMobileHud`), la cancha en la cámara principal (más cerca: muestra
  `MOBILE_LAYOUT.viewW` del ancho y sigue a la pelota sin pasarse del borde, `clampToPitch`) y la franja de
  `src/game/TouchControls.js` (joystick y los botones DASH y PATEAR en diagonal) abajo. La cámara de UI
  queda corrida para que lo armado para 820 x 1120 caiga sobre la cancha: en pantalla,
  y = y de UI - `uiCam.scrollY`. Medidas en `MOBILE_LAYOUT` de `src/config.js`.
  El joystick es fijo (no se mueve de lugar) y PATEAR tiene que entrar entero en `minBand`.
  Las ventanas ocupan casi todo el ancho del celu (`MOBILE_LAYOUT.panelW`): en los menús con
  `growWindow` y las de "¿seguro?" con `confirmWindow` (`src/ui.js`); en el partido (pausa y
  fin) con `GameScene.growPanel`. Una ventana nueva tiene que usar alguna de esas.
  `GameScene` ya tiene un método `touch()` (la pelota tocó algo): los controles táctiles
  son `this.touchPad`.
- `GameScene` usa dos cámaras: la principal (zoom/seguimiento) y una de UI fija. Todo
  objeto nuevo va al mundo salvo que se cree dentro de `this.asUI(() => ...)`.
- Cambios de pantalla: usar `goTo(scene, key, data)` de `src/ui.js` y llamar
  `wipeIn(this)` al principio de cada `create()`.

## Convenciones
- Código y nombres en inglés; documentación en español. Los textos que ve el jugador van
  en `src/lang/` (los tres idiomas) y en Traducila, y se usan con `t()`, nunca sueltos en
  el código.
- Los títulos y botones van en Lilita One (`FONTS.title`), siempre en MAYÚSCULAS; los textos chicos,
  en Rubik.
- Los números del juego van en `src/config.js`, no sueltos en el código.
- La física de la pelota es propia (no usa Arcade Physics) y se calcula en sub-pasos
  para que la pelota nunca atraviese paredes ni jugadores. Mantener eso al cambiarla.
- Después de cada cambio: correr `npm run build` y probar el juego con `npm run dev`.
- Al terminar un paso del plan, marcarlo como hecho en `docs/plan.md`.
