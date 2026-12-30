// Shared cartoon UI pieces: chunky outlined text, buttons, the plate of the titles and
// the striped wipe used between screens.
import { COLORS, PALETTE, FONTS, GAME_W, GAME_H, BOT_LEVELS, CREATORS, SOUND_CREDITS, STUDIO_LOGO, MOBILE_LAYOUT, PLATE, BUTTON_FONT } from './config.js';
import { t, botLevelName } from './i18n.js';
import { addSky } from './menuLife.js';
import { startLoop, stopLoop } from './music.js';
import { unlockAudio, sfx, isMuted, toggleMute, onVolumeChange } from './sound.js';
import { MOBILE, vibrate, tallY, SCREEN_H, GROW } from './mobile.js';

// A short squish when something is tapped, so the finger feels it (and a tiny buzz on
// phones). setTimeout instead of a tween: tweens are stopped on the pause screen.
const PRESS = { scale: 0.93, ms: 150, buzz: 12 };
export function pressFeedback(container, scale = 1, onEnd = null) {
  container.setScale(scale * PRESS.scale);
  vibrate(PRESS.buzz);
  setTimeout(() => {
    if (!container.scene) return; // the screen changed meanwhile
    container.setScale(scale);
    onEnd?.();
  }, PRESS.ms);
}

// The keyboard / joystick focus is shown in yellow on a PC. On a phone there's no focus to
// show (a tap would leave the button looking selected): buttons only light up while
// they're being pressed, except the main one of a screen (setPrimary).
export const SHOW_FOCUS = !MOBILE;
// The colour of the main icon button of a window. On a PC the lime is for the focus.
export const MAIN_COLOR = SHOW_FOCUS ? COLORS.green : COLORS.yellow;
// Lights up the main button of a screen on a phone. On a PC the focus does it.
export const markMain = (btn) => {
  if (!SHOW_FOCUS) btn.setPrimary(true);
  return btn;
};
// The lines that explain the keys and joystick buttons ("↑ ↓ elegir · Enter / A ...") make
// no sense on a touch screen: on a phone they're hidden.
export const SHOW_KEY_HINTS = !MOBILE;

// Menu screens share one music loop that keeps going between them. After winning a league
// or a cup, its screen plays the champion song instead (champion: true); any other menu
// screen goes back to the menu music. Browsers only allow audio after a key press or
// click, so it's retried on the first one.
export function playMenuMusic(scene, { champion = false } = {}) {
  const name = champion ? 'champion' : 'menu';
  stopLoop(champion ? 'menu' : 'champion');
  startLoop(name);
  const retry = () => {
    unlockAudio();
    startLoop(name);
  };
  scene.input.on('pointerdown', retry);
  scene.input.keyboard.on('keydown', retry);
}

// ---------- screen transitions ----------

const WIPE_SKEW = 260;
const WIPE_SPAN = GAME_W + WIPE_SKEW * 2;
const WIPE_COLORS = [COLORS.purple, COLORS.yellow, COLORS.ink, COLORS.pink, COLORS.purpleDark];

function makeWipe(scene) {
  const g = scene.add.graphics();
  const h = scene.scale.height; // taller than GAME_H during a match on a phone
  const stripe = 90;
  for (let i = 0, x = -WIPE_SKEW; x < GAME_W + WIPE_SKEW; i++, x += stripe) {
    g.fillStyle(WIPE_COLORS[i % WIPE_COLORS.length], 1);
    g.fillPoints([
      { x, y: 0 }, { x: x + stripe + 1, y: 0 },
      { x: x + stripe + 1 - WIPE_SKEW, y: h }, { x: x - WIPE_SKEW, y: h },
    ], true);
  }
  // Extra cover on the trailing side so no gap shows while it slides.
  g.fillStyle(COLORS.purple, 1);
  g.fillRect(-WIPE_SPAN, 0, WIPE_SPAN - WIPE_SKEW, h);
  const c = scene.add.container(0, (scene.uiCam ?? scene.cameras.main).scrollY, [g]).setDepth(1000);
  return c;
}

// Slides the stripes in, then starts the next scene (which slides them out with wipeIn).
// silent: without the sound of going back to the menu.
export function goTo(scene, key, data = {}, { silent = false } = {}) {
  if (scene.leaving) return;
  scene.leaving = true;
  if (key === 'Menu' && !silent) sfx.back(); // every way back to the menu sounds the same
  const make = () => makeWipe(scene);
  const wipe = scene.asUI ? scene.asUI(make) : make();
  wipe.x = -WIPE_SPAN + WIPE_SKEW;
  scene.tweens.add({
    targets: wipe, x: WIPE_SKEW, duration: 300, ease: 'Cubic.In',
    onComplete: () => {
      scene.registry.set('wipeIn', true);
      scene.scene.start(key, data);
    },
  });
}

// Call at the start of every scene's create().
export function wipeIn(scene) {
  scene.leaving = false;
  if (!scene.uiCam) centerOnTallScreen(scene);
  if (!scene.registry.get('wipeIn')) return;
  scene.registry.set('wipeIn', false);
  const make = () => makeWipe(scene);
  const wipe = scene.asUI ? scene.asUI(make) : make();
  wipe.x = WIPE_SKEW;
  scene.tweens.add({
    targets: wipe, x: GAME_W + WIPE_SPAN, duration: 380, ease: 'Cubic.Out',
    onComplete: () => wipe.destroy(),
  });
}

// On a phone the screen is taller than the usual 820 x 1120 layout (see SCREEN_H in
// mobile.js): this centres the layout on it. wipeIn() calls it for every screen.
export function centerOnTallScreen(scene) {
  const extra = scene.scale.height - GAME_H;
  if (extra > 0) scene.cameras.main.setScroll(0, -extra / 2);
}

