// All the game's graphics, drawn once at startup with the Canvas 2D API and stored as
// Phaser textures. No image files needed.
import {
  GAME_W, GAME_H, FIELD, CORNER_R, MID_Y, CENTER_X, GOAL_W, GOAL_DEPTH,
  MOUTH_L, MOUTH_R, POST_R, PLAYER_R, KIT_MENU_R, KIT_NUMBER, BALL_R, STADIUM, CROWD_SHIRTS, MENU_SKY, MENU_LIFE, MENU_STANDS, TUTORIAL, PALETTE as C, FONTS,
} from './config.js';
import { kitImage, kitLight } from './kitImages.js';
import { paintKit, kitDetails, KIT_CENTER, KIT_BODY_R } from './kitArt.js';

// Sprites are drawn at 2x and shown at half scale so they stay sharp.
export const SPRITE_SCALE = 0.5;
const S = 2;

const CROWD = [C.pink, C.yellow, C.cyan, '#c9d0da', '#ff8a3d', '#ffffff', '#3dd68c', C.p1, C.p2];
const SKIN = ['#f5c9a0', '#d9a074', '#a86b45', '#7a4a2c', '#ffd9b8'];

export function makeTextures(scene) {
  const tex = scene.textures;
  if (tex.exists('field')) return; // textures are global; only build them once

  canvasTexture(tex, 'field', GAME_W, GAME_H, (ctx, w, h) => drawStadium(ctx, w, h, STADIUM.day));
  canvasTexture(tex, 'fieldNight', GAME_W, GAME_H, (ctx, w, h) => drawStadium(ctx, w, h, STADIUM.night));
  canvasTexture(tex, 'menuBg', GAME_W, GAME_H, drawMenuBg);
  canvasTexture(tex, 'menuSky', 8, GAME_H, drawMenuSky);
  canvasTexture(tex, 'cloud', MENU_LIFE.clouds.w, MENU_LIFE.clouds.h, drawCloud);
  canvasTexture(tex, 'spark', 64, 64, drawSpark);

  const pSize = (KIT_MENU_R + 5) * 2 * S;
  canvasTexture(tex, 'p1', pSize, pSize, (ctx) => drawPlayer(ctx, pSize, { pattern: 'solid', colors: [C.p1] }, '10', KIT_MENU_R));
  canvasTexture(tex, 'p2', pSize, pSize, (ctx) => drawPlayer(ctx, pSize, { pattern: 'solid', colors: [C.p2] }, '9', KIT_MENU_R));
  canvasTexture(tex, 'trophy', 240, 300, drawTrophy);
  canvasTexture(tex, 'robot', 160, 160, drawRobot);
  canvasTexture(tex, 'coach', 160, 180, drawCoach);
  canvasTexture(tex, 'pencil', 160, 160, drawPencilBadge);
  canvasTexture(tex, 'standings', 180, 160, drawStandings);
  canvasTexture(tex, 'worldCup', 140, 190, drawWorldCup);
  canvasTexture(tex, 'libCup', 140, 190, drawLibCup);
  canvasTexture(tex, 'sudCup', 140, 190, drawSudCup);
  canvasTexture(tex, 'uclCup', 180, 190, drawUclCup);
  canvasTexture(tex, 'uelCup', 140, 190, drawUelCup);
  canvasTexture(tex, 'chili', 56, 72, drawChili);
  canvasTexture(tex, 'ice', 64 * S, 64 * S, (ctx) => drawIce(ctx, 64 * S));
  canvasTexture(tex, 'soap', 64 * S, 64 * S, (ctx) => drawSoap(ctx, 64 * S));
  canvasTexture(tex, 'bigGoal', 64 * S, 64 * S, (ctx) => drawBigGoal(ctx, 64 * S));
  canvasTexture(tex, 'hole', 180, 160, drawHole);
  canvasTexture(tex, 'dirt', 200, 200, drawDirt);
  canvasTexture(tex, 'grow', 64 * S, 64 * S, (ctx) => drawMushroom(ctx, 64 * S));
  canvasTexture(tex, 'shrink', 64 * S, 64 * S, (ctx) => drawShrinkPotion(ctx, 64 * S));
  canvasTexture(tex, 'target', 100 * S, 100 * S, (ctx) => drawTarget(ctx, 100 * S));

  const bSize = (BALL_R + 3) * 2 * S;
  canvasTexture(tex, 'ball', bSize, bSize, (ctx) => drawBall(ctx, bSize));
  canvasTexture(tex, 'burst', 160, 160, (ctx) => drawBurst(ctx, 160));
  makeFanSheet(tex);
}

// Player texture for a team kit, built the first time it's needed. Returns its key.
// radius: KIT_MENU_R for menus and the scoreboard; the match players use PLAYER_R.
export function kitTexture(scene, kit, number, radius = KIT_MENU_R) {
  const look = kitImage(kit) ? `img-${kit.image}` : `${kit.pattern}-${kit.colors.join('-')}${kitDetails(kit)}`;
  const key = `kit-${look}-${number}${radius === KIT_MENU_R ? '' : `-r${radius}`}`;
  if (!scene.textures.exists(key)) {
    const size = (radius + 5) * 2 * S;
    canvasTexture(scene.textures, key, size, size, (ctx) => drawPlayer(ctx, size, kit, number, radius));
  }
  return key;
}

// Goal celebration fans: every shirt and skin colour, with the arms down and up, on one
// sheet. Each fan is one image from it, so a jumping crowd only moves images around
// instead of drawing hundreds of circles every frame.
const CROWD_COLORS = [C.pink, C.yellow, C.cyan, '#c9d0da', '#ff8a3d', '#ffffff', '#3dd68c'];
export const CROWD_SKIN = ['#f5c9a0', '#d9a074', '#a86b45', '#7a4a2c'];
export const FAN = { size: 24, headY: 8, scale: S }; // cell size and head height, in game px

export function fanFrame(color, skin, armsUp) {
  return `${color}-${skin}-${armsUp ? 1 : 0}`;
}

// The stands of a match, in the colours of whoever fills them. sections: null (a bit of every
// colour), [home] (all of them the home side's) or [top, bottom] (neutral ground: each side's
// fans behind its own goal), each { side, kit }. Returns the textures and what makeFans needs:
//   field, fans  texture keys (the ones of the last match are thrown away)
//   pick(x, y, r)  { color (its row in the sheet), side (whose fan; null: nobody's) }
const CROWD_KEYS = { field: 'fieldCrowd', fans: 'fansCrowd' };
let crowdDrawn = null; // what those two textures show now

export function matchCrowd(scene, sections, night) {
  if (!sections) {
    return {
      field: night ? 'fieldNight' : 'field', fans: 'fans',
      pick: (x, y, r) => ({ color: Math.floor(r * CROWD_COLORS.length), side: null }),
    };
  }
  const { main, second, blend, other } = CROWD_SHIRTS;
  const colors = sections.flatMap(({ kit }) => [kit.colors[0], kit.colors[1] ?? kit.colors[0], other]);
  const pickFan = (x, y, r) => {
    // The two sets of fans mix a little where they meet.
    const edge = MID_Y + Math.sin(x * 12.9 + y * 7.3) * blend;
    const s = sections.length > 1 && y > edge ? 1 : 0;
    return { color: s * 3 + (r < main ? 0 : r < main + second ? 1 : 2), side: sections[s].side };
  };
  const drawn = `${night}|${sections.length}|${colors.join()}`;
  if (drawn !== crowdDrawn) {
    const tex = scene.textures;
    for (const key of Object.values(CROWD_KEYS)) if (tex.exists(key)) tex.remove(key);
    canvasTexture(tex, CROWD_KEYS.field, GAME_W, GAME_H, (ctx, w, h) => drawStadium(
      ctx, w, h, night ? STADIUM.night : STADIUM.day, (x, y, r) => colors[pickFan(x, y, r).color],
    ));
    makeFanSheet(tex, CROWD_KEYS.fans, colors);
    crowdDrawn = drawn;
  }
  return { ...CROWD_KEYS, pick: pickFan };
}

