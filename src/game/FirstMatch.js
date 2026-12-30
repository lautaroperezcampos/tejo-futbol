// The first match on a phone: before the first kickoff, a gloved hand shows the three
// controls one by one, without words: the joystick (go to the ball), KICK and DASH. Each step
// waits for the player to do it; the hand steps aside while they're touching the control and
// comes back if they stop. It's shown once (KEY), and SALTAR leaves it at any time.
import { GAME_W, FIELD, BALL_R, KICK, COLORS, CENTER_X, MID_Y, TUTORIAL } from '../config.js';
import { button, bake } from '../ui.js';
import { handTexture } from '../art.js';
import { sfx } from '../sound.js';
import { vibrate } from '../mobile.js';
import { t } from '../i18n.js';
import Brush from './Brush.js';

const KEY = 'tejo-futbol-primer-partido';
const STEPS = ['joy', 'kick', 'dash'];

export function needsFirstMatch() {
  try {
    return localStorage.getItem(KEY) !== '1';
  } catch {
    return false; // private mode: it would come back in every match
  }
}

function remember() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    // Nothing to do: needsFirstMatch() is false without storage.
  }
}

const smooth = (v) => {
  const c = Math.min(1, Math.max(0, v));
  return c * c * (3 - 2 * c);
};

export default class FirstMatch {
  // done(): called once, when the match can start.
  constructor(scene, done) {
    this.scene = scene;
    this.done = done;
    this.pad = scene.touchPad;
    this.step = 0;
    this.ms = 0; // time in this step
    this.idle = TUTORIAL.idleMs; // since the player last touched the step's control
    this.wonAt = null;
    this.alpha = 0;

    // In the world, under the players and the ball: only the grass gets dark.
    this.shade = scene.add.rectangle(CENTER_X, (FIELD.top + FIELD.bottom) / 2, GAME_W * 2, GAME_W * 4, COLORS.ink, 1)
      .setAlpha(0).setDepth(2.4);
    this.marks = new Brush(scene, 4.2);
    scene.asUI(() => {
      this.rings = new Brush(scene, 41);
      this.hand = scene.add.image(0, 0, handTexture(scene)).setDepth(45).setAlpha(0);
      this.hand.setOrigin(TUTORIAL.hand.tipX / TUTORIAL.hand.w, TUTORIAL.hand.tipY / TUTORIAL.hand.h);
      const g = scene.add.graphics();
      g.fillStyle(COLORS.yellow, 1).fillCircle(0, 0, 50);
      g.lineStyle(9, COLORS.ink, 1).strokeCircle(0, 0, 50);
      g.lineStyle(14, COLORS.ink, 1);
      g.beginPath();
      g.moveTo(-23, 2);
      g.lineTo(-6, 19);
      g.lineTo(25, -17);
      g.strokePath();
      this.tick = bake(scene, g, 'tutorial-tick', 58, 58).setDepth(44).setVisible(false);
      const { w, h, x, y } = TUTORIAL.skip;
      const top = scene.uiCam.scrollY + scene.mobile.barH;
      this.skip = button(scene, GAME_W - x - w / 2, top + y + h / 2, w, h, t('tutorial.skip'), () => {
        if (!scene.paused) this.finish();
      }, 28);
      this.skip.container.setDepth(40);
      this.skip.zone.setDepth(40);
    });
  }

  get control() {
    return STEPS[this.step];
  }

  // Runs instead of the match's own frame.
  update(time, delta, dt) {
    const s = this.scene;
    const { p1, ball } = s;
    const touch = this.pad.read();
    const won = this.wonAt !== null;
    this.ms += delta;

    // Only the control being shown works; in KICK the player stays next to the ball.
    const canMove = (this.control === 'joy' && !won) || this.control === 'dash';
    s.applyInput(p1, canMove ? touch.move : { x: 0, y: 0 }, time, {
      kickPressed: this.control === 'kick' && !won && touch.kickPressed,
      kickHeld: false,
    });
    if (this.control === 'dash' && !won && touch.dash) s.dashQueued.add(p1);
    s.applyInput(s.p2, { x: 0, y: 0 }, time, { kickPressed: false, kickHeld: false });
    s.updateDash(dt);
    s.applyStatus(p1, dt);
    s.movePlayer(p1, dt);
    if (this.control === 'kick') s.tryKick(p1, time);
    if (this.control !== 'joy') {
      // The ball loses speed little by little, so it doesn't go on bouncing around.
      const keep = Math.exp(-TUTORIAL.ballDrag * dt);
      ball.vx *= keep;
      ball.vy *= keep;
      s.stepBall(dt);
    }

    if (!won && this.achieved()) {
      this.wonAt = this.ms;
      sfx.confirm();
      vibrate(25);
    }
    if (won && this.ms - this.wonAt > TUTORIAL.wonMs) {
      this.wonAt = null;
      this.ms = 0;
      this.idle = TUTORIAL.idleMs;
      if (++this.step === STEPS.length) {
        this.finish();
        return;
      }
    }
    this.draw(delta);
    s.renderFrame(dt, dt);
  }

