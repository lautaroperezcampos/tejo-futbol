// The little prizes: numbers that count up, confetti and how a trophy comes in. Used by the
// end of a match, the table after it and the champion's screen. Numbers in REWARDS.
import * as Phaser from 'phaser';
import { COLORS, GAME_W, GAME_H, REWARDS } from './config.js';
import { sfx } from './sound.js';

// Counts a text from `from` to `to`, with a tick for each new number (not every one if there
// are many) and a little pop at the end. format: number -> text.
export function countUp(scene, text, from, to, { delay = 0, format = String, sound = false, duration = REWARDS.countMs } = {}) {
  let shown = from;
  text.setText(format(from));
  if (from === to) return;
  const { scaleX, scaleY } = text;
  scene.tweens.addCounter({
    from, to, delay, duration, ease: 'Sine.Out',
    onUpdate: (tween) => {
      const value = Math.round(tween.getValue());
      if (value === shown || !text.scene) return;
      shown = value;
      text.setText(format(value));
      if (sound) sfx.tick();
    },
    onComplete: () => {
      if (!text.scene) return;
      text.setText(format(to));
      scene.tweens.add({ targets: text, scaleX: scaleX * 1.3, scaleY: scaleY * 1.3, duration: 110, yoyo: true, ease: 'Sine.Out' });
    },
  });
}

// Confetti falling over the whole screen. add: puts each piece where it belongs (a
// container, for example).
export function confettiRain(scene, { pieces = 40, add = (piece) => piece, top = -20, bottom = GAME_H + 20 } = {}) {
  const colors = [COLORS.pink, COLORS.yellow, COLORS.cyan, COLORS.p1, 0xffffff];
  for (let i = 0; i < pieces; i++) {
    const piece = scene.add.rectangle(Phaser.Math.Between(0, GAME_W), top, 9, 15, Phaser.Utils.Array.GetRandom(colors))
      .setStrokeStyle(2, COLORS.ink);
    add(piece);
    scene.tweens.add({
      targets: piece,
      y: bottom,
      x: piece.x + Phaser.Math.Between(-120, 120),
      angle: Phaser.Math.Between(-720, 720),
      duration: Phaser.Math.Between(1800, 3000),
      onComplete: () => piece.destroy(),
    });
  }
}

// The champion's trophy: it drops in from above and bounces, the burst opens behind it when it
// lands and then it twinkles. after: things that pop in one by one once it's there. add:
// puts the sparkles in the screen's container.
export function trophyEntrance(scene, trophy, burst, after, add) {
  const { dropMs, popMs, popGap, sparkMs } = REWARDS.trophy;
  const { x, y } = trophy;
  const size = burst.scale;
  trophy.y = y - 900;
  burst.setScale(0);
  scene.tweens.add({ targets: trophy, y, duration: dropMs, ease: 'Bounce.Out' });
  const landed = dropMs * 0.36; // the first time it touches down
  scene.tweens.add({ targets: burst, scale: size, delay: landed, duration: 420, ease: 'Back.Out' });
  scene.time.delayedCall(landed, () => sfx.post());
  after.forEach((obj, i) => {
    const { scaleX, scaleY } = obj;
    obj.setScale(0);
    scene.tweens.add({ targets: obj, scaleX, scaleY, delay: landed + 250 + i * popGap, duration: popMs, ease: 'Back.Out' });
  });
  scene.time.addEvent({
    delay: sparkMs, startAt: 0, loop: true,
    callback: () => {
      if (!trophy.scene || scene.tweens.isTweening(trophy)) return;
      const spark = scene.add.image(
        x + Phaser.Math.Between(-0.42 * trophy.displayWidth, 0.42 * trophy.displayWidth),
        y + Phaser.Math.Between(-0.45 * trophy.displayHeight, 0.3 * trophy.displayHeight),
        'spark',
      ).setScale(0);
      add(spark);
      scene.tweens.add({
        targets: spark, scale: Phaser.Math.FloatBetween(0.5, 1), angle: 90, duration: 260, yoyo: true, ease: 'Sine.Out',
        onComplete: () => spark.destroy(),
      });
    },
  });
}