function makeFanSheet(tex, key = 'fans', colors = CROWD_COLORS) {
  const cell = FAN.size * FAN.scale;
  const cols = colors.length * CROWD_SKIN.length;
  const sheet = tex.createCanvas(key, cols * cell, cell * 2);
  const ctx = sheet.context;
  const circle = (x, y, r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  colors.forEach((color, c) => CROWD_SKIN.forEach((skin, s) => [false, true].forEach((armsUp, row) => {
    const col = c * CROWD_SKIN.length + s;
    sheet.add(fanFrame(c, s, armsUp), 0, col * cell, row * cell, cell, cell);
    ctx.save();
    ctx.translate(col * cell, row * cell);
    ctx.scale(FAN.scale, FAN.scale);
    ctx.translate(FAN.size / 2, FAN.headY);
    circle(0, 6, 6.5, color);
    circle(0, 0, 4.2, skin);
    if (armsUp) {
      ctx.strokeStyle = skin;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-5, 3);
      ctx.lineTo(-8, -6);
      ctx.moveTo(5, 3);
      ctx.lineTo(8, -6);
      ctx.stroke();
    }
    ctx.restore();
  })));
  sheet.refresh();
}

function canvasTexture(tex, key, w, h, draw) {
  const t = tex.createCanvas(key, w, h);
  draw(t.context, w, h);
  t.refresh();
}

// Small deterministic RNG so the crowd looks the same every time.
function rng(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rand, list) {
  return list[Math.floor(rand() * list.length)];
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
}

// shirt(x, y, r): the colour of the fan at (x, y), r being random (0..1).
function drawCrowd(ctx, x, y, w, h, rand, shirt = null) {
  for (let row = y; row < y + h; row += 15) {
    for (let col = x + (rand() * 6); col < x + w; col += 12 + rand() * 4) {
      const cy = row + rand() * 4;
      ctx.fillStyle = shirt ? shirt(col, cy, rand()) : pick(rand, CROWD);
      circle(ctx, col, cy + 6, 6.5);
      ctx.fill();
      ctx.fillStyle = pick(rand, SKIN);
      circle(ctx, col, cy, 4.2);
      ctx.fill();
    }
  }
}

// ---------- match background: stands, boards, pitch, goals ----------

// `look`: STADIUM.day or STADIUM.night. `shirt`: see drawCrowd.
function drawStadium(ctx, w, h, look, shirt = null) {
  const rand = rng(7);
  const { left, right, top, bottom } = FIELD;
  const fw = right - left;
  const fh = bottom - top;

  ctx.fillStyle = look.floor;
  ctx.fillRect(0, 0, w, h);
  drawCrowd(ctx, 0, 0, w, h, rand, shirt);

  // Darken the crowd so the pitch pops.
  ctx.fillStyle = `rgba(16, 19, 26, ${look.shade})`;
  ctx.fillRect(0, 0, w, h);

  // Advertising boards ring.
  const m = 50;
  roundRect(ctx, left - 28, top - m, fw + 56, fh + m * 2, CORNER_R + 30);
  ctx.fillStyle = C.ink;
  ctx.fill();
  const band = ctx.createLinearGradient(0, 0, w, 0);
  band.addColorStop(0, C.purpleDark);
  band.addColorStop(0.5, C.purple);
  band.addColorStop(1, C.purpleDark);
  roundRect(ctx, left - 22, top - m + 6, fw + 44, fh + m * 2 - 12, CORNER_R + 24);
  ctx.fillStyle = band;
  ctx.fill();
  ctx.setLineDash([26, 18]);
  ctx.lineWidth = 4;
  ctx.strokeStyle = C.yellow;
  roundRect(ctx, left - 15, top - m + 13, fw + 30, fh + m * 2 - 26, CORNER_R + 17);
  ctx.stroke();
  ctx.setLineDash([]);
  roundRect(ctx, left - 10, top - m + 18, fw + 20, fh + m * 2 - 36, CORNER_R + 12);
  ctx.fillStyle = look.apron;
  ctx.fill();

  drawNet(ctx, top - GOAL_DEPTH, false);
  drawNet(ctx, bottom, true);

  // Pitch with mowing stripes, clipped to the rounded rectangle.
  ctx.save();
  roundRect(ctx, left, top, fw, fh, CORNER_R);
  ctx.clip();
  const stripes = 12;
  for (let i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? look.grassA : look.grassB;
    ctx.fillRect(left, top + (fh / stripes) * i, fw, fh / stripes + 1);
  }
  // Diagonal sheen and a soft spotlight in the middle.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.05)';
  for (let d = -fh; d < fw + fh; d += 70) {
    ctx.beginPath();
    ctx.moveTo(left + d, top);
    ctx.lineTo(left + d + 35, top);
    ctx.lineTo(left + d + 35 - fh * 0.6, bottom);
    ctx.lineTo(left + d - fh * 0.6, bottom);
    ctx.fill();
  }
  const glow = ctx.createRadialGradient(CENTER_X, MID_Y, 50, CENTER_X, MID_Y, fh * 0.65);
  glow.addColorStop(0, look.glow);
  glow.addColorStop(1, look.edge);
  ctx.fillStyle = glow;
  ctx.fillRect(left, top, fw, fh);
  if (look.lamp) {
    for (const [x, y] of [[left, top], [right, top], [left, bottom], [right, bottom]]) {
      const pool = ctx.createRadialGradient(x, y, 20, x, y, fw * 0.55);
      pool.addColorStop(0, look.lamp);
      pool.addColorStop(1, 'rgba(225, 255, 170, 0)');
      ctx.fillStyle = pool;
      ctx.fillRect(left, top, fw, fh);
    }
  }
  ctx.restore();

  // Markings, with a little cartoon drop shadow.
  ctx.save();
  ctx.shadowColor = 'rgba(16, 19, 26, 0.35)';
  ctx.shadowOffsetY = 3;
  ctx.strokeStyle = C.white;
  ctx.fillStyle = C.white;
  ctx.lineWidth = 5;

  ctx.beginPath();
  ctx.moveTo(left, MID_Y);
  ctx.lineTo(right, MID_Y);
  ctx.stroke();
  circle(ctx, CENTER_X, MID_Y, 95);
  ctx.stroke();
  circle(ctx, CENTER_X, MID_Y, 8);
  ctx.fill();

  const boxW = GOAL_W + 200;
  const boxD = 140;
  const smallW = GOAL_W + 70;
  const smallD = 55;
  const spotD = 105;
  const arcR = 80;
  const a = Math.asin((boxD - spotD) / arcR);
  for (const end of [{ y: top, dir: 1 }, { y: bottom, dir: -1 }]) {
    ctx.strokeRect(CENTER_X - boxW / 2, end.dir > 0 ? end.y : end.y - boxD, boxW, boxD);
    ctx.strokeRect(CENTER_X - smallW / 2, end.dir > 0 ? end.y : end.y - smallD, smallW, smallD);
    const spotY = end.y + end.dir * spotD;
    circle(ctx, CENTER_X, spotY, 5);
    ctx.fill();
    ctx.beginPath();
    if (end.dir > 0) ctx.arc(CENTER_X, spotY, arcR, a, Math.PI - a);
    else ctx.arc(CENTER_X, spotY, arcR, Math.PI + a, Math.PI * 2 - a);
    ctx.stroke();
  }
  ctx.restore();

  // Thick ink border, then the white touchline on top.
  roundRect(ctx, left, top, fw, fh, CORNER_R);
  ctx.lineWidth = 14;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
  ctx.lineWidth = 6;
  ctx.strokeStyle = C.white;
  ctx.stroke();

  // Posts.
  for (const [x, y] of [[MOUTH_L, top], [MOUTH_R, top], [MOUTH_L, bottom], [MOUTH_R, bottom]]) {
    circle(ctx, x, y, POST_R);
    ctx.fillStyle = C.white;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
  }
}