// The stadium background of the menus, covering the whole screen (on a phone it's scaled
// up to the screen's height, losing a bit of the sides), with an optional dark layer. The
// clouds move.
export function menuBackground(scene, shade = 0) {
  const top = scene.cameras.main.scrollY;
  const height = scene.scale.height;
  addSky(scene, top, height / GAME_H);
  scene.add.image(GAME_W / 2, top, 'menuBg').setOrigin(0.5, 0).setScale(height / GAME_H);
  if (shade) scene.add.rectangle(0, top, GAME_W, height, COLORS.ink, shade).setOrigin(0);
}

// Turns a Graphics that won't change any more into an image: a Graphics works out its
// curves again on every frame. halfW, halfH: how far the drawing goes from the Graphics'
// 0,0 on each side. key: the texture's name (the same drawing always uses the same one).
export function bake(scene, g, key, halfW, halfH) {
  const scale = 2; // drawn at double size, so it stays sharp if it grows
  if (!scene.textures.exists(key)) {
    // The same drawing, moved so that all of it falls inside the texture.
    const { x, y, commandBuffer } = g;
    g.commandBuffer = [];
    g.translateCanvas(halfW * scale, halfH * scale).scaleCanvas(scale, scale);
    g.commandBuffer.push(...commandBuffer);
    g.setPosition(0, 0).generateTexture(key, Math.ceil(halfW * 2 * scale), Math.ceil(halfH * 2 * scale));
    g.setPosition(x, y);
  }
  const image = scene.add.image(g.x, g.y, key).setScale(1 / scale).setDepth(g.depth);
  g.destroy();
  return image;
}

// A number for each drawing function (their names aren't kept in the final version).
const iconIds = new Map();
function iconId(drawIcon) {
  if (!iconIds.has(drawIcon)) iconIds.set(drawIcon, iconIds.size);
  return iconIds.get(drawIcon);
}

export function titleText(scene, x, y, text, size, color = PALETTE.titleFill) {
  return scene.add.text(x, y, text, {
    fontFamily: FONTS.title,
    fontSize: `${size}px`,
    color,
    align: 'center',
    stroke: PALETTE.ink,
    strokeThickness: Math.max(6, Math.round(size / 7)),
    shadow: { offsetX: 0, offsetY: Math.round(size / 12), color: PALETTE.ink, fill: true, stroke: true },
  }).setOrigin(0.5);
}

export function uiText(scene, x, y, text, size, color = PALETTE.white) {
  return scene.add.text(x, y, text, {
    fontFamily: FONTS.ui,
    fontStyle: '900',
    fontSize: `${size}px`,
    color,
    align: 'center',
    stroke: PALETTE.ink,
    strokeThickness: Math.max(3, Math.round(size / 5)),
  }).setOrigin(0.5);
}

// Big FIFA-style card background (dark purple with a diagonal light band), used by the
// team and nation pickers. rect: { x, y, w, h } (top-left corner and size).
export function sportsCard(scene, { x, y, w, h }) {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(x, y + 10, w, h, 30);
  g.fillStyle(COLORS.purpleDark, 1);
  g.fillRoundedRect(x, y, w, h, 30);
  g.fillStyle(COLORS.purple, 1);
  g.fillPoints([
    { x: x + w * 0.38, y }, { x: x + w * 0.78, y },
    { x: x + w * 0.52, y: y + h }, { x: x + w * 0.12, y: y + h },
  ], true);
  g.fillStyle(0xffffff, 0.12);
  g.fillRoundedRect(x + 14, y + 12, w - 28, 50, 20);
  g.lineStyle(6, COLORS.ink, 1);
  g.strokeRoundedRect(x, y, w, h, 30);
  return g;
}

// Round yellow "NIVEL" badge for the pickers. Returns { container, setLevel(n) }; the
// number pops in every time it changes.
export function levelBadge(scene, x, y) {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillCircle(3, 5, 52);
  g.fillStyle(COLORS.yellow, 1);
  g.fillCircle(0, 0, 52);
  g.lineStyle(5, COLORS.ink, 1);
  g.strokeCircle(0, 0, 52);
  const text = scene.add.text(0, -6, '', { fontFamily: FONTS.title, fontSize: '40px', color: PALETTE.ink }).setOrigin(0.5);
  const label = scene.add.text(0, 30, t('level.badge'), { fontFamily: FONTS.ui, fontStyle: '900', fontSize: '14px', color: PALETTE.ink }).setOrigin(0.5);
  const container = scene.add.container(x, y, [g, text, label]).setAngle(-8);
  const setLevel = (n) => {
    text.setText(String(n));
    scene.tweens.killTweensOf(container);
    container.setScale(0.6);
    scene.tweens.add({ targets: container, scale: 1, duration: 300, ease: 'Back.Out' });
  };
  return { container, setLevel };
}

// Bot difficulty id ('veryEasy', 'easy', 'medium', 'hard') as shown on screen: "MUY FÁCIL".
export function levelLabel(id) {
  return botLevelName(BOT_LEVELS[id] ? id : 'medium').toUpperCase();
}

// Strength (0..1) as the 55-97 "level" number and 1-5 stars the pickers show.
export function levelOf(strength) {
  return Math.round(55 + strength * 42);
}

export function starsOf(strength) {
  const stars = Math.max(1, Math.round(strength * 5));
  return '★'.repeat(stars) + '☆'.repeat(5 - stars);
}

