# Tejo Fútbol en Google Play

Cómo pasar el juego a una app de Android y subirlo a la Play Store. El juego va **adentro
de la app** (con [Capacitor](https://capacitorjs.com)): anda sin internet, con las fuentes y
los audios incluidos. La carpeta `android/` es el proyecto de Android que se abre con
Android Studio.

## Lo que ya está hecho en el código

- `capacitor.config.json`: nombre (**Tejo Fútbol**) e id de la app
  (`com.lagartijastudio.tejofutbol`; **una vez publicada no se puede cambiar**).
- `android/`: proyecto de Android, con la pantalla bloqueada en vertical.
- `src/native.js`: en la app se oculta la barra de notificaciones, el botón "atrás" del
  celular hace lo mismo que Esc (y en el menú principal cierra la app), y si salís de la app
  en medio de un partido se pone en pausa.
- Ícono y pantalla de carga: se generan desde `assets/` (ver más abajo).
- Fuentes dentro del juego (`@fontsource`), sin pedirlas a Google Fonts.
- Sin nombres reales de clubes (siglas y ciudad) ni de torneos.
- Política de privacidad: `public/privacidad.html`. Queda en
  `https://tejo-futbol.vercel.app/privacidad.html` cuando se publique la web. **Antes hay que
  completar el correo de contacto** donde dice `[CORREO DE CONTACTO]`.
- Para la ficha de la tienda: `assets/play-store/icono-512.png` (ícono) y
  `assets/play-store/destacada-1024x500.png` (gráfico destacado).

## Lo que hace falta en tu compu (una sola vez)

1. **Android Studio** (gratis): https://developer.android.com/studio. Trae todo lo necesario
   (el kit de Android y Java).
2. **Cuenta de desarrollador de Google Play**: https://play.google.com/console. Cuesta
   25 dólares, una sola vez, y pide verificar la identidad.

## Generar la app

**APK de prueba sin Android Studio** (para pasarlo al celu e instalarlo a mano). Hace falta
Java 21 y el kit de Android (en esta compu: `%LOCALAPPDATA%\Programs\java\jdk-21...` y
`%LOCALAPPDATA%\Android\Sdk`, con `android/local.properties` apuntando al kit):

```
npm run android
cd android
gradlew.bat assembleDebug
```

El APK queda en `android/app/build/outputs/apk/debug/app-debug.apk`. Para instalarlo, el
celu tiene que permitir "instalar apps de fuentes desconocidas". Es una versión de prueba
(firmada con la clave de depuración): para la tienda se usa el `.aab` firmado de abajo.

**Con Android Studio:**

```
npm run android
```

Arma el juego (`npm run build`) y lo copia a `android/`. Después:

```
npm run android:open
```

Abre el proyecto en Android Studio. Para probarlo en tu celular: activá la "depuración USB"
en el celular, conectalo y apretá ▶ (Run).

Para subirlo a la tienda: **Build → Generate Signed App Bundle → Android App Bundle**. La
primera vez te pide crear una **clave de firma** (un archivo `.jks` y dos contraseñas).
**Guardala bien y no la subas a GitHub**: sin ella no se pueden publicar actualizaciones
(con "Firma de apps de Play", que Google ofrece al subir la primera versión, Google guarda la
clave de la tienda y vos solo la de subida). El resultado es un archivo `.aab`.

Cada versión nueva que subas tiene que tener un número más alto en
`android/app/build.gradle` (`versionCode 1` → `2` → `3`...; `versionName` es el que ve la gente).

## Cambiar el ícono o la pantalla de carga

Reemplazá las imágenes de `assets/` (`icon-only.png`, `icon-foreground.png`,
`icon-background.png` de 1024×1024 y `splash.png`, `splash-dark.png` de 2732×2732) y corré:

```
npx capacitor-assets generate --android --iconBackgroundColor "#2b1a63" --splashBackgroundColor "#2b1a63"
```

## La Play Console, paso a paso

1. **Crear la app**: nombre "Tejo Fútbol", idioma español (Latinoamérica), juego, gratis.
2. **Prueba cerrada primero**: las cuentas personales nuevas tienen que hacer una prueba
   cerrada con **al menos 12 personas durante 14 días** antes de poder publicar para todos.
   Se suben los `.aab` a "Prueba cerrada" y se invita a los testers por mail.
3. **Ficha de la tienda**:
   - Descripción corta (80 letras): *Fútbol 1 vs 1 en cancha vertical: liga, B Nacional,
     copa de selecciones y editor de clubes.*
   - Descripción larga: contá los modos (partido contra la compu o contra un amigo, liga de
     30 clubes con playoffs, B Nacional con ascensos, copa de 48 selecciones, power-ups,
     editor de clubes y club propio) y que se juega con el dedo o con joystick.
   - Ícono 512×512 y gráfico destacado 1024×500 (en `assets/play-store/`).
   - Al menos 2 capturas del celular (sacalas jugando en tu celu).
4. **Clasificación del contenido** (cuestionario): juego de deportes, sin violencia, sin
   contenido sexual, sin lenguaje fuerte, sin compras ni apuestas, sin chat entre jugadores.
5. **Público objetivo**: si elegís que incluye menores de 13, se aplican las reglas de
   "Familias"; el juego las cumple (no junta datos, no tiene publicidad), pero la revisión es
   más estricta. Lo más simple es "13 años o más".
6. **Seguridad de los datos**: el juego **no recopila ni comparte datos**. Todo se guarda en
   el celular y el pedido de traducciones no lleva datos del jugador.
7. **Política de privacidad**: `https://tejo-futbol.vercel.app/privacidad.html`.
8. **Anuncios**: no tiene.

## Antes de publicar, revisar sí o sí

- **La música y los cantos** (`public/audio/`): Google da de baja apps con música que no es
  propia o sin licencia. Hay que confirmar que cada canción y grabación es de ustedes, tiene
  licencia libre o tienen permiso. Si no, hay que reemplazarlas.
  - Ya resuelto: `grito-gol.wav`, recorte de "Efx gol.wav" de audiosmedia
    (https://freesound.org/s/182799/), Creative Commons 0.
  - `fondo-5.wav`, recorte (0:50 a 1:03) de "Porra de futbol" de Soonus
    (https://freesound.org/s/388336/), CC BY 4.0: hay que nombrar al autor, está en CRÉDITOS
    (`SOUND_CREDITS` en `src/config.js`). Es la hinchada de las Chivas: escuchar que no nombre al
    club ni cante sobre un tema conocido.
  - `fondo-6.mp3`, recorte (3:15 a 4:20) de "football_fans.WAV" de zeerat
    (https://freesound.org/s/680579/), Creative Commons 0.
  - `fondo-7` a `fondo-10.mp3`, recortes (0:00 a 1:30, 4:33 a 6:26, 7:45 a 8:25 y 10:00 a 11:00) de
    "Drums and marches in Buenos Aires during Day of Remembrance" de branlory
    (https://freesound.org/s/385847/), CC BY 4.0, en CRÉDITOS. Es la marcha del 24 de marzo de 2017:
    escuchar que no queden consignas, y decidir si está bien usarla en un juego.
  - Falta reemplazar (bajados de YouTube con noTube): `fondo-4` (goles con power-up), `campeon`,
    `cancion-boc`, `cancion-ind`, `canto-inicio`, `canto-perdiendo-4`. Sin origen conocido:
    `cancion-riv`, `cancion-rac`, `canto-perdiendo-2`, `uuuh`. `musica-menu` es de Suno: vale solo
    si se hizo con el plan pago.
- **Los colores de las camisetas** se parecen a los de los clubes reales; con siglas y sin
  escudos el riesgo es bajo, pero si algún club reclama, se cambian desde `src/league/`.
- **El correo de contacto** en la política de privacidad.
- **Los textos nuevos** también tienen que cargarse en el panel de Traducila (ver
  `AGENTS.md`); mientras no estén, el juego usa los de `src/lang/`.