function drawNet(ctx, y, isBottom) {
  const x = MOUTH_L;
  ctx.fillStyle = 'rgba(16, 19, 26, 0.55)';
  ctx.fillRect(x, y, GOAL_W, GOAL_DEPTH);
  // Criss-cross netting, clipped to the goal box.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, GOAL_W, GOAL_DEPTH);
  ctx.clip();
  ctx.beginPath();
  for (let i = -GOAL_DEPTH; i < GOAL_W + GOAL_DEPTH; i += 10) {
    ctx.moveTo(x + i, y);
    ctx.lineTo(x + i + GOAL_DEPTH, y + GOAL_DEPTH);
    ctx.moveTo(x + i + GOAL_DEPTH, y);
    ctx.lineTo(x + i, y + GOAL_DEPTH);
  }
  ctx.stroke();
  ctx.restore();

  // Frame: back bar and side bars (the open side faces the pitch).
  const backY = isBottom ? y + GOAL_DEPTH : y;
  ctx.lineCap = 'round';
  for (const [w, color] of [[9, C.ink], [4, C.white]]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(MOUTH_L, isBottom ? y : y + GOAL_DEPTH);
    ctx.lineTo(MOUTH_L, backY);
    ctx.lineTo(MOUTH_R, backY);
    ctx.lineTo(MOUTH_R, isBottom ? y : y + GOAL_DEPTH);
    ctx.stroke();
  }
  ctx.lineCap = 'butt';
}

// ---------- menu background: blue sky, clouds, tilted stands, tilted pitch ----------

// The sky behind the menus' stands and its clouds (menuLife.js moves them).
function drawMenuSky(ctx, w, h) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.4);
  sky.addColorStop(0, MENU_SKY.top);
  sky.addColorStop(1, MENU_SKY.bottom);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
}

function drawCloud(ctx) {
  ctx.fillStyle = MENU_SKY.cloud;
  ctx.beginPath(); // one path, so the circles don't show where they overlap
  for (const [dx, dy, r] of [[0, 0, 34], [36, -14, 28], [70, 2, 30], [34, 14, 30]]) {
    ctx.moveTo(36 + dx + r, 46 + dy);
    ctx.arc(36 + dx, 46 + dy, r, 0, Math.PI * 2);
  }
  ctx.fill();
}

// A four-pointed twinkle.
function drawSpark(ctx, w) {
  const c = w / 2;
  ctx.fillStyle = C.white;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? c * 0.24 : c * 0.86;
    const a = (i * Math.PI) / 4;
    ctx.lineTo(c + Math.sin(a) * r, c - Math.cos(a) * r);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
}

