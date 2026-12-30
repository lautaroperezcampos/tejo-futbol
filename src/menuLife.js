// What moves behind the menus: clouds drifting across the sky, a stadium wave in the stands
// and, on the cover, the two players passing the ball to each other. All of it is images
// that only change place (see Brush.js), and everything depends on the clock, so changing
// screens doesn't make the clouds jump.
import * as Phaser from 'phaser';
import { GAME_W, GAME_H, MENU_LIFE, PLAYER_R, PALETTE, MENU_STANDS } from './config.js';
import { CROWD_SKIN, FAN, fanFrame, kitTexture } from './art.js';
import { drawEyes } from './game/juice.js';
import Brush from './game/Brush.js';

// Runs fn(now) on every frame while the screen is open.
function everyFrame(scene, fn) {
  const tick = () => fn(performance.now());
  tick();
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => scene.events.off('update', tick));
}

// The sky and its clouds. top: the screen's top; k: the background's scale. clipH: only
// this much of it, from the top (the strip that hides a list's rows). Returns its images.
export function addSky(scene, top, k, { clipH = null, depth = 0 } = {}) {
  const height = clipH ?? GAME_H * k;
  const sky = scene.add.image(0, top, 'menuSky').setOrigin(0).setDepth(depth);
  sky.setScale(GAME_W / sky.width, k);
  if (clipH !== null) sky.setCrop(0, 0, sky.width, height / k);
  const { w, h, list, margin } = MENU_LIFE.clouds;
  const clouds = list.map((cloud) => {
    const scale = cloud.scale * k;
    const y = cloud.y * k;
    const image = scene.add.image(0, top + y, 'cloud').setOrigin(0).setScale(scale).setDepth(depth);
    if (clipH !== null) image.setCrop(0, 0, w, Math.max(0, Math.min(h, (height - y) / scale)));
    return { image, cloud, span: GAME_W + w * scale + margin, left: -w * scale };
  });
  everyFrame(scene, (now) => {
    for (const { image, cloud, span, left } of clouds) {
      image.x = left + ((cloud.x * span + (now / 1000) * cloud.speed) % span);
    }
  });
  return [sky, ...clouds.map((c) => c.image)];
}

// Fans of the stands that stand up when the wave goes past them.
export function addWave(scene, top, k) {
  const { fans, hop, width, everyMs, crossMs } = MENU_LIFE.wave;
  const { angle, y: standsY, h: standsH } = MENU_STANDS;
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const size = k / FAN.scale;
  const rand = new Phaser.Math.RandomDataGenerator(['stands']);
  const crowd = [];
  for (let i = 0; i < fans; i++) {
    // Along the stands (u) and across them (v), turned like the background's (drawMenuBg).
    const u = ((i + rand.frac()) / fans - 0.5) * GAME_W * 1.1;
    const v = standsY + 24 + rand.frac() * (standsH - 80) - GAME_H / 2;
    const x = GAME_W / 2 + (u * cos - v * sin) * k;
    const y = top + (GAME_H / 2 + u * sin + v * cos) * k;
    const color = rand.between(0, 6);
    const skin = rand.between(0, CROWD_SKIN.length - 1);
    const image = scene.add.image(x, y, 'fans', fanFrame(color, skin, true)).setScale(size).setRotation(angle).setVisible(false);
    crowd.push({ image, x, y });
  }
  crowd.sort((a, b) => a.y - b.y).forEach(({ image }) => scene.children.bringToTop(image));
  everyFrame(scene, (now) => {
    const wave = -width + ((now % everyMs) / crossMs) * (GAME_W + width * 2);
    for (const fan of crowd) {
      const d = Math.abs(fan.x - wave) / width;
      fan.image.setVisible(d < 1);
      if (d < 1) fan.image.y = fan.y - Math.cos((d * Math.PI) / 2) * hop * k;
    }
  });
}

// The cover's two players passing the ball. y: where they stand; roof: the highest the ball
// can go (the button above them). Returns
// { setVisible }: they're only there while the cover is showing.
export function addKickAbout(scene, y, roof) {
  const { gap, scale, passMs, arc, lean } = MENU_LIFE.kickAbout;
  const r = PLAYER_R * scale;
  const highest = Math.max(1, y - roof - r * 0.6);
  const shadows = new Brush(scene, 0);
  const players = ['p1', 'p2'].map((key, i) => ({
    side: i ? 1 : -1,
    x: GAME_W / 2 + (i ? gap : -gap),
    y,
    size: scale,
    image: scene.add.image(0, 0, kitTexture(scene, { pattern: 'solid', colors: [PALETTE[key]] }, '', PLAYER_R)),
  }));
  const ball = scene.add.image(0, 0, 'ball');
  const eyes = new Brush(scene, 0);
  const at = { x: 0, y: 0 };
  let visible = true;

  everyFrame(scene, (now) => {
    shadows.clear();
    eyes.clear();
    if (!visible) return;
    const pass = Math.floor(now / passMs);
    const f = (now % passMs) / passMs;
    const from = players[pass % 2];
    const to = players[(pass + 1) % 2];
    const start = from.x - from.side * r;
    const end = to.x - to.side * r;
    at.x = start + (end - start) * f;
    // Some passes go along the ground and others are lobbed.
    at.y = y - 4 * f * (1 - f) * Math.min(highest, arc[pass % arc.length]);
    ball.setPosition(at.x, at.y).setScale((scale / FAN.scale) * 1.1).setRotation(now / 160);
    const air = (y - at.y) / Math.max(...arc);
    shadows.fillStyle(0x000000, 0.28 - air * 0.14);
    shadows.fillCircle(at.x, y + r * 0.8, r * (0.34 - air * 0.12));

    for (const p of players) {
      // The one who has just kicked lunges forward; the other gets ready with little hops.
      const kick = p === from ? Math.max(0, 1 - f * 4) : 0;
      const ready = p === to ? Math.abs(Math.sin(f * Math.PI * 2)) : 0;
      const px = p.x - p.side * kick * lean;
      const py = y - ready * r * 0.18;
      p.image.setPosition(px, py).setScale((scale / FAN.scale) * (1 + kick * 0.12), (scale / FAN.scale) * (1 - kick * 0.1));
      shadows.fillStyle(0x000000, 0.26);
      shadows.fillCircle(px, y + r * 0.34, r * 0.98);
      p.nextBlink ??= now + 1500 + Math.random() * 2000;
      drawEyes(eyes, { ...p, x: px, y: py }, at, now, 'normal');
      if (now > p.nextBlink + 120) p.nextBlink = now + 2000 + Math.random() * 3000;
    }
  });
  return {
    setVisible(on) {
      visible = on;
      for (const image of [ball, ...players.map((p) => p.image)]) image.setVisible(on);
    },
  };
}
