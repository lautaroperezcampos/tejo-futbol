// On-screen controls for phones, in the strip under the pitch. One half is the joystick,
// only for moving: it's always in the same place, and a touch anywhere in its half moves
// the knob towards the thumb.
// The other half has two buttons in a diagonal: a big KICK near the edge and a smaller
// DASH above it and towards the middle, so the thumb can roll from DASH down to KICK for
// a power shot. The DASH ring fills up with the charge and shines yellow when it's ready.
// Positions are screen positions in game units; offsetY turns them into the UI camera's
// coordinates.
import { GAME_W, COLORS, MOBILE_LAYOUT } from '../config.js';
import { titleText } from '../ui.js';
import Brush from './Brush.js';
import { vibrate } from '../mobile.js';
import { t } from '../i18n.js';

export default class TouchControls {
  constructor(scene, band, offsetY) {
    this.scene = scene;
    this.band = band;
    this.offsetY = offsetY;

    this.bg = scene.add.graphics().setDepth(29);
    this.bg.fillStyle(COLORS.purpleDark, 1);
    this.bg.fillRect(0, band.top + offsetY, GAME_W, band.bottom - band.top + 400);
    this.bg.fillStyle(COLORS.ink, 1);
    this.bg.fillRect(0, band.top + offsetY, GAME_W, 8);
    this.g = new Brush(scene, 30);
    this.kickLabel = titleText(scene, 0, 0, t('touch.kick'), 34).setDepth(31);
    this.dashLabel = titleText(scene, 0, 0, t('touch.dash'), 26).setDepth(31);

    this.joy = null; // { id, finger }
    this.kickId = null;
    this.dashId = null;
    this.kickPressed = false;
    this.dashPressed = false;
    // Where the player last went: a DASH while standing still goes that way. At first,
    // towards the rival's goal.
    this.lastMove = { x: 0, y: -1 };
    this.dashReady = false;
    // The first match (FirstMatch.js): the only control that isn't dimmed ('joy', 'kick' or
    // 'dash'), and what its hand is doing: { x, y } on the knob or { press: control }.
    this.focus = null;
    this.demo = null;

    scene.input.addPointer(2); // two thumbs at once
    scene.input.on('pointerdown', this.down, this);
    scene.input.on('pointermove', this.move, this);
    scene.input.on('pointerup', this.up, this);
    scene.input.on('pointerupoutside', this.up, this);
  }

  // Where the joystick (on the left) and the two buttons are.
  get layout() {
    const { joyX, kick, dash } = MOBILE_LAYOUT.touch;
    const cy = (this.band.top + this.band.bottom) / 2;
    return {
      joy: { x: joyX, y: cy },
      kick: { x: GAME_W - kick.x, y: cy + kick.dy },
      dash: { x: GAME_W - dash.x, y: cy + dash.dy },
    };
  }

  // How big a control is.
  radius(control) {
    const { joyR, kick, dash } = MOBILE_LAYOUT.touch;
    return { joy: joyR, kick: kick.r, dash: dash.r }[control];
  }

  // Which control a touch belongs to: the joystick half, or the button closest to it.
  // DASH only takes touches close to it; the rest of that half is KICK.
  controlAt(x, y) {
    if (x < GAME_W / 2) return 'joy';
    const { dash } = this.layout;
    return Math.hypot(x - dash.x, y - dash.y) < MOBILE_LAYOUT.touch.dash.r * 1.25 ? 'dash' : 'kick';
  }

  down(pointer) {
    // Not while the pause menu or the end card cover the controls.
    if (this.scene.paused || this.scene.state === 'over') return;
    const control = this.controlAt(pointer.x, pointer.y);
    // DASH sticks out of the strip, over the pitch.
    if (pointer.y < this.band.top && control !== 'dash') return;
    if (control === 'joy') {
      if (this.joy) return;
      this.joy = { id: pointer.id, finger: { x: pointer.x, y: pointer.y } };
    } else if (control === 'dash') {
      if (this.dashId !== null) return;
      this.dashId = pointer.id;
      this.dashPressed = true;
      if (this.dashReady) vibrate(30);
    } else if (this.kickId === null) {
      this.kickId = pointer.id;
      this.kickPressed = true;
      vibrate(12);
    }
  }

  move(pointer) {
    const j = this.joy;
    if (!j || pointer.id !== j.id) return;
    j.finger = { x: pointer.x, y: pointer.y };
  }

  up(pointer) {
    if (this.joy && pointer.id === this.joy.id) this.joy = null;
    if (pointer.id === this.kickId) this.kickId = null;
    if (pointer.id === this.dashId) this.dashId = null;
  }