// The menus' stadium; its sky is see-through (drawMenuSky goes behind).
function drawMenuBg(ctx, w, h) {
  const rand = rng(21);
  ctx.save();
  ctx.translate(w / 2, h / 2);
  ctx.rotate(MENU_STANDS.angle);
  ctx.translate(-w, -h / 2);
  const bigW = w * 2;

  // Stands band.
  const { y: standsY, h: standsH } = MENU_STANDS;
  ctx.fillStyle = C.purpleDark;
  ctx.fillRect(0, standsY, bigW, standsH);
  drawCrowd(ctx, 0, standsY + 10, bigW, standsH - 30, rand);
  ctx.fillStyle = `rgba(16, 19, 26, ${STADIUM.day.shade})`;
  ctx.fillRect(0, standsY, bigW, standsH);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(0, standsY + standsH - 26, bigW, 26);
  ctx.fillStyle = C.ink;
  ctx.fillRect(0, standsY + standsH - 30, bigW, 5);
  ctx.fillRect(0, standsY + standsH, bigW, 6);

  // Pitch stripes.
  const pitchY = standsY + standsH + 6;
  for (let i = 0; pitchY + i * 110 < h * 2; i++) {
    ctx.fillStyle = i % 2 ? STADIUM.day.grassA : STADIUM.day.grassB;
    ctx.fillRect(0, pitchY + i * 110, bigW, 110);
  }
  ctx.fillStyle = C.white;
  ctx.fillRect(0, pitchY + 70, bigW, 10);
  ctx.restore();

  // Light vignette at the bottom so text stays readable.
  const shade = ctx.createLinearGradient(0, h * 0.55, 0, h);
  shade.addColorStop(0, 'rgba(16, 19, 26, 0)');
  shade.addColorStop(1, 'rgba(16, 19, 26, 0.4)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, w, h);
}

// ---------- sprites ----------

// The kit number (KIT_NUMBER): white Lilita One, black outline and a soft shadow. R is
// the player's outer radius in texture pixels.
function drawKitNumber(ctx, c, R, number) {
  if (!number) return;
  const n = KIT_NUMBER;
  ctx.save();
  ctx.font = `${Math.round(R * n.size)}px ${FONTS.number}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = R * n.stroke;
  ctx.strokeStyle = '#000000';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
  ctx.shadowOffsetX = R * n.shadowX;
  ctx.shadowOffsetY = R * n.shadowY;
  ctx.shadowBlur = R * n.shadowBlur;
  ctx.strokeText(number, c, c);
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(number, c, c);
  ctx.restore();
}

function drawPlayer(ctx, size, kit, number, radius = PLAYER_R) {
  const c = size / 2;

  // A kit drawn by hand (src/kitImages.js): its visible part fills the player, outline
  // included, and only the number goes on top.
  const drawing = kitImage(kit);
  if (drawing) {
    const { img, box } = drawing;
    const scale = (radius * S * 2) / Math.max(box.w, box.h);
    const w = box.w * scale;
    const h = box.h * scale;
    ctx.drawImage(img, box.x, box.y, box.w, box.h, c - w / 2, c - h / 2, w, h);
    drawKitNumber(ctx, c, radius * S, number);
    return;
  }

  // The rest are painted by the game (src/kitArt.js), with the same outline, shine and
  // shadow as the drawn ones on top. If those didn't load, a plain outline.
  const light = kitLight();
  const box = light?.box ?? { x: 22, y: 20, w: 470, h: 470 };
  const scale = (radius * S * 2) / Math.max(box.w, box.h);
  ctx.save();
  ctx.translate(c - (box.x + box.w / 2) * scale, c - (box.y + box.h / 2) * scale);
  ctx.scale(scale, scale);
  ctx.save();
  circle(ctx, KIT_CENTER.x, KIT_CENTER.y, KIT_BODY_R);
  ctx.clip();
  paintKit(ctx, kit);
  ctx.restore();
  if (light) ctx.drawImage(light.img, 0, 0);
  else {
    circle(ctx, KIT_CENTER.x, KIT_CENTER.y, KIT_BODY_R + 9);
    ctx.lineWidth = 21;
    ctx.strokeStyle = '#000000';
    ctx.stroke();
  }
  ctx.restore();
  drawKitNumber(ctx, c, radius * S, number);
}

// Cartoon ice cube seen from slightly above: light blue block with a lighter top face.
function drawIce(ctx, size) {
  const s = size / 64;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5 * s;
  ctx.strokeStyle = C.ink;
  // Body.
  roundRect(ctx, 10 * s, 18 * s, 44 * s, 38 * s, 7 * s);
  ctx.fillStyle = '#7fd6ff';
  ctx.fill();
  ctx.stroke();
  // Top face.
  roundRect(ctx, 10 * s, 8 * s, 44 * s, 18 * s, 7 * s);
  ctx.fillStyle = '#d4f4ff';
  ctx.fill();
  ctx.stroke();
  // Shine streaks.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.moveTo(17 * s, 32 * s);
  ctx.lineTo(17 * s, 46 * s);
  ctx.moveTo(23 * s, 32 * s);
  ctx.lineTo(23 * s, 38 * s);
  ctx.stroke();
  // Little snowflake on the top face.
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2 * s;
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    ctx.beginPath();
    ctx.moveTo(40 * s - Math.cos(a) * 5 * s, 17 * s - Math.sin(a) * 3 * s);
    ctx.lineTo(40 * s + Math.cos(a) * 5 * s, 17 * s + Math.sin(a) * 3 * s);
    ctx.stroke();
  }
}

// Pink bar of soap with bubbles.
// Pothole for the bad pitch, seen from above at 2x: torn-up dirt around it, a dirt rim,
// and a hole that gets darker toward the bottom so it reads as deep. Light comes from
// the top-left, so the inner wall is lit at the bottom-right and in shadow at the top.
function drawHole(ctx, w, h) {
  const cx = w / 2;
  const cy = h / 2 + 4;
  const rand = rng(7);

  // Torn-up dirt and dead grass around it (irregular blob).
  for (let i = 0; i < 22; i++) {
    const a = rand() * Math.PI * 2;
    const d = 34 + rand() * 20;
    circle(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.8, 12 + rand() * 12);
    ctx.fillStyle = rand() < 0.5 ? 'rgba(150, 110, 62, 0.75)' : 'rgba(128, 92, 50, 0.75)';
    ctx.fill();
  }
  ctx.beginPath();
  ctx.ellipse(cx, cy, 64, 52, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#8c6435';
  ctx.fill();

  // Rim.
  ctx.beginPath();
  ctx.ellipse(cx, cy, 52, 41, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#6a4523';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(16, 19, 26, 0.8)';
  ctx.stroke();

  // The hole: dark radial gradient, deepest a bit below the middle.
  const deep = ctx.createRadialGradient(cx + 6, cy + 8, 4, cx, cy, 46);
  deep.addColorStop(0, '#0a0503');
  deep.addColorStop(0.55, '#24150a');
  deep.addColorStop(1, '#4e3119');
  ctx.beginPath();
  ctx.ellipse(cx, cy, 44, 34, 0, 0, Math.PI * 2);
  ctx.fillStyle = deep;
  ctx.fill();

  // Inner wall: shadow along the top, lit edge along the bottom-right.
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 40, 30, 0, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(196, 150, 96, 0.8)';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 41, 31, 0, Math.PI * 0.05, Math.PI * 0.75);
  ctx.stroke();

  // Pebbles on the rim and grass tufts sticking out of the dirt.
  for (let i = 0; i < 9; i++) {
    const a = rand() * Math.PI * 2;
    circle(ctx, cx + Math.cos(a) * 58, cy + Math.sin(a) * 46, 3 + rand() * 3);
    ctx.fillStyle = rand() < 0.5 ? '#c9b28a' : '#9d8a6a';
    ctx.fill();
  }
  ctx.lineCap = 'round';
  for (let i = 0; i < 14; i++) {
    const a = rand() * Math.PI * 2;
    const x = cx + Math.cos(a) * (62 + rand() * 8);
    const y = cy + Math.sin(a) * (50 + rand() * 6);
    ctx.lineWidth = 3;
    ctx.strokeStyle = rand() < 0.5 ? '#6fae2a' : '#8bbf3a';
    for (const dx of [-3, 0, 3]) {
      ctx.beginPath();
      ctx.moveTo(x + dx, y + 4);
      ctx.lineTo(x + dx * 1.6, y - 6 - rand() * 4);
      ctx.stroke();
    }
  }
}

// Worn patch of dry grass and dirt (soft-edged, irregular) for the bad pitch.
function drawDirt(ctx, w, h) {
  const rand = rng(21);
  for (let i = 0; i < 26; i++) {
    const x = w / 2 + (rand() - 0.5) * w * 0.55;
    const y = h / 2 + (rand() - 0.5) * h * 0.55;
    const r = 18 + rand() * 26;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    const tone = rand() < 0.5 ? '140, 100, 55' : '165, 128, 72';
    g.addColorStop(0, `rgba(${tone}, 0.55)`);
    g.addColorStop(1, `rgba(${tone}, 0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // A few loose clods.
  for (let i = 0; i < 10; i++) {
    circle(ctx, w / 2 + (rand() - 0.5) * w * 0.5, h / 2 + (rand() - 0.5) * h * 0.5, 2 + rand() * 3);
    ctx.fillStyle = 'rgba(95, 65, 35, 0.8)';
    ctx.fill();
  }
}

// "Arco gigante" power-up: a little goal (posts, crossbar, net) on a yellow badge with
// arrows pointing out on both sides.
function drawBigGoal(ctx, size) {
  const s = size / 64;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  circle(ctx, 32 * s, 32 * s, 27 * s);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.lineWidth = 3.5 * s;
  ctx.strokeStyle = C.ink;
  ctx.stroke();

  // Net.
  ctx.fillStyle = 'rgba(16, 19, 26, 0.35)';
  ctx.fillRect(20 * s, 22 * s, 24 * s, 16 * s);
  ctx.strokeStyle = 'rgba(16, 19, 26, 0.55)';
  ctx.lineWidth = 1.5 * s;
  ctx.beginPath();
  for (let x = 24; x < 44; x += 5) {
    ctx.moveTo(x * s, 22 * s);
    ctx.lineTo(x * s, 38 * s);
  }
  for (let y = 27; y < 38; y += 5) {
    ctx.moveTo(20 * s, y * s);
    ctx.lineTo(44 * s, y * s);
  }
  ctx.stroke();
  // Frame.
  for (const [w, color] of [[6, C.ink], [3, C.white]]) {
    ctx.lineWidth = w * s;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(20 * s, 40 * s);
    ctx.lineTo(20 * s, 22 * s);
    ctx.lineTo(44 * s, 22 * s);
    ctx.lineTo(44 * s, 40 * s);
    ctx.stroke();
  }
  // Arrows pointing out.
  for (const dir of [-1, 1]) {
    const x0 = 32 + dir * 14;
    const tip = 32 + dir * 25;
    const arrow = [
      { x: x0, y: 46 }, { x: tip - dir * 6, y: 46 }, { x: tip - dir * 6, y: 42 },
      { x: tip, y: 49 }, { x: tip - dir * 6, y: 56 }, { x: tip - dir * 6, y: 52 }, { x: x0, y: 52 },
    ];
    ctx.beginPath();
    arrow.forEach((p, i) => (i ? ctx.lineTo(p.x * s, p.y * s) : ctx.moveTo(p.x * s, p.y * s)));
    ctx.closePath();
    ctx.fillStyle = C.p2;
    ctx.fill();
    ctx.lineWidth = 2.5 * s;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
  }
}

function drawSoap(ctx, size) {
  const s = size / 64;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5 * s;
  ctx.strokeStyle = C.ink;
  ctx.save();
  ctx.translate(32 * s, 38 * s);
  ctx.rotate(-0.25);
  roundRect(ctx, -22 * s, -12 * s, 44 * s, 26 * s, 11 * s);
  ctx.fillStyle = '#ff7ac0';
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, -16 * s, -8 * s, 32 * s, 12 * s, 6 * s);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.fill();
  ctx.restore();
  // Bubbles.
  for (const [x, y, r] of [[18, 14, 7], [32, 8, 5], [44, 16, 6], [50, 6, 3.5]]) {
    circle(ctx, x * s, y * s, r * s);
    ctx.fillStyle = 'rgba(220, 245, 255, 0.85)';
    ctx.fill();
    ctx.lineWidth = 2 * s;
    ctx.stroke();
    circle(ctx, (x - r * 0.35) * s, (y - r * 0.35) * s, r * 0.28 * s);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }
}

// Green mushroom with white spots and an up arrow: "you get bigger".
function drawMushroom(ctx, size) {
  const s = size / 64;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5 * s;
  ctx.strokeStyle = C.ink;
  // Stem with a little face.
  roundRect(ctx, 22 * s, 32 * s, 20 * s, 24 * s, 7 * s);
  ctx.fillStyle = '#fff1d6';
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = C.ink;
  for (const x of [28, 36]) {
    roundRect(ctx, (x - 1.5) * s, 39 * s, 3 * s, 7 * s, 1.5 * s);
    ctx.fill();
  }
  // Cap.
  ctx.beginPath();
  ctx.moveTo(6 * s, 36 * s);
  ctx.quadraticCurveTo(6 * s, 6 * s, 32 * s, 6 * s);
  ctx.quadraticCurveTo(58 * s, 6 * s, 58 * s, 36 * s);
  ctx.closePath();
  ctx.fillStyle = '#3ddc84';
  ctx.fill();
  ctx.stroke();
  // Spots.
  ctx.fillStyle = '#ffffff';
  for (const [x, y, r] of [[32, 17, 6], [16, 28, 4.5], [48, 28, 4.5]]) {
    circle(ctx, x * s, y * s, r * s);
    ctx.fill();
    ctx.lineWidth = 2 * s;
    ctx.stroke();
  }
  // Up arrow badge.
  circle(ctx, 52 * s, 50 * s, 10 * s);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  arrow(ctx, 52 * s, 50 * s, 6 * s, -1);
}

// Purple potion bottle with a down arrow: "your rival gets smaller".
function drawShrinkPotion(ctx, size) {
  const s = size / 64;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 3.5 * s;
  ctx.strokeStyle = C.ink;
  // Neck and cork.
  roundRect(ctx, 25 * s, 4 * s, 14 * s, 9 * s, 3 * s);
  ctx.fillStyle = '#c98a4b';
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, 26 * s, 12 * s, 12 * s, 12 * s, 2 * s);
  ctx.fillStyle = '#e6dcff';
  ctx.fill();
  ctx.stroke();
  // Round flask.
  circle(ctx, 32 * s, 40 * s, 19 * s);
  ctx.fillStyle = '#e6dcff';
  ctx.fill();
  ctx.stroke();
  // Liquid.
  ctx.save();
  circle(ctx, 32 * s, 40 * s, 17 * s);
  ctx.clip();
  ctx.fillStyle = '#9b5cff';
  ctx.fillRect(10 * s, 36 * s, 44 * s, 26 * s);
  ctx.restore();
  // Shine.
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3 * s;
  ctx.beginPath();
  ctx.arc(32 * s, 40 * s, 12 * s, Math.PI * 1.1, Math.PI * 1.45);
  ctx.stroke();
  // Down arrow badge.
  ctx.strokeStyle = C.ink;
  circle(ctx, 52 * s, 50 * s, 10 * s);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.lineWidth = 2.5 * s;
  ctx.stroke();
  arrow(ctx, 52 * s, 50 * s, 6 * s, 1);
}

