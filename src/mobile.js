// Phone and tablet version. It's decided once, when the game opens: touch screens (where
// the finger is the main pointer) get the match laid out for a phone held upright, with
// on-screen controls; PCs, laptops with a touch screen included, keep the normal version.
// ?celular forces the phone version (to try it from a PC) and ?pc the normal one.
import { t } from './i18n.js';
import { GAME_W, GAME_H } from './config.js';

const params = new URLSearchParams(window.location.search);
export const MOBILE = params.has('celular')
  || (!params.has('pc') && window.matchMedia('(pointer: coarse)').matches);

// Height of the game: on a phone the canvas takes the shape of the screen (taller than the
// usual 820 x 1120), so there are no bands above and below. Menus centre their usual layout
// on it (centerOnTallScreen in ui.js) and stretch their background to cover it all.
export const SCREEN_H = MOBILE
  ? Math.max(GAME_H, Math.round((GAME_W * window.innerHeight) / window.innerWidth))
  : GAME_H;

// Screens laid out for 820 x 1120 spread over a taller phone screen with tallY: a y of the
// usual layout goes to the same place proportionally on the phone (0 → top of the screen,
// 1120 → bottom), so nothing is left empty above and below and things get more room between
// them. Heights and gaps are multiplied by STRETCH; GROW is how much bigger kits, buttons and
// rows can get (the width is still 820). On a PC both are 1 and tallY changes nothing.
export const STRETCH = SCREEN_H / GAME_H;
export const GROW = Math.min(STRETCH, 1.3);
export const tallY = (y) => GAME_H / 2 + (y - GAME_H / 2) * STRETCH;

// Joystick on the right and kick button on the left (chosen in the options).
const INVERT_KEY = 'tejo-futbol-controles-invertidos';
let inverted = loadInverted();

function loadInverted() {
  try {
    return localStorage.getItem(INVERT_KEY) === '1';
  } catch {
    return false;
  }
}

export function touchInverted() {
  return inverted;
}

export function setTouchInverted(value) {
  inverted = value;
  try {
    localStorage.setItem(INVERT_KEY, value ? '1' : '0');
  } catch {
    // Private mode: back to the usual side next time.
  }
}

// A short buzz on phones that can (not iPhones).
export function vibrate(ms) {
  if (MOBILE) navigator.vibrate?.(ms);
}

// Page tweaks for phones: no pinch zoom, scrolling or text selection, and a notice asking
// to turn the phone upright when it's held sideways.
export function setupMobilePage() {
  if (!MOBILE) return;
  document.querySelector('meta[name=viewport]')?.setAttribute(
    'content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover',
  );
  const style = document.createElement('style');
  style.textContent = `
    html, body, #game { height: 100dvh; touch-action: none; user-select: none; -webkit-user-select: none; }
    #rotate { display: none; position: fixed; inset: 0; z-index: 10; align-items: center; justify-content: center;
      text-align: center; padding: 24px; background: #1d1240; color: #ffd23f; font: 22px Bungee, sans-serif; }
    @media (orientation: landscape) and (pointer: coarse) { #rotate { display: flex; } }
  `;
  document.head.appendChild(style);
  const notice = document.createElement('div');
  notice.id = 'rotate';
  notice.textContent = t('mobile.rotate');
  document.body.appendChild(notice);
  document.addEventListener('contextmenu', (event) => event.preventDefault());
}