// Chunky rounded button (purple, yellow when active). Returns { container, setActive }.
export function button(scene, x, y, w, h, label, onClick, fontSize = 26) {
  const bg = scene.add.graphics();
  const text = scene.add.text(0, 0, label, { fontFamily: FONTS.title, fontSize: `${Math.round(fontSize * BUTTON_FONT)}px` }).setOrigin(0.5);
  const container = scene.add.container(x, y, [bg, text]);
  const zone = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
  let focused = false;
  let primary = false;
  let pressed = false;
  let look = null; // whether the text was last drawn as active

  const draw = () => {
    const active = pressed || primary || (SHOW_FOCUS && focused);
    bg.clear();
    bg.fillStyle(COLORS.ink, 1);
    bg.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 16);
    bg.fillStyle(active ? COLORS.yellow : COLORS.purple, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
    bg.fillStyle(0xffffff, 0.25);
    bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, h * 0.32, 9);
    bg.lineStyle(5, COLORS.ink, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
    // Every change draws the whole text again: only when it's needed, and all at once.
    if (active === look) return;
    look = active;
    text.setStyle({ color: active ? PALETTE.ink : PALETTE.white, stroke: PALETTE.ink, strokeThickness: active ? 0 : 6 });
  };
  const setActive = (active) => {
    focused = active;
    draw();
  };
  const setPrimary = (on) => {
    primary = on;
    draw();
  };
  zone.on('pointerdown', (...args) => {
    pressed = true;
    draw();
    pressFeedback(container, container.scaleX, () => {
      pressed = false;
      draw();
    });
    onClick(...args);
  });
  draw();
  return { container, zone, setActive, setPrimary };
}

// ---------- small icons (drawn around the Graphics' 0,0, about 40 px wide) ----------