// Small filled arrow centred on (x, y): dir -1 points up, 1 points down.
function arrow(ctx, x, y, r, dir) {
  ctx.beginPath();
  ctx.moveTo(x, y + dir * r);
  ctx.lineTo(x - r, y - dir * r * 0.1);
  ctx.lineTo(x - r * 0.4, y - dir * r * 0.1);
  ctx.lineTo(x - r * 0.4, y - dir * r);
  ctx.lineTo(x + r * 0.4, y - dir * r);
  ctx.lineTo(x + r * 0.4, y - dir * r * 0.1);
  ctx.lineTo(x + r, y - dir * r * 0.1);
  ctx.closePath();
  ctx.fillStyle = C.ink;
  ctx.fill();
}

// Red and white bullseye painted on the grass under each power-up: "hit this with the ball".
function drawTarget(ctx, size) {
  const c = size / 2;
  const r = c - 4 * S;
  const rings = [C.p2, C.white, C.p2, C.white, C.p2];
  rings.forEach((color, i) => {
    circle(ctx, c, c, r * (1 - i / rings.length));
    ctx.fillStyle = color;
    ctx.fill();
  });
  circle(ctx, c, c, r);
  ctx.lineWidth = 3 * S;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
}

// Robot head for the "VS BOT" menu card.
// The career mode's coach: a little person in a suit, white shirt and red tie.
function drawCoach(ctx, w) {
  const cx = w / 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 7;

  // Body: the jacket, shoulders wide, narrowing to the waist.
  ctx.beginPath();
  ctx.moveTo(cx - 60, 176);
  ctx.quadraticCurveTo(cx - 64, 112, cx - 30, 100);
  ctx.lineTo(cx + 30, 100);
  ctx.quadraticCurveTo(cx + 64, 112, cx + 60, 176);
  ctx.closePath();
  ctx.fillStyle = '#26315f';
  ctx.fill();
  ctx.stroke();
  // Shirt (a white V) and the tie.
  ctx.beginPath();
  ctx.moveTo(cx - 20, 101);
  ctx.lineTo(cx, 146);
  ctx.lineTo(cx + 20, 101);
  ctx.closePath();
  ctx.fillStyle = C.white;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 7, 104);
  ctx.lineTo(cx + 7, 104);
  ctx.lineTo(cx + 9, 134);
  ctx.lineTo(cx, 146);
  ctx.lineTo(cx - 9, 134);
  ctx.closePath();
  ctx.fillStyle = C.p2;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
  // Lapels.
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 22, 101);
  ctx.lineTo(cx - 6, 150);
  ctx.moveTo(cx + 22, 101);
  ctx.lineTo(cx + 6, 150);
  ctx.stroke();

  // Head, ears and hair.
  ctx.lineWidth = 6;
  for (const side of [-1, 1]) {
    circle(ctx, cx + side * 33, 62, 9);
    ctx.fillStyle = '#f5c9a0';
    ctx.fill();
    ctx.stroke();
  }
  circle(ctx, cx, 58, 34);
  ctx.fillStyle = '#f5c9a0';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 33, 54);
  ctx.quadraticCurveTo(cx - 30, 18, cx + 4, 22);
  ctx.quadraticCurveTo(cx + 34, 24, cx + 33, 54);
  ctx.quadraticCurveTo(cx + 18, 38, cx - 6, 40);
  ctx.quadraticCurveTo(cx - 24, 42, cx - 33, 54);
  ctx.closePath();
  ctx.fillStyle = '#4a2c1a';
  ctx.fill();
  ctx.stroke();
  // Face: eyes and a confident smile.
  ctx.fillStyle = C.ink;
  for (const side of [-1, 1]) {
    circle(ctx, cx + side * 12, 62, 4.5);
    ctx.fill();
  }
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, 70, 11, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();
}

// The league's icon: a little standings table (header, five rows with a crest and points).
function drawStandings(ctx, w, h) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = C.ink;
  roundRect(ctx, 10, 16, w - 20, h - 22, 16);
  ctx.fillStyle = C.ink;
  ctx.fill();
  roundRect(ctx, 10, 10, w - 20, h - 22, 16);
  ctx.fillStyle = C.white;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();
  // Header.
  ctx.save();
  roundRect(ctx, 10, 10, w - 20, h - 22, 16);
  ctx.clip();
  ctx.fillStyle = C.purple;
  ctx.fillRect(10, 10, w - 20, 30);
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10, 40);
  ctx.lineTo(w - 10, 40);
  ctx.stroke();
  // Rows: the leader in yellow, then the rest; a crest, a name bar and the points.
  const crests = [C.p2, C.p1, C.cyan, C.pink, '#2ecc71'];
  const rowH = (h - 22 - 30 - 12) / 5;
  crests.forEach((crest, i) => {
    const y = 46 + i * rowH;
    if (i === 0) {
      ctx.fillStyle = C.yellow;
      ctx.fillRect(16, y, w - 32, rowH - 3);
    }
    circle(ctx, 32, y + rowH / 2 - 1, 7);
    ctx.fillStyle = crest;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#9aa3c7';
    roundRect(ctx, 46, y + rowH / 2 - 5, 70 - i * 6, 9, 4);
    ctx.fill();
    ctx.fillStyle = C.ink;
    roundRect(ctx, w - 50, y + rowH / 2 - 5, 26, 9, 4);
    ctx.fill();
  });
}