  // What the player is doing this frame: { move, kickPressed, kickHeld, dash }.
  // The speed climbs quickly from the dead zone to full at fullSpeedAt of the radius.
  read() {
    const { joyR, deadZone, fullSpeedAt } = MOBILE_LAYOUT.touch;
    let move = { x: 0, y: 0 };
    if (this.joy) {
      const base = this.layout.joy;
      const dx = (this.joy.finger.x - base.x) / joyR;
      const dy = (this.joy.finger.y - base.y) / joyR;
      const len = Math.hypot(dx, dy);
      if (len > deadZone) {
        const speed = Math.min(1, (len - deadZone) / (fullSpeedAt - deadZone));
        this.lastMove = { x: dx / len, y: dy / len };
        move = { x: this.lastMove.x * speed, y: this.lastMove.y * speed };
      }
    }
    const dash = this.dashPressed;
    // The dash goes where the player is heading, so standing still it needs a direction.
    if (dash && !move.x && !move.y) move = this.lastMove;
    const state = { move, kickPressed: this.kickPressed, kickHeld: this.kickId !== null, dash };
    this.kickPressed = false;
    this.dashPressed = false;
    return state;
  }

  // charge: the player's dash, 0..1 (1: ready).
  draw(now, charge) {
    this.dashReady = charge >= 1;
    const { joyR, knobR, kick, dash } = MOBILE_LAYOUT.touch;
    const pos = this.layout;
    const g = this.g;
    const oy = this.offsetY;
    g.clear();
    const seen = (control) => (this.focus && this.focus !== control ? 0.3 : 1);
    const pushed = (control, id) => id !== null || this.demo?.press === control;
    const js = seen('joy');

    // Joystick.
    const base = pos.joy;
    const knob = this.joy?.finger ?? (this.demo?.press || !this.demo ? pos.joy : this.demo);
    const kx = knob.x - base.x;
    const ky = knob.y - base.y;
    const len = Math.hypot(kx, ky);
    const k = len > joyR ? joyR / len : 1;
    g.fillStyle(0xffffff, 0.1 * js);
    g.fillCircle(base.x, base.y + oy, joyR);
    g.lineStyle(10, 0xffffff, 0.35 * js);
    g.strokeCircle(base.x, base.y + oy, joyR);
    g.fillStyle(COLORS.ink, js);
    g.fillCircle(base.x + kx * k, base.y + ky * k + oy, knobR + 6);
    g.fillStyle(0xffffff, (this.joy ? 1 : 0.75) * js);
    g.fillCircle(base.x + kx * k, base.y + ky * k + oy, knobR);

    // Buttons: pressed ones sink a little.
    const button = (at, r, color, pressed, a) => {
      const sink = pressed ? 8 : 0;
      g.fillStyle(COLORS.ink, a);
      g.fillCircle(at.x, at.y + oy + 12, r);
      g.fillStyle(color, a);
      g.fillCircle(at.x, at.y + oy + sink, r);
      g.lineStyle(10, COLORS.ink, a);
      g.strokeCircle(at.x, at.y + oy + sink, r);
      g.fillStyle(0xffffff, 0.25 * a);
      g.fillEllipse(at.x, at.y + oy - r * 0.5 + sink, r * 1.25, r * 0.4);
      return at.y + oy + sink;
    };
    const kickPressed = pushed('kick', this.kickId);
    this.kickLabel.setAlpha(seen('kick')).setPosition(pos.kick.x, button(pos.kick, kick.r, kickPressed ? COLORS.yellow : COLORS.pink, kickPressed, seen('kick')));

    const ready = this.dashReady;
    const ds = seen('dash');
    if (ready && ds === 1) {
      g.fillStyle(COLORS.yellow, 0.18 + 0.1 * Math.sin(now / 160));
      g.fillCircle(pos.dash.x, pos.dash.y + oy, dash.r + 26);
    }
    const dashY = button(pos.dash, dash.r, ready ? COLORS.cyan : 0x5a6273, pushed('dash', this.dashId), ds);
    this.dashLabel.setPosition(pos.dash.x, dashY).setAlpha((ready ? 1 : 0.6) * ds);
    // The charge ring: fills clockwise from the top, yellow when full.
    g.lineStyle(9, ready ? COLORS.yellow : 0xffffff, (ready ? 1 : 0.8) * ds);
    g.strokeArc(pos.dash.x, dashY, dash.r + 14, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * Math.min(1, charge));
  }
}