  achieved() {
    const { p1, ball } = this.scene;
    if (this.control === 'joy') {
      return Math.hypot(ball.x - p1.x, ball.y - p1.y) < p1.r + BALL_R + KICK.reach * TUTORIAL.near;
    }
    return this.control === 'kick' ? ball.lastTouch === p1 : p1.dashLeft > 0;
  }

  // A goal while trying KICK: it doesn't count, the ball just stays there.
  goal() {
    const { ball } = this.scene;
    ball.vx = ball.vy = 0;
    if (this.scored) return;
    this.scored = true;
    this.scene.confetti(ball.x, ball.y < MID_Y ? FIELD.top : FIELD.bottom, ball.y < MID_Y ? 1 : -1);
  }

  draw(delta) {
    const s = this.scene;
    const { pad } = this;
    const { hand: H, tapMs, dragMs } = TUTORIAL;
    const at = pad.layout[this.control];
    const oy = pad.offsetY;
    const r = pad.radius(this.control);
    const touching = { joy: pad.joy !== null, kick: pad.kickId !== null, dash: pad.dashId !== null }[this.control];
    this.idle = touching ? 0 : this.idle + delta;
    const won = this.wonAt !== null;
    const show = !won && this.idle >= TUTORIAL.idleMs;
    this.alpha += ((show ? 1 : 0) - this.alpha) * Math.min(1, delta / 90);
    this.shade.setAlpha(Math.min(TUTORIAL.shade, this.shade.alpha + delta / 600));
    pad.focus = this.control;

    // The hand: drags the knob towards the ball, or taps the button.
    let x = at.x;
    let y = at.y;
    let press = 0;
    pad.demo = null;
    if (this.control === 'joy') {
      const c = (this.ms % dragMs) / dragMs;
      const pull = smooth((c - 0.18) / 0.4) * (1 - smooth((c - 0.85) / 0.12));
      const dx = s.ball.x - s.p1.x;
      const dy = s.ball.y - s.p1.y;
      const len = Math.hypot(dx, dy) || 1;
      x += (dx / len) * pull * r * 0.8;
      y += (dy / len) * pull * r * 0.8;
      press = c > 0.1 && c < 0.88 ? 1 : 0;
      if (show) pad.demo = { x, y };
    } else {
      const c = (this.ms % tapMs) / tapMs;
      press = smooth(1 - Math.abs(c - 0.5) / 0.14);
      // KICK is by the edge of the screen: its hand comes from the other side.
      const side = this.control === 'kick' ? -1 : 1;
      x += side * r * 0.12;
      y += side * r * 0.2;
      if (show && press > 0.5) pad.demo = { press: this.control };
    }
    const lift = (1 - press) * H.lift;
    const flip = this.control === 'kick';
    this.hand.setFlipX(flip).setOrigin((flip ? H.w - H.tipX : H.tipX) / H.w, H.tipY / H.h);
    this.hand.setPosition(x + lift * (flip ? -0.5 : 0.5), y + lift + oy).setAlpha(this.alpha).setScale(H.scale * (1 - press * 0.08));

    // Rings that open: around the control and, when it's time to go there, the ball.
    this.rings.clear();
    this.marks.clear();
    const open = (this.ms % TUTORIAL.ringMs) / TUTORIAL.ringMs;
    if (!won) {
      this.rings.lineStyle(9, COLORS.yellow, (1 - open) * this.alpha);
      this.rings.strokeCircle(at.x, at.y + oy, r + 12 + open * 40);
      if (this.control === 'joy') {
        this.marks.lineStyle(5, COLORS.yellow, 1 - open);
        this.marks.strokeCircle(s.ball.x, s.ball.y, BALL_R + 6 + open * 34);
      }
    }

    this.tick.setVisible(won);
    if (won) {
      const c = (this.ms - this.wonAt) / 180;
      this.tick.setPosition(at.x, at.y + oy).setScale( Math.min(1, c) * (1 + 0.25 * Math.sin(Math.min(1, c) * Math.PI)));
    }
  }

  finish() {
    if (this.over) return;
    this.over = true;
    remember();
    this.pad.focus = this.pad.demo = null;
    this.rings.clear();
    this.marks.clear();
    this.hand.destroy();
    this.tick.destroy();
    this.skip.container.destroy();
    this.skip.zone.destroy();
    this.scene.tweens.add({ targets: this.shade, alpha: 0, duration: 250, onComplete: () => this.shade.destroy() });
    this.done();
  }
}