// The nations cup's icon: a golden world cup, a globe held up by spiralling arms on a
// green-banded base.
function drawWorldCup(ctx, w, h) {
  const cx = w / 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
  const gold = ctx.createLinearGradient(cx - 50, 0, cx + 50, 0);
  gold.addColorStop(0, '#e0a325');
  gold.addColorStop(0.45, '#ffe066');
  gold.addColorStop(1, '#c98a12');

  // Base: gold with two green bands.
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(cx - 40, h - 10);
  ctx.lineTo(cx - 34, h - 52);
  ctx.lineTo(cx + 34, h - 52);
  ctx.lineTo(cx + 40, h - 10);
  ctx.closePath();
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#1f9d55';
  for (const y of [h - 44, h - 28]) {
    ctx.fillRect(cx - 36, y, 72, 8);
    ctx.strokeRect(cx - 36, y, 72, 8);
  }

  // Body: two arms rising and opening up to hold the globe.
  ctx.beginPath();
  ctx.moveTo(cx - 30, h - 52);
  ctx.bezierCurveTo(cx - 14, h - 90, cx - 50, h - 110, cx - 38, 78);
  ctx.lineTo(cx + 38, 78);
  ctx.bezierCurveTo(cx + 50, h - 110, cx + 14, h - 90, cx + 30, h - 52);
  ctx.closePath();
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.stroke();
  // The spiral lines of the arms.
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 12, h - 54);
  ctx.bezierCurveTo(cx + 18, h - 88, cx - 26, h - 100, cx - 8, 84);
  ctx.moveTo(cx + 12, h - 54);
  ctx.bezierCurveTo(cx - 18, h - 88, cx + 26, h - 100, cx + 8, 84);
  ctx.stroke();

  // The globe on top.
  circle(ctx, cx, 50, 38);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.ellipse(cx, 50, 16, 38, 0, 0, Math.PI * 2);
  ctx.moveTo(cx - 37, 50);
  ctx.lineTo(cx + 37, 50);
  ctx.moveTo(cx - 32, 32);
  ctx.quadraticCurveTo(cx, 26, cx + 32, 32);
  ctx.moveTo(cx - 32, 68);
  ctx.quadraticCurveTo(cx, 74, cx + 32, 68);
  ctx.stroke();
  // Shine.
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.beginPath();
  ctx.ellipse(cx - 16, 34, 6, 11, -0.6, 0, Math.PI * 2);
  ctx.fill();
}

// The editor's badge: a round button with a pencil across it.
function drawPencilBadge(ctx, w) {
  const cx = w / 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
  circle(ctx, cx, cx + 4, 66);
  ctx.fillStyle = C.ink;
  ctx.fill();
  circle(ctx, cx, cx, 66);
  ctx.fillStyle = C.white;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();

  // The pencil, tilted 45 degrees: eraser, metal band, yellow body, wood and lead.
  ctx.save();
  ctx.translate(cx, cx);
  ctx.rotate(-Math.PI / 4);
  ctx.lineWidth = 5;
  const half = 15;
  roundRect(ctx, -70 + 14, -half, 22, half * 2, 6);
  ctx.fillStyle = C.pink;
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c9c9d6';
  ctx.fillRect(-70 + 34, -half, 12, half * 2);
  ctx.strokeRect(-70 + 34, -half, 12, half * 2);
  ctx.fillStyle = C.yellow;
  ctx.fillRect(-24, -half, 58, half * 2);
  ctx.strokeRect(-24, -half, 58, half * 2);
  ctx.beginPath();
  ctx.moveTo(34, -half);
  ctx.lineTo(60, 0);
  ctx.lineTo(34, half);
  ctx.closePath();
  ctx.fillStyle = '#f3d6a8';
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(52, -4);
  ctx.lineTo(60, 0);
  ctx.lineTo(52, 4);
  ctx.closePath();
  ctx.fillStyle = C.ink;
  ctx.fill();
  ctx.restore();
}

function drawRobot(ctx, w) {
  const cx = w / 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;

  // Antenna.
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(cx, 44);
  ctx.lineTo(cx, 18);
  ctx.stroke();
  circle(ctx, cx, 16, 11);
  ctx.fillStyle = C.pink;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.stroke();

  // Ears.
  for (const side of [-1, 1]) {
    roundRect(ctx, cx + side * 62 - 10, 74, 20, 36, 6);
    ctx.fillStyle = C.purple;
    ctx.fill();
    ctx.stroke();
  }

  // Head.
  const metal = ctx.createLinearGradient(0, 40, 0, 150);
  metal.addColorStop(0, '#e3ebff');
  metal.addColorStop(1, '#93a6dc');
  roundRect(ctx, cx - 54, 40, 108, 104, 24);
  ctx.fillStyle = metal;
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.stroke();

  // Visor with glowing eyes.
  roundRect(ctx, cx - 40, 58, 80, 42, 16);
  ctx.fillStyle = C.ink;
  ctx.fill();
  for (const side of [-1, 1]) {
    circle(ctx, cx + side * 19, 79, 10);
    ctx.fillStyle = C.cyan;
    ctx.fill();
    circle(ctx, cx + side * 19 - 3, 75, 3.5);
    ctx.fillStyle = C.white;
    ctx.fill();
  }

  // Grill mouth.
  roundRect(ctx, cx - 24, 112, 48, 18, 6);
  ctx.fillStyle = C.white;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.lineWidth = 3;
  for (const dx of [-8, 8]) {
    ctx.beginPath();
    ctx.moveTo(cx + dx, 114);
    ctx.lineTo(cx + dx, 128);
    ctx.stroke();
  }

  // Shine.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.beginPath();
  ctx.ellipse(cx - 34, 52, 10, 5, -0.4, 0, Math.PI * 2);
  ctx.fill();
}