// Speaker with 2 waves (full), 1 wave (half) or a red cross (muted).
export function drawSpeakerIcon(g, level) {
  const speaker = [
    { x: -16, y: -6 }, { x: -8, y: -6 }, { x: 2, y: -15 },
    { x: 2, y: 15 }, { x: -8, y: 6 }, { x: -16, y: 6 },
  ];
  g.fillStyle(0xffffff, 1);
  g.fillPoints(speaker, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(speaker, true);

  if (level === 0) {
    for (const [w, color] of [[8, COLORS.ink], [4, COLORS.p2]]) {
      g.lineStyle(w, color, 1);
      g.lineBetween(7, -7, 19, 7);
      g.lineBetween(7, 7, 19, -7);
    }
    return;
  }
  const waves = level >= 1 ? 2 : 1;
  for (let i = 0; i < waves; i++) {
    for (const [w, color] of [[7, COLORS.ink], [3, 0xffffff]]) {
      g.lineStyle(w, color, 1);
      g.beginPath();
      g.arc(2, 0, 9 + i * 8, -0.85, 0.85);
      g.strokePath();
    }
  }
}

// Gamepad: body with two grips, a cross on the left and two buttons on the right.
export function drawGamepadIcon(g) {
  g.fillStyle(0xffffff, 1);
  g.lineStyle(3, COLORS.ink, 1);
  g.fillRoundedRect(-18, -9, 36, 18, 8);
  g.strokeRoundedRect(-18, -9, 36, 18, 8);
  for (const side of [-1, 1]) {
    g.fillCircle(side * 12, 7, 7);
    g.strokeCircle(side * 12, 7, 7);
  }
  g.fillRect(-14, -8, 28, 14); // hides the grip outlines inside the body
  g.fillStyle(COLORS.ink, 1);
  g.fillRect(-13, -2, 10, 3);
  g.fillRect(-9.5, -5.5, 3, 10);
  g.fillStyle(COLORS.p2, 1);
  g.fillCircle(8, -2, 2.6);
  g.fillStyle(COLORS.p1, 1);
  g.fillCircle(13, 2, 2.6);
}

// "Play" triangle.
export function drawPlayIcon(g) {
  const tri = [{ x: -9, y: -14 }, { x: 15, y: 0 }, { x: -9, y: 14 }];
  g.fillStyle(0xffffff, 1);
  g.fillPoints(tri, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(tri, true);
}

// Door with an arrow walking out of it.
export function drawExitIcon(g) {
  g.fillStyle(0xffffff, 1);
  g.lineStyle(3, COLORS.ink, 1);
  g.fillRoundedRect(-17, -16, 20, 32, 3);
  g.strokeRoundedRect(-17, -16, 20, 32, 3);
  g.fillStyle(COLORS.ink, 1);
  g.fillCircle(-2, 1, 2.2);
  const arrow = [
    { x: 0, y: -4 }, { x: 9, y: -4 }, { x: 9, y: -10 }, { x: 19, y: 0 },
    { x: 9, y: 10 }, { x: 9, y: 4 }, { x: 0, y: 4 },
  ];
  g.fillStyle(COLORS.yellow, 1);
  g.fillPoints(arrow, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(arrow, true);
}

// Globe (language): a circle with a meridian, the equator and two parallels.
export function drawGlobeIcon(g) {
  g.fillStyle(COLORS.cyan, 1);
  g.fillCircle(0, 0, 16);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokeEllipse(0, 0, 14, 32);
  g.lineBetween(-16, 0, 16, 0);
  g.lineBetween(-13, -8, 13, -8);
  g.lineBetween(-13, 8, 13, 8);
  g.strokeCircle(0, 0, 16);
}

// Star (credits).
export function drawStarIcon(g) {
  const points = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 8 : 18;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    points.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  g.fillStyle(COLORS.yellow, 1);
  g.fillPoints(points, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(points, true);
}

// Pause: two white bars.
export function drawPauseIcon(g) {
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(-12, -14, 9, 28, 3);
  g.fillRoundedRect(3, -14, 9, 28, 3);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokeRoundedRect(-12, -14, 9, 28, 3);
  g.strokeRoundedRect(3, -14, 9, 28, 3);
}

// Gear (options): a toothed wheel with a hole in the middle.
export function drawGearIcon(g) {
  const teeth = 8;
  const outer = 17;
  const inner = 12.5;
  const pts = [];
  for (let i = 0; i < teeth * 2; i++) {
    // Each tooth is a flat-topped bump: two points on the outer radius, two on the inner.
    const a0 = (i / (teeth * 2)) * Math.PI * 2;
    const a1 = ((i + 1) / (teeth * 2)) * Math.PI * 2;
    const rad = i % 2 ? inner : outer;
    pts.push({ x: Math.cos(a0 + 0.06) * rad, y: Math.sin(a0 + 0.06) * rad });
    pts.push({ x: Math.cos(a1 - 0.06) * rad, y: Math.sin(a1 - 0.06) * rad });
  }
  g.fillStyle(0xffffff, 1);
  g.fillPoints(pts, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(pts, true);
  g.fillStyle(COLORS.purpleDark, 1);
  g.fillCircle(0, 0, 5.5);
  g.strokeCircle(0, 0, 5.5);
}

// Wide button with a round icon on the left, a title and an optional small line under
// it. Yellow when active; `color` otherwise. Returns { container, zone, setActive,
// setLabel(title, sub), icon } (icon: the Graphics to draw the icon on).
export function iconButton(scene, x, y, w, h, { title, sub = '', color = COLORS.purple, drawIcon }, onClick) {
  const bg = scene.add.graphics();
  const iconX = -w / 2 + h / 2 + 4;
  const badge = scene.add.graphics();
  badge.fillStyle(COLORS.ink, 1);
  badge.fillCircle(iconX + 2, 4, h / 2 - 8);
  badge.fillStyle(COLORS.purpleDark, 1);
  badge.fillCircle(iconX, 0, h / 2 - 8);
  badge.lineStyle(4, COLORS.ink, 1);
  badge.strokeCircle(iconX, 0, h / 2 - 8);
  // Taller than the usual 92 (on a phone): the icon and the texts grow with it.
  const k = Math.max(1, h / 92);
  const icon = scene.add.graphics({ x: iconX, y: 0 }).setScale(k);
  drawIcon?.(icon);
  const textX = iconX + h / 2 + 4;
  const room = w / 2 - 16 - textX;
  const label = scene.add.text(textX, 0, title, { fontFamily: FONTS.title, fontSize: `${Math.round(26 * BUTTON_FONT * k)}px` }).setOrigin(0, 0.5);
  const subText = scene.add.text(textX, 20 * k, sub, {
    fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${Math.round(15 * k)}px`, color: PALETTE.white, stroke: PALETTE.ink, strokeThickness: 4,
  }).setOrigin(0, 0.5);
  const container = scene.add.container(x, y, [bg, badge, icon, label, subText]);
  const zone = scene.add.zone(x, y, w, h).setInteractive({ useHandCursor: true });
  let focused = false;
  let pressed = false;

  const draw = () => {
    const on = pressed || color === COLORS.yellow || (SHOW_FOCUS && focused);
    bg.clear();
    bg.fillStyle(COLORS.ink, 1);
    bg.fillRoundedRect(-w / 2, -h / 2 + 6, w, h, 20);
    bg.fillStyle(on ? COLORS.yellow : color, 1);
    bg.fillRoundedRect(-w / 2, -h / 2, w, h, 20);
    bg.fillStyle(0xffffff, 0.22);
    bg.fillRoundedRect(-w / 2 + 10, -h / 2 + 6, w - 20, h * 0.3, 12);
    bg.lineStyle(5, COLORS.ink, 1);
    bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 20);
    label.setColor(on ? PALETTE.ink : PALETTE.white).setStroke(PALETTE.ink, on ? 0 : 6);
    subText.setColor(on ? PALETTE.ink : PALETTE.white).setStroke(PALETTE.ink, on ? 0 : 4);
    if (!pressed) container.setScale(SHOW_FOCUS && focused ? 1.04 : 1);
  };
  const setActive = (on) => {
    focused = on;
    draw();
  };
  zone.on('pointerdown', (...args) => {
    pressed = true;
    draw();
    pressFeedback(container, 1, () => {
      pressed = false;
      draw();
    });
    onClick(...args);
  });
  const setLabel = (t, s = sub) => {
    label.setText(t);
    subText.setText(s);
    place(s);
  };
  const place = (s) => {
    label.setY(s ? -11 * k : 0);
    fitWidth(label, room);
    fitWidth(subText, room);
  };
  setActive(false);
  place(sub);
  return { container, zone, icon, setActive, setLabel };
}

// Shrinks a text that's wider than `max`.
export function fitWidth(text, max) {
  return text.setScale(text.width > max ? max / text.width : 1);
}

// On a phone, a window drawn at its usual size grows to take almost the whole width of the
// screen (less if it wouldn't fit in height), around the middle of the screen. parts: what
// it's made of (not the dark layer nor the back button); w, top, h: the card's box.
export function growWindow(parts, { w, top, h }) {
  if (!MOBILE) return;
  const { panelW, panelPad } = MOBILE_LAYOUT;
  const scale = Math.min(panelW / w, (SCREEN_H - panelPad * 2) / h);
  const middle = top + h / 2;
  const sharpen = (part) => {
    part.list?.forEach(sharpen);
    if (part.type === 'Text') part.setResolution(Math.max(1, scale));
  };
  for (const part of parts) {
    part.setPosition(GAME_W / 2 + (part.x - GAME_W / 2) * scale, GAME_H / 2 + (part.y - middle) * scale);
    part.setScale(part.scaleX * scale, part.scaleY * scale);
    sharpen(part);
  }
}

// "¿Seguro?" window: a title, what's going to happen and two buttons, NO first. On a phone
// it's bigger and the buttons go one under the other. The scene handles the keys. Returns
// { buttons: [no, yes], parts }.
export function confirmWindow(scene, { title, detail, no, yes, onNo, onYes }) {
  const cx = GAME_W / 2;
  const l = MOBILE
    ? { w: MOBILE_LAYOUT.panelW, h: 640, title: 54, titleY: 100, text: 28, textY: 230, spacing: 12, bw: 620, bh: 108, font: 34 }
    : { w: 620, h: 330, title: 40, titleY: 76, text: 19, textY: 161, spacing: 6, bw: 260, bh: 64, font: 22 };
  const top = MOBILE ? (GAME_H - l.h) / 2 : 394;
  // The dim layer swallows clicks so nothing behind the window reacts.
  const dim = scene.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.75).setOrigin(0).setInteractive();
  const card = scene.add.graphics();
  card.fillStyle(COLORS.ink, 1);
  card.fillRoundedRect(cx - l.w / 2 - 6, top + 6, l.w + 12, l.h, 26);
  card.fillStyle(COLORS.purpleDark, 1);
  card.fillRoundedRect(cx - l.w / 2, top, l.w, l.h, 24);
  card.lineStyle(5, COLORS.ink, 1);
  card.strokeRoundedRect(cx - l.w / 2, top, l.w, l.h, 24);
  const heading = fitWidth(titleText(scene, cx, top + l.titleY, title, l.title), l.w - 50);
  const text = fitWidth(uiText(scene, cx, top + l.textY, detail, l.text).setLineSpacing(l.spacing), l.w - 50);
  const at = MOBILE
    ? [{ x: cx, y: top + 395 }, { x: cx, y: top + 530 }]
    : [{ x: cx - 150, y: top + 261 }, { x: cx + 150, y: top + 261 }];
  const buttons = [[no, onNo], [yes, onYes]].map(([label, action], i) => {
    const btn = button(scene, at[i].x, at[i].y, l.bw, l.bh, label, action, l.font);
    fitWidth(btn.container.list[1], l.bw - 24);
    return btn;
  });
  const parts = [dim, card, heading, text, ...buttons.flatMap((b) => [b.container, b.zone])];
  for (const part of parts) part.setDepth(100);
  return { buttons, parts };
}

// Opens the sound settings (SoundScene) over `scene`, which stays paused until they close.
export function openSoundPanel(scene) {
  if (scene.scene.isActive('Sound')) return;
  unlockAudio();
  sfx.confirm();
  scene.scene.launch('Sound', { from: scene.scene.key });
  scene.scene.pause();
}

// Opens the options panel (OptionsScene: controls and sound) over `scene`, which stays
// paused until it closes.
export function openOptions(scene) {
  if (scene.scene.isActive('Options')) return;
  unlockAudio();
  sfx.confirm();
  scene.scene.launch('Options', { from: scene.scene.key });
  scene.scene.pause();
}

// Round "back" button for the top-left corner of every screen (like phone games), the
// mirror of the options gear on the right. Esc / B still go back too.
export const BACK_POS = { x: 48, y: 48 };
export function backButton(scene, onBack, x = BACK_POS.x, y = tallY(BACK_POS.y), scale = 1) {
  const r = 30;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillCircle(0, 5, r);
  g.fillStyle(COLORS.purple, 1);
  g.fillCircle(0, 0, r);
  g.fillStyle(0xffffff, 0.22);
  g.fillEllipse(0, -r * 0.45, r * 1.3, r * 0.6);
  g.lineStyle(4, COLORS.ink, 1);
  g.strokeCircle(0, 0, r);
  drawBackIcon(g);
  const zone = scene.add.zone(0, 0, r * 2 + 16, r * 2 + 16).setInteractive({ useHandCursor: true });
  const container = scene.add.container(x, y, [g, zone]).setScale(scale);
  zone.on('pointerdown', (pointer, lx, ly, event) => {
    event.stopPropagation();
    unlockAudio();
    pressFeedback(container, scale);
    onBack();
  });
  zone.on('pointerover', () => { if (SHOW_FOCUS) container.setScale(scale * 1.1); });
  zone.on('pointerout', () => container.setScale(scale));
  return container;
}

// Back: a white arrow pointing left.
export function drawBackIcon(g) {
  const pts = [
    { x: -14, y: 0 }, { x: 0, y: -14 }, { x: 0, y: -6 }, { x: 14, y: -6 },
    { x: 14, y: 6 }, { x: 0, y: 6 }, { x: 0, y: 14 },
  ];
  g.fillStyle(0xffffff, 1);
  g.fillPoints(pts, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(pts, true);
}

// A row of tabs (Primera · B Nacional · Mis clubes): the chosen one in yellow, the others
// purple; tapping one picks it. Returns { parts, set(index) } so the screen can destroy
// the parts or move the selection (with Q / E, for instance).
export function tabBar(scene, cx, y, labels, index, onPick, { w = 220, h = 58, gap = 14, fontSize = 22 } = {}) {
  const total = labels.length * w + (labels.length - 1) * gap;
  const parts = [];
  const tabs = labels.map((label, i) => {
    const x = cx - total / 2 + w / 2 + i * (w + gap);
    const bg = scene.add.graphics();
    const text = scene.add.text(0, 0, label, { fontFamily: FONTS.title, fontSize: `${fontSize}px` }).setOrigin(0.5);
    if (text.width > w - 20) text.setScale((w - 20) / text.width);
    const container = scene.add.container(x, y, [bg, text]);
    const zone = scene.add.zone(x, y, w, h + 10).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      pressFeedback(container);
      if (i !== current) onPick(i);
    });
    parts.push(container, zone);
    return { bg, text };
  });
  let current = index;
  const set = (i) => {
    current = i;
    tabs.forEach(({ bg, text }, j) => {
      const on = j === i;
      bg.clear();
      bg.fillStyle(COLORS.ink, 1);
      bg.fillRoundedRect(-w / 2, -h / 2 + 5, w, h, 16);
      bg.fillStyle(on ? COLORS.yellow : COLORS.purple, 1);
      bg.fillRoundedRect(-w / 2, -h / 2, w, h, 16);
      bg.fillStyle(0xffffff, 0.22);
      bg.fillRoundedRect(-w / 2 + 8, -h / 2 + 5, w - 16, h * 0.3, 9);
      bg.lineStyle(5, COLORS.ink, 1);
      bg.strokeRoundedRect(-w / 2, -h / 2, w, h, 16);
      text.setColor(on ? PALETTE.ink : PALETTE.white).setStroke(PALETTE.ink, on ? 0 : 6);
    });
  };
  set(index);
  return { parts, set };
}

// When there are too many groups for tabs (every league of the game): one yellow pill with
// the group's flag and name, and an arrow on each side to go to the previous or next one.
// flagKey: a texture, or null. Returns { parts }.
export function groupStepper(scene, cx, y, label, flagKey, index, count, onPick) {
  const W = 440;
  const H = 62;
  const R = 30;
  const parts = [];
  const bg = scene.add.graphics();
  bg.fillStyle(COLORS.ink, 1);
  bg.fillRoundedRect(-W / 2, -H / 2 + 5, W, H, 18);
  bg.fillStyle(COLORS.yellow, 1);
  bg.fillRoundedRect(-W / 2, -H / 2, W, H, 18);
  bg.fillStyle(0xffffff, 0.25);
  bg.fillRoundedRect(-W / 2 + 8, -H / 2 + 5, W - 16, H * 0.3, 10);
  bg.lineStyle(5, COLORS.ink, 1);
  bg.strokeRoundedRect(-W / 2, -H / 2, W, H, 18);
  const text = scene.add.text(0, 0, label, { fontFamily: FONTS.title, fontSize: '28px', color: PALETTE.ink }).setOrigin(0.5);
  const pill = [bg, text];
  if (flagKey) {
    const flag = scene.add.image(0, 0, flagKey);
    flag.setScale(36 / flag.height);
    const gap = 14;
    const total = flag.displayWidth + gap + text.width;
    flag.setX(-total / 2 + flag.displayWidth / 2);
    text.setX(-total / 2 + flag.displayWidth + gap + text.width / 2);
    pill.push(flag);
  }
  const counter = scene.add.text(W / 2 - 16, H / 2 - 12, `${index + 1}/${count}`, {
    fontFamily: FONTS.ui, fontStyle: '900', fontSize: '13px', color: PALETTE.ink,
  }).setOrigin(1, 0.5);
  pill.push(counter);
  parts.push(scene.add.container(cx, y, pill));

  for (const dir of [-1, 1]) {
    const x = cx + dir * (W / 2 + R + 14);
    const g = scene.add.graphics();
    g.fillStyle(COLORS.ink, 1);
    g.fillCircle(0, 4, R);
    g.fillStyle(COLORS.purple, 1);
    g.fillCircle(0, 0, R);
    g.lineStyle(5, COLORS.ink, 1);
    g.strokeCircle(0, 0, R);
    g.fillStyle(0xffffff, 1);
    g.fillTriangle(dir * 11, 0, -dir * 7, -11, -dir * 7, 11);
    const button = scene.add.container(x, y, [g]);
    const zone = scene.add.zone(x, y, R * 2 + 16, R * 2 + 16).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => {
      pressFeedback(button);
      onPick((index + dir + count) % count);
    });
    parts.push(button, zone);
  }
  return { parts };
}

// Round "OPCIONES" button with a gear: a click (or the O key) opens the options panel,
// or runs `onOpen` instead. It also handles the M key, which mutes or unmutes everything;
// while muted a little red speaker badge shows on the gear.
// onKey is what the O key does (the same as a click unless given).
export function optionsButton(scene, x, y, scale = 1, onOpen = () => openOptions(scene), drawIcon = drawGearIcon, onKey = onOpen) {
  const r = 30;
  const g = scene.add.graphics();
  const badge = scene.add.graphics({ x: r * 0.72, y: r * 0.72 });
  g.fillStyle(COLORS.ink, 1);
  g.fillCircle(0, 5, r);
  g.fillStyle(COLORS.purple, 1);
  g.fillCircle(0, 0, r);
  g.fillStyle(0xffffff, 0.22);
  g.fillEllipse(0, -r * 0.45, r * 1.3, r * 0.6);
  g.lineStyle(4, COLORS.ink, 1);
  g.strokeCircle(0, 0, r);
  drawIcon(g);
  const face = bake(scene, g, `round-${iconId(drawIcon)}`, r + 4, r + 8);
  const container = scene.add.container(x, y, [face, badge]).setScale(scale);

  const drawBadge = () => {
    badge.clear();
    if (!isMuted()) return;
    badge.fillStyle(COLORS.ink, 1);
    badge.fillCircle(1, 2, 12);
    badge.fillStyle(COLORS.p2, 1);
    badge.fillCircle(0, 0, 12);
    badge.lineStyle(3, 0xffffff, 1);
    badge.lineBetween(-5, -5, 5, 5);
    badge.lineBetween(-5, 5, 5, -5);
  };

  const zone = scene.add.zone(0, 0, r * 2 + 10, r * 2 + 10).setInteractive({ useHandCursor: true });
  container.add(zone);
  // Stop the click from also counting as a click on whatever is behind the button.
  zone.on('pointerdown', (pointer, lx, ly, event) => {
    event.stopPropagation();
    pressFeedback(container, scale);
    onOpen();
  });
  zone.on('pointerover', () => container.setScale(scale * 1.1));
  zone.on('pointerout', () => container.setScale(scale));
  scene.input.keyboard.on('keydown-O', onKey);
  scene.input.keyboard.on('keydown-M', () => {
    unlockAudio();
    toggleMute();
    sfx.select();
    scene.tweens.add({ targets: container, scale: { from: scale * 1.25, to: scale }, duration: 220, ease: 'Back.Out' });
  });

  const stop = onVolumeChange(drawBadge);
  scene.events.once('shutdown', stop);
  drawBadge();
  return container;
}

// A keyboard key drawn as a little white keycap. Returns the parts to add to a container.
export function keycap(scene, x, y, label, w = 48) {
  const h = 46;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(x - w / 2, y - h / 2 + 5, w, h, 10);
  g.fillStyle(0xd5dae3, 1);
  g.fillRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  g.fillStyle(0xffffff, 1);
  g.fillRoundedRect(x - w / 2 + 4, y - h / 2 + 3, w - 8, h - 12, 8);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, 10);
  const text = scene.add.text(x, y - 3, label, {
    fontFamily: FONTS.title, fontSize: label.length > 2 ? '14px' : '20px', color: PALETTE.ink,
  }).setOrigin(0.5);
  return [g, text];
}

// Four keys in the usual "inverted T": up on top, left / down / right below.
function keyCluster(scene, x, y, [up, left, down, right]) {
  return [
    ...keycap(scene, x, y - 27, up),
    ...keycap(scene, x - 52, y + 27, left),
    ...keycap(scene, x, y + 27, down),
    ...keycap(scene, x + 52, y + 27, right),
  ];
}

// Round or pill-shaped gamepad button.
export function padButton(scene, x, y, label, color, w = 46) {
  const h = 46;
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(x - w / 2, y - h / 2 + 5, w, h, h / 2);
  g.fillStyle(color, 1);
  g.fillRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokeRoundedRect(x - w / 2, y - h / 2, w, h, h / 2);
  const text = scene.add.text(x, y, label, {
    fontFamily: FONTS.title, fontSize: label.length > 2 ? '14px' : '20px', color: PALETTE.white,
    stroke: PALETTE.ink, strokeThickness: 4,
  }).setOrigin(0.5);
  return [g, text];
}

// "CONTROLES" panel drawn over the current screen: keys for both players and the
// joystick, drawn as keycaps and buttons. Nothing in it is animated, so it also works on
// the pause screen (where tweens are stopped). The scene passes its key presses to
// panel.key(code); Esc, Enter, Space or C close it, and so do a click outside and the
// "¡LISTO!" button. Returns { container, key(code), close() }.
export function controlsPanel(scene, onClose) {
  const cx = GAME_W / 2;
  const left = 60;
  const width = GAME_W - 120;
  const top = 150;
  const height = 840;
  const parts = [];

  const dim = scene.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.8).setOrigin(0).setInteractive();
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(left - 6, top + 6, width + 12, height, 28);
  g.fillStyle(COLORS.purpleDark, 1);
  g.fillRoundedRect(left, top, width, height, 26);
  g.lineStyle(5, COLORS.ink, 1);
  g.strokeRoundedRect(left, top, width, height, 26);
  // Clicks on the panel itself land here instead of on the dim layer, which closes it.
  const body = scene.add.zone(cx, top + height / 2, width, height).setInteractive();
  parts.push(dim, g, body, titleText(scene, cx, top + 62, t('options.controls'), 50));

  // One section per way of playing: a coloured header and three or four controls, each
  // with a yellow caption under it.
  const caption = (x, y, text) => uiText(scene, x, y, text, 15, PALETTE.yellow);
  const header = (y, text, color) => {
    const bar = scene.add.graphics();
    bar.fillStyle(color, 1);
    bar.fillRoundedRect(left + 24, y - 18, width - 48, 36, 12);
    bar.lineStyle(3, COLORS.ink, 1);
    bar.strokeRoundedRect(left + 24, y - 18, width - 48, 36, 12);
    return [bar, uiText(scene, cx, y, text, 18)];
  };
  const col = [cx - 200, cx + 10, cx + 200];

  let y = top + 140;
  parts.push(...header(y, t('controls.p1'), COLORS.p1));
  parts.push(...keyCluster(scene, col[0], y + 86, ['W', 'A', 'S', 'D']), caption(col[0], y + 152, t('controls.move')));
  parts.push(...keycap(scene, col[1], y + 113, t('controls.space'), 150), caption(col[1], y + 152, t('controls.kick')));
  parts.push(...keycap(scene, col[2], y + 113, t('controls.lshift'), 120), caption(col[2], y + 152, t('controls.dash')));

  y += 210;
  parts.push(...header(y, t('controls.p2'), COLORS.p2));
  parts.push(...keyCluster(scene, col[0], y + 86, ['↑', '←', '↓', '→']), caption(col[0], y + 152, t('controls.move')));
  parts.push(...keycap(scene, col[1], y + 113, 'ENTER', 120), caption(col[1], y + 152, t('controls.kick')));
  parts.push(...keycap(scene, col[2], y + 113, t('controls.rshift'), 120), caption(col[2], y + 152, t('controls.dash')));

  y += 210;
  parts.push(...header(y, t('controls.gamepad'), COLORS.purple));
  const pad = [cx - 225, cx - 75, cx + 75, cx + 225];
  const stick = scene.add.graphics();
  stick.fillStyle(COLORS.ink, 1);
  stick.fillCircle(pad[0], y + 82, 28);
  stick.fillStyle(0x4a5162, 1);
  stick.fillCircle(pad[0], y + 78, 24);
  stick.fillStyle(0xffffff, 1);
  stick.fillCircle(pad[0], y + 74, 14);
  stick.lineStyle(3, COLORS.ink, 1);
  stick.strokeCircle(pad[0], y + 74, 14);
  parts.push(stick, caption(pad[0], y + 128, t('controls.stick')));
  parts.push(...padButton(scene, pad[1], y + 78, 'A', 0x3dd68c), caption(pad[1], y + 128, t('controls.kick')));
  parts.push(...padButton(scene, pad[2], y + 78, 'R1', COLORS.p1, 64), caption(pad[2], y + 128, t('controls.dash')));
  parts.push(...padButton(scene, pad[3], y + 78, 'START', COLORS.pink, 88), caption(pad[3], y + 128, t('controls.pause')));

  parts.push(uiText(scene, cx, top + height - 118, t('controls.hint'), 16, '#aeb6c6').setVisible(SHOW_KEY_HINTS));
  const ok = button(scene, cx, top + height - 60, 240, 62, t('common.ready'), () => close(), 26);
  ok.setPrimary(true);
  parts.push(ok.container, ok.zone);

  const container = scene.add.container(0, 0, parts).setDepth(900);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    sfx.back();
    container.destroy();
    onClose?.();
  };
  dim.on('pointerdown', close);
  const key = (code) => {
    if (['Escape', 'Enter', 'Space', 'KeyC', 'Tab'].includes(code)) close();
  };
  sfx.confirm();
  return { container, key, close };
}

// The credits, over whatever scene opens it: the studio logo (the scene loads it, see
// OptionsScene.preload) and who made the game. Works like controlsPanel: the scene passes
// its key presses to panel.key(code). Returns { container, key(code), close() }.
export function creditsPanel(scene, onClose) {
  const cx = GAME_W / 2;
  const left = MOBILE ? 130 : 90; // narrower on a phone, where growWindow makes it all bigger
  const width = GAME_W - left * 2;
  const height = 640 + SOUND_CREDITS.length * 66;
  const top = (GAME_H - height) / 2;

  const dim = scene.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.8).setOrigin(0).setInteractive();
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(left - 6, top + 6, width + 12, height, 28);
  g.fillStyle(COLORS.purpleDark, 1);
  g.fillRoundedRect(left, top, width, height, 26);
  g.lineStyle(5, COLORS.ink, 1);
  g.strokeRoundedRect(left, top, width, height, 26);
  const body = scene.add.zone(cx, top + height / 2, width, height).setInteractive();
  const parts = [dim, g, body, titleText(scene, cx, top + 66, t('options.credits'), 50)];

  // Without the logo (it failed to load) the panel still works, with a gap.
  if (scene.textures.exists(STUDIO_LOGO.key)) {
    parts.push(scene.add.image(cx, top + 228, STUDIO_LOGO.key).setDisplaySize(STUDIO_LOGO.w, STUDIO_LOGO.h));
  }
  parts.push(uiText(scene, cx, top + 366, t('credits.by'), 20, PALETTE.yellow));
  CREATORS.forEach((name, i) => {
    parts.push(titleText(scene, cx, top + 416 + i * 56, name.toUpperCase(), 32));
  });

  // The recordings that have to be credited, small, above the button.
  parts.push(uiText(scene, cx, top + 520, t('credits.sounds'), 18, PALETTE.yellow));
  SOUND_CREDITS.forEach((c, i) => {
    const y = top + 550 + i * 60;
    const source = [c.url, c.license, c.trimmed && t('credits.trimmed')].filter(Boolean).join('  ·  ');
    const title = uiText(scene, cx, y, `${c.title}  ·  ${c.author}`, 18);
    fitWidth(title, width - 40);
    parts.push(title, uiText(scene, cx, y + 24, source, 16));
  });

  const ok = button(scene, cx, top + height - 60, 240, 62, t('common.ready'), () => close(), 26);
  ok.setPrimary(true);
  parts.push(ok.container, ok.zone);

  growWindow(parts.slice(1), { w: width, top, h: height });
  const container = scene.add.container(0, 0, parts).setDepth(900);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    sfx.back();
    container.destroy();
    onClose?.();
  };
  dim.on('pointerdown', close);
  const key = (code) => {
    if (['Escape', 'Enter', 'Space', 'Tab'].includes(code)) close();
  };
  sfx.confirm();
  return { container, key, close };
}

// A screen's title on a plate with the shape of the logo's: near-black, slanted and with a
// lime line inside. As wide as its text (and never more than maxW: long texts shrink).
// flag: a texture shown before the text. Returns a container centred on (x, y).
export function titlePlate(scene, x, y, label, { h = PLATE.h * GROW, maxW = PLATE.maxW, flag = null } = {}) {
  const text = scene.add.text(0, 0, label, {
    fontFamily: FONTS.title, fontSize: `${Math.round(h * PLATE.font)}px`, color: PALETTE.white,
  }).setOrigin(0.5);
  const slant = h * PLATE.slant;
  const pad = h * PLATE.pad;
  const pic = flag && scene.add.image(0, 0, flag);
  if (pic) pic.setScale((h * 0.5) / pic.height);
  const flagW = pic ? pic.displayWidth + h * 0.25 : 0;
  fitWidth(text, maxW - pad * 2 - flagW);
  const w = text.displayWidth + flagW + pad * 2;
  text.setX(flagW / 2);
  pic?.setX(-w / 2 + pad + pic.displayWidth / 2);

  const g = scene.add.graphics();
  // The same slanted box, `inset` px smaller on each side and with rounded corners.
  const box = (inset, color, dy = 0) => {
    const hw = w / 2 - inset;
    const hh = h / 2 - inset;
    const s = (slant * hh) / h;
    const path = roundedPath([
      { x: -hw + s, y: -hh + dy }, { x: hw + s, y: -hh + dy }, { x: hw - s, y: hh + dy }, { x: -hw - s, y: hh + dy },
    ], Math.max(4, h * 0.16 - inset));
    g.fillStyle(color, 1);
    g.fillPoints(path, true);
  };
  box(0, COLORS.ink, h * 0.07);
  box(0, COLORS.ink);
  box(h * 0.075, COLORS.yellow);
  box(h * 0.075 + Math.max(3, h * 0.045), COLORS.ink);
  return scene.add.container(x, y, [g, pic, text].filter(Boolean));
}

// The points of a polygon with its corners rounded (r: how far from the corner they start).
function roundedPath(points, r) {
  const out = [];
  points.forEach((p, i) => {
    const towards = (q) => {
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      return { x: p.x + ((q.x - p.x) * r) / d, y: p.y + ((q.y - p.y) * r) / d };
    };
    const a = towards(points[(i + points.length - 1) % points.length]);
    const b = towards(points[(i + 1) % points.length]);
    for (let k = 0; k <= 6; k++) {
      const m = k / 6;
      out.push({
        x: (1 - m) ** 2 * a.x + 2 * m * (1 - m) * p.x + m * m * b.x,
        y: (1 - m) ** 2 * a.y + 2 * m * (1 - m) * p.y + m * m * b.y,
      });
    }
  });
  return out;
}
