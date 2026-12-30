import * as Phaser from 'phaser';
// The fonts travel with the game (no request to Google Fonts): it works offline in the app.
import '@fontsource/rubik/700.css';
import '@fontsource/rubik/900.css';
import '@fontsource/lilita-one/400.css';
import { GAME_W, BOT_LEVELS } from './config.js';
import { TEAM_BY_ID } from './league/teams.js';
import { trailerLeague } from './league/league.js';
import { setupMobilePage, SCREEN_H } from './mobile.js';
import { backupSaves } from './saves.js';
import { applyClubEdits } from './league/clubEdits.js';
import { loadTranslations } from './i18n.js';
import { setupNativeApp } from './native.js';
import StudioScene from './scenes/StudioScene.js';
import MenuScene from './scenes/MenuScene.js';
import GameScene from './scenes/GameScene.js';
import TeamSelectScene from './scenes/TeamSelectScene.js';
import LeagueScene from './scenes/LeagueScene.js';
import OptionsScene from './scenes/OptionsScene.js';
import SoundScene from './scenes/SoundScene.js';
import CupScene from './scenes/CupScene.js';
import ClubCupScene from './scenes/ClubCupScene.js';
import TournamentScene from './scenes/TournamentScene.js';
import CustomCupScene from './scenes/CustomCupScene.js';
import CareerScene from './scenes/CareerScene.js';
import CalendarScene from './scenes/CalendarScene.js';
import NationSelectScene from './scenes/NationSelectScene.js';
import CupDrawScene from './scenes/CupDrawScene.js';
import EditorScene from './scenes/EditorScene.js';
import { loadFlagImages } from './cup/flagImages.js';
import { loadKitImages } from './kitImages.js';
import { loadCupImages } from './cupImages.js';
import { dressClubs } from './kitArt.js';

// Phaser draws text and textures onto canvases, so the web fonts must be ready first.
// If they can't load (offline), start anyway with the fallback fonts.
async function loadFonts() {
  const fonts = Promise.all([
    document.fonts.load('700 20px "Rubik"'),
    document.fonts.load('900 20px "Rubik"'),
    document.fonts.load('40px "Lilita One"'),
  ]);
  const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
  await Promise.race([fonts, timeout]).catch(() => {});
}

// ?trailer=<team id>[&dificultad=<level>] replaces this browser's saved league with one
// about to start the playoffs, for recording them. The link is then cleaned up so that
// reloading the page doesn't start it over.
function applyTrailerLink() {
  const params = new URLSearchParams(window.location.search);
  const team = params.get('trailer');
  if (!TEAM_BY_ID[team]) return;
  const level = params.get('dificultad');
  trailerLeague(team, BOT_LEVELS[level] ? level : undefined);
  window.history.replaceState(null, '', window.location.pathname);
}

// A copy of every save before anything else runs (see src/saves.js).
backupSaves();
// The editor's club names and colours (and the clubs created there).
dressClubs();
applyClubEdits();
applyTrailerLink();
setupMobilePage();
Promise.all([loadFonts(), loadTranslations(), loadFlagImages(), loadKitImages(), loadCupImages()]).then(startGame);

function startGame() {
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W,
    height: SCREEN_H,
    backgroundColor: '#16181d',
    scale: {
      mode: Phaser.Scale.FIT,
      autoCenter: Phaser.Scale.CENTER_BOTH,
    },
    // The first one is the one that opens. The options and sound panels go last so they're drawn over whichever screen opened
    // them (the sound panel can open from the options one).
    scene: [StudioScene, MenuScene, GameScene, TeamSelectScene, LeagueScene, CupScene, ClubCupScene, TournamentScene, CustomCupScene, CareerScene, CalendarScene, NationSelectScene, CupDrawScene, EditorScene, OptionsScene, SoundScene],
  });

  // Handy for poking at the game from the browser console while developing.
  if (import.meta.env.DEV) window.game = game;
  setupNativeApp(game);
}