// Little chili pepper: the bot difficulty is shown as 1, 2 or 3 of them.
function drawChili(ctx, w, h) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;

  // Body, curving down to the tip.
  ctx.beginPath();
  ctx.moveTo(w * 0.4, h * 0.3);
  ctx.bezierCurveTo(w * 0.08, h * 0.38, w * 0.06, h * 0.78, w * 0.26, h * 0.94);
  ctx.bezierCurveTo(w * 0.42, h * 0.86, w * 0.86, h * 0.64, w * 0.74, h * 0.3);
  ctx.closePath();
  ctx.fillStyle = '#ff3b30';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(w * 0.36, h * 0.5, w * 0.06, h * 0.13, 0.3, 0, Math.PI * 2);
  ctx.fill();

  // Stem and cap.
  for (const [width, color] of [[11, C.ink], [5, '#3dd68c']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(w * 0.56, h * 0.3);
    ctx.quadraticCurveTo(w * 0.56, h * 0.12, w * 0.76, h * 0.07);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.ellipse(w * 0.57, h * 0.3, w * 0.2, h * 0.07, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#3dd68c';
  ctx.fill();
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 5;
  ctx.stroke();
}

function drawTrophy(ctx, w, h) {
  const cx = w / 2;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 8;
  ctx.strokeStyle = C.ink;
  const gold = ctx.createLinearGradient(0, 0, w, 0);
  gold.addColorStop(0, '#f7b500');
  gold.addColorStop(0.45, '#ffe680');
  gold.addColorStop(1, '#e09a00');

  // Handles.
  for (const side of [-1, 1]) {
    ctx.beginPath();
    ctx.ellipse(cx + side * 78, 80, 34, 44, 0, 0, Math.PI * 2);
    ctx.lineWidth = 22;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
    ctx.lineWidth = 12;
    ctx.strokeStyle = '#f7c600';
    ctx.stroke();
  }

  // Cup.
  ctx.lineWidth = 8;
  ctx.strokeStyle = C.ink;
  ctx.beginPath();
  ctx.moveTo(cx - 80, 24);
  ctx.lineTo(cx + 80, 24);
  ctx.quadraticCurveTo(cx + 80, 150, cx + 18, 168);
  ctx.lineTo(cx + 18, 205);
  ctx.lineTo(cx - 18, 205);
  ctx.lineTo(cx - 18, 168);
  ctx.quadraticCurveTo(cx - 80, 150, cx - 80, 24);
  ctx.closePath();
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.stroke();

  // Base.
  roundRect(ctx, cx - 62, 205, 124, 30, 6);
  ctx.fillStyle = gold;
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, cx - 82, 235, 164, 46, 8);
  ctx.fillStyle = C.purple;
  ctx.fill();
  ctx.stroke();

  // Shine and a star.
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(cx - 40, 70, 12, 34, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.white;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const rr = i % 2 ? 9 : 22;
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    ctx.lineTo(cx + 10 + Math.cos(a) * rr, 88 + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.stroke();
}

// (Exported, like drawBurst, to draw the app icon at full size: docs/play-store.md.)
export function drawBall(ctx, size) {
  const c = size / 2;
  const r = BALL_R * S;

  circle(ctx, c, c, r);
  ctx.fillStyle = C.white;
  ctx.fill();

  ctx.save();
  circle(ctx, c, c, r);
  ctx.clip();
  ctx.fillStyle = C.ink;
  pentagon(ctx, c, c, r * 0.36, -Math.PI / 2);
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI / 2 + Math.PI / 5 + (i * 2 * Math.PI) / 5;
    pentagon(ctx, c + Math.cos(ang) * r * 0.98, c + Math.sin(ang) * r * 0.98, r * 0.32, ang + Math.PI / 2);
    // Seams from the centre patch to the outer ones.
    ctx.beginPath();
    ctx.moveTo(c + Math.cos(ang) * r * 0.32, c + Math.sin(ang) * r * 0.32);
    ctx.lineTo(c + Math.cos(ang) * r * 0.7, c + Math.sin(ang) * r * 0.7);
    ctx.lineWidth = 1.5 * S;
    ctx.strokeStyle = C.ink;
    ctx.stroke();
  }
  const shade = ctx.createRadialGradient(c - r * 0.4, c - r * 0.4, r * 0.2, c, c, r * 1.1);
  shade.addColorStop(0, 'rgba(255, 255, 255, 0)');
  shade.addColorStop(1, 'rgba(16, 19, 26, 0.35)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, size, size);
  ctx.restore();

  circle(ctx, c, c, r);
  ctx.lineWidth = 2.5 * S;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
}

function pentagon(ctx, x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = rot + (i * 2 * Math.PI) / 5;
    ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
}

export function drawBurst(ctx, size) {
  const c = size / 2;
  const star = (outer, inner, points) => {
    ctx.beginPath();
    for (let i = 0; i < points * 2; i++) {
      const r = i % 2 ? inner : outer;
      const a = (i * Math.PI) / points - Math.PI / 2;
      ctx.lineTo(c + Math.cos(a) * r, c + Math.sin(a) * r);
    }
    ctx.closePath();
  };
  star(c - 6, (c - 6) * 0.5, 11);
  ctx.fillStyle = C.yellow;
  ctx.fill();
  ctx.lineJoin = 'round';
  ctx.lineWidth = 5;
  ctx.strokeStyle = C.ink;
  ctx.stroke();
  star((c - 6) * 0.6, (c - 6) * 0.32, 11);
  ctx.fillStyle = '#fff6b0';
  ctx.fill();
}

// ---------- the trophies of the continental cups (menu rows), each one shaped a bit like
// the real one so they don't all look the same ----------

function silverGradient(ctx, cx, half) {
  const g = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
  g.addColorStop(0, '#8e99a8');
  g.addColorStop(0.45, '#f5f8fc');
  g.addColorStop(1, '#7d8898');
  return g;
}

function goldGradient(ctx, cx, half) {
  const g = ctx.createLinearGradient(cx - half, 0, cx + half, 0);
  g.addColorStop(0, '#e0a325');
  g.addColorStop(0.45, '#ffe066');
  g.addColorStop(1, '#c98a12');
  return g;
}

function fillStroke(ctx, fill, width = 6) {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = width;
  ctx.stroke();
}

function trophyStyle(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
}

// Copa Libertad: a silver cup with a player on top, on a tall wooden base covered in
// little plaques.
function drawLibCup(ctx, w, h) {
  const cx = w / 2;
  trophyStyle(ctx);
  const silver = silverGradient(ctx, cx, 36);
  // Wooden base with two rows of little plaques.
  ctx.beginPath();
  ctx.moveTo(cx - 50, h - 8);
  ctx.lineTo(cx - 44, h - 58);
  ctx.lineTo(cx + 44, h - 58);
  ctx.lineTo(cx + 50, h - 8);
  ctx.closePath();
  const wood = ctx.createLinearGradient(cx - 50, 0, cx + 50, 0);
  wood.addColorStop(0, '#5a2f14');
  wood.addColorStop(0.5, '#8f5026');
  wood.addColorStop(1, '#4a260f');
  fillStroke(ctx, wood);
  ctx.lineWidth = 2;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 5; col++) {
      const x = cx - 40 + col * 16.5;
      const y = h - 50 + row * 19;
      ctx.fillStyle = '#e3e7ee';
      ctx.fillRect(x, y, 12, 12);
      ctx.strokeRect(x, y, 12, 12);
    }
  }
  // Handles, behind the urn.
  ctx.lineWidth = 6;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 26, 66);
    ctx.bezierCurveTo(cx + dir * 50, 64, cx + dir * 50, 100, cx + dir * 24, 112);
    ctx.strokeStyle = C.ink;
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.strokeStyle = '#c9d0da';
    ctx.lineWidth = 4;
    ctx.stroke();
  }
  ctx.strokeStyle = C.ink;
  // The urn: a foot, a round body and a rim.
  ctx.beginPath();
  ctx.moveTo(cx - 20, h - 58);
  ctx.lineTo(cx - 8, h - 74);
  ctx.bezierCurveTo(cx - 40, h - 80, cx - 40, 78, cx - 28, 62);
  ctx.lineTo(cx + 28, 62);
  ctx.bezierCurveTo(cx + 40, 78, cx + 40, h - 80, cx + 8, h - 74);
  ctx.lineTo(cx + 20, h - 58);
  ctx.closePath();
  fillStroke(ctx, silver);
  ctx.beginPath();
  ctx.ellipse(cx, 62, 30, 7, 0, 0, Math.PI * 2);
  fillStroke(ctx, silver, 5);
  ctx.strokeStyle = 'rgba(255,255,255,0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx - 14, 76);
  ctx.quadraticCurveTo(cx - 22, 96, cx - 12, 114);
  ctx.stroke();
  ctx.strokeStyle = C.ink;
  // The player on the lid, kicking a ball.
  ctx.beginPath();
  ctx.moveTo(cx - 8, 58);
  ctx.lineTo(cx - 4, 40);
  ctx.lineTo(cx - 12, 32);
  ctx.lineTo(cx - 2, 28);
  ctx.lineTo(cx + 10, 22);
  ctx.lineTo(cx + 6, 36);
  ctx.lineTo(cx + 16, 50);
  ctx.lineTo(cx + 8, 54);
  ctx.lineTo(cx + 2, 44);
  ctx.lineTo(cx + 2, 58);
  ctx.closePath();
  fillStroke(ctx, silver, 4);
  circle(ctx, cx + 1, 18, 8);
  fillStroke(ctx, silver, 4);
  circle(ctx, cx + 22, 52, 6);
  fillStroke(ctx, '#ffffff', 3.5);
}

// Copa Sudamérica: a tall, thin silver vase with a gold band, on a black base.
function drawSudCup(ctx, w, h) {
  const cx = w / 2;
  trophyStyle(ctx);
  const silver = silverGradient(ctx, cx, 34);
  ctx.beginPath();
  ctx.moveTo(cx - 38, h - 8);
  ctx.lineTo(cx - 32, h - 40);
  ctx.lineTo(cx + 32, h - 40);
  ctx.lineTo(cx + 38, h - 8);
  ctx.closePath();
  fillStroke(ctx, '#2b2b33');
  ctx.fillStyle = goldGradient(ctx, cx, 32);
  ctx.fillRect(cx - 34, h - 30, 68, 8);
  ctx.lineWidth = 3;
  ctx.strokeRect(cx - 34, h - 30, 68, 8);
  // Thin vase: a narrow stem that opens into a tall cup.
  ctx.beginPath();
  ctx.moveTo(cx - 18, h - 40);
  ctx.lineTo(cx - 8, h - 70);
  ctx.bezierCurveTo(cx - 34, h - 90, cx - 30, 50, cx - 22, 18);
  ctx.lineTo(cx + 22, 18);
  ctx.bezierCurveTo(cx + 30, 50, cx + 34, h - 90, cx + 8, h - 70);
  ctx.lineTo(cx + 18, h - 40);
  ctx.closePath();
  fillStroke(ctx, silver);
  ctx.beginPath();
  ctx.ellipse(cx, 18, 24, 6, 0, 0, Math.PI * 2);
  fillStroke(ctx, silver, 5);
  // Gold band and two small handles.
  ctx.fillStyle = goldGradient(ctx, cx, 30);
  ctx.beginPath();
  ctx.rect(cx - 29, 70, 58, 12);
  fillStroke(ctx, goldGradient(ctx, cx, 30), 4);
  ctx.lineWidth = 6;
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 24, 34);
    ctx.bezierCurveTo(cx + dir * 46, 36, cx + dir * 46, 74, cx + dir * 28, 92);
    ctx.stroke();
  }
}

// Copa de Campeones: the silver cup with the two huge "ears".
function drawUclCup(ctx, w, h) {
  const cx = w / 2;
  trophyStyle(ctx);
  const silver = silverGradient(ctx, cx, 44);
  // The ears, behind the body.
  for (const dir of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(cx + dir * 22, 26);
    ctx.bezierCurveTo(cx + dir * 78, 10, cx + dir * 80, 96, cx + dir * 24, 112);
    ctx.bezierCurveTo(cx + dir * 58, 92, cx + dir * 58, 36, cx + dir * 22, 40);
    ctx.closePath();
    fillStroke(ctx, silver, 5);
  }
  // Base.
  ctx.beginPath();
  ctx.moveTo(cx - 36, h - 8);
  ctx.lineTo(cx - 28, h - 34);
  ctx.lineTo(cx + 28, h - 34);
  ctx.lineTo(cx + 36, h - 8);
  ctx.closePath();
  fillStroke(ctx, silver);
  // Body: a big rounded cup on a short stem.
  ctx.beginPath();
  ctx.moveTo(cx - 12, h - 34);
  ctx.lineTo(cx - 8, h - 56);
  ctx.bezierCurveTo(cx - 44, h - 66, cx - 40, 30, cx - 28, 18);
  ctx.lineTo(cx + 28, 18);
  ctx.bezierCurveTo(cx + 40, 30, cx + 44, h - 66, cx + 8, h - 56);
  ctx.lineTo(cx + 12, h - 34);
  ctx.closePath();
  fillStroke(ctx, silver);
  ctx.beginPath();
  ctx.ellipse(cx, 18, 30, 7, 0, 0, Math.PI * 2);
  fillStroke(ctx, silver, 5);
  // A shine down the body.
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 16, 36);
  ctx.quadraticCurveTo(cx - 24, 70, cx - 12, 104);
  ctx.stroke();
}

// Copa Europa: a wide silver cup with no handles, flared like a bowl, on a tall foot.
function drawUelCup(ctx, w, h) {
  const cx = w / 2;
  trophyStyle(ctx);
  const silver = silverGradient(ctx, cx, 50);
  // Foot: a wide round step and a column.
  ctx.beginPath();
  ctx.moveTo(cx - 44, h - 8);
  ctx.lineTo(cx - 36, h - 30);
  ctx.lineTo(cx + 36, h - 30);
  ctx.lineTo(cx + 44, h - 8);
  ctx.closePath();
  fillStroke(ctx, silver);
  ctx.beginPath();
  ctx.moveTo(cx - 20, h - 30);
  ctx.lineTo(cx - 12, h - 76);
  ctx.lineTo(cx + 12, h - 76);
  ctx.lineTo(cx + 20, h - 30);
  ctx.closePath();
  fillStroke(ctx, silver);
  // Knot in the column.
  ctx.beginPath();
  ctx.ellipse(cx, h - 66, 20, 8, 0, 0, Math.PI * 2);
  fillStroke(ctx, goldGradient(ctx, cx, 20), 4);
  // The bowl: wide mouth, rounded bottom.
  ctx.beginPath();
  ctx.moveTo(cx - 14, h - 76);
  ctx.bezierCurveTo(cx - 60, h - 90, cx - 64, 56, cx - 56, 30);
  ctx.lineTo(cx + 56, 30);
  ctx.bezierCurveTo(cx + 64, 56, cx + 60, h - 90, cx + 14, h - 76);
  ctx.closePath();
  fillStroke(ctx, silver);
  ctx.beginPath();
  ctx.ellipse(cx, 30, 57, 11, 0, 0, Math.PI * 2);
  fillStroke(ctx, silver, 5);
  // The engraved band around the bowl.
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 54, 56);
  ctx.quadraticCurveTo(cx, 66, cx + 54, 56);
  ctx.moveTo(cx - 50, 72);
  ctx.quadraticCurveTo(cx, 82, cx + 50, 72);
  ctx.stroke();
}

// The first match's hand (src/game/FirstMatch.js): a cartoon glove pointing up and to the
// left, with the wrist in the game's bright green.
export function handTexture(scene) {
  const key = 'tutorial-hand';
  if (scene.textures.exists(key)) return key;
  const { w, h, tipX, tipY } = TUTORIAL.hand;
  const canvas = scene.textures.createCanvas(key, w, h);
  const ctx = canvas.context;
  const pill = (x, y, pw, ph, r) => {
    const p = new Path2D();
    p.roundRect(x, y, pw, ph, r);
    return p;
  };
  const thumb = new Path2D();
  thumb.addPath(pill(-17, -72, 36, 84, 18), new DOMMatrix().translate(-14, 128).rotate(-52));
  // Index finger, the three folded ones, palm and thumb; the fingertip is near 0, 0.
  const parts = [
    pill(-19, -8, 40, 120, 20), pill(17, 56, 36, 70, 18), pill(47, 66, 34, 66, 17),
    pill(75, 78, 30, 58, 15), pill(-19, 76, 124, 84, 34), thumb,
  ];
  const cuff = pill(-8, 150, 102, 38, 14);
  ctx.translate(tipX, tipY);
  ctx.rotate(-0.32);
  ctx.scale(1.35, 1.35);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 13;
  for (const p of [...parts, cuff]) ctx.stroke(p);
  ctx.fillStyle = C.yellow;
  ctx.fill(cuff);
  ctx.fillStyle = '#ffffff';
  for (const p of parts) ctx.fill(p);
  ctx.lineWidth = 5;
  for (const [x, y] of [[21, 84], [49, 92], [77, 92]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x, 116);
    ctx.stroke();
  }
  canvas.refresh();
  return key;
}
