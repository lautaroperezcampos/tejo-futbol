// "Antes de jugar" panel: option rows (difficulty, power-ups and any extra ones, like
// the cup's format and size) and a "¡A JUGAR!" button, drawn over the current screen.
// Up/down picks a row, left/right (or the ◀ ▶ buttons at its sides, Enter, or tapping
// one half of the row) changes its value.
import { GAME_W, GAME_H, COLORS, PALETTE, SETUP_ROW, MOBILE_LAYOUT } from './config.js';
import {
  titleText, uiText, button, levelLabel, backButton, pressFeedback, SHOW_FOCUS, SHOW_KEY_HINTS, fitWidth,
} from './ui.js';
import { MOBILE, SCREEN_H } from './mobile.js';
import { sfx } from './sound.js';
import { t } from './i18n.js';

// Round ◀ / ▶ button (yellow on the chosen row or while pressed), drawn around 0,0.
function drawArrow(g, dir, r, active) {
  g.clear();
  g.fillStyle(COLORS.ink, 1);
  g.fillCircle(0, 5, r);
  g.fillStyle(active ? COLORS.yellow : COLORS.purple, 1);
  g.fillCircle(0, 0, r);
  g.fillStyle(0xffffff, 0.25);
  g.fillEllipse(0, -r * 0.45, r * 1.3, r * 0.6);
  g.lineStyle(5, COLORS.ink, 1);
  g.strokeCircle(0, 0, r);
  const s = r * 0.42;
  const tri = [{ x: dir * s * 1.1, y: 0 }, { x: -dir * s * 0.7, y: -s }, { x: -dir * s * 0.7, y: s }];
  g.fillStyle(active ? COLORS.ink : 0xffffff, 1);
  g.fillPoints(tri, true);
  g.lineStyle(3, COLORS.ink, 1);
  g.strokePoints(tri, true);
}

// Built when a panel opens, so the labels follow the current language.
const levels = () => ['veryEasy', 'easy', 'medium', 'hard'].map((id) => ({ id, label: levelLabel(id) }));

export default class SetupPanel {
  //   icons: [{ texture, scale }] shown at the top (kits, a flag...)
  //   vs: write 'VS' between two icons (two kits facing off); defaults to true for two
  //   subtitle: line under the title
  //   extraRows: more { key, label, values: [{ id, label }], index } rows shown first
  //   difficulty: starting level id, or null to hide that row
  //   rememberBotLevel: store the chosen difficulty as the default for vs-bot matches
  //   onChange(row, rows): lets a row update the others
  //   onStart({ difficulty, hazards, ...extra keys }), onCancel(): Esc / B
  //   onClosed(): the panel is gone (started or cancelled)
  //   title / playLabel: the heading and the main button's text (ANTES DE JUGAR / JUGAR)
  constructor(scene, {
    icons = [], vs = icons.length === 2, subtitle = '', extraRows = [], difficulty = null, rememberBotLevel = false,
    onChange, onStart, onCancel, onClosed, title = t('setup.title'), playLabel = t('setup.play'),
  }) {
    this.scene = scene;
    this.opts = { rememberBotLevel, onChange, onStart, onCancel, onClosed };
    const cx = GAME_W / 2;
    const rows = [...extraRows];
    if (difficulty) {
      const values = levels();
      rows.push({ key: 'difficulty', label: t('setup.difficulty'), values, index: values.findIndex((l) => l.id === difficulty) });
    }
    // Remembers the last choice for the next match.
    rows.push({ key: 'hazards', label: t('common.powerups'), values: [{ id: false, label: t('common.no') }, { id: true, label: t('common.yes') }], index: scene.registry.get('hazards') ? 1 : 0 });
    this.rows = rows;

    // Without icons the heading goes up and the rows with it.
    // On a phone it takes the screen's width and everything is up to 1.6 times bigger, centred.
    const usual = 350 - (icons.length ? 0 : 100) + rows.length * SETUP_ROW.gap;
    const G = MOBILE ? Math.min(1.6, (SCREEN_H - MOBILE_LAYOUT.panelPad * 4) / usual) : 1;
    const lift = (icons.length ? 0 : 100) * G;
    const gap = SETUP_ROW.gap * G;
    const height = 240 * G - lift + rows.length * gap + 110 * G;
    const top = MOBILE ? (GAME_H - height) / 2 : rows.length > 4 ? 150 : rows.length > 2 ? 230 : 290;
    const half = MOBILE ? MOBILE_LAYOUT.panelW / 2 : 310;
    const dim = scene.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.78).setOrigin(0).setInteractive();
    const panel = scene.add.graphics();
    panel.fillStyle(COLORS.ink, 1);
    panel.fillRoundedRect(cx - half - 6, top + 6, half * 2 + 12, height, 26);
    panel.fillStyle(COLORS.purpleDark, 1);
    panel.fillRoundedRect(cx - half, top, half * 2, height, 24);
    panel.lineStyle(5, COLORS.ink, 1);
    panel.strokeRoundedRect(cx - half, top, half * 2, height, 24);
    const parts = [dim, panel];

    icons.forEach(({ texture, scale }, i) => {
      const x = cx + (i - (icons.length - 1) / 2) * 150 * G;
      parts.push(scene.add.image(x, top + 62 * G, texture).setScale(scale * G));
    });
    if (vs && icons.length === 2) parts.push(titleText(scene, cx, top + 62 * G, t('common.vs'), Math.round(34 * G), PALETTE.yellow));
    parts.push(fitWidth(titleText(scene, cx, top + 140 * G - lift, title, Math.round(40 * G)), half * 2 - 40));
    parts.push(fitWidth(uiText(scene, cx, top + 186 * G - lift, subtitle, Math.round(17 * G), PALETTE.yellow), half * 2 - 40));

    // Each row: a bar with the value between a ◀ and a ▶ button. Tapping the bar's left
    // half goes back too, and its right half forward.
    this.G = G;
    const arrowR = SETUP_ROW.arrowR * G;
    const rowW = Math.min(SETUP_ROW.w * G, half * 2 - 2 * (arrowR * 2 + SETUP_ROW.arrowGap * G * 2));
    this.rowW = rowW;
    rows.forEach((row, i) => {
      const y = top + 250 * G - lift + i * gap;
      row.btn = button(scene, cx, y, rowW, SETUP_ROW.h * G, '', (pointer, localX) => {
        this.focus(i);
        this.change(localX < rowW / 2 ? -1 : 1);
      }, Math.round(SETUP_ROW.font * G));
      row.btn.zone.on('pointerover', () => this.focus(i));
      row.text = row.btn.container.list[1].setY(-8 * G);
      row.dots = scene.add.graphics();
      row.btn.container.add(row.dots);
      parts.push(row.btn.container, row.btn.zone);
      row.arrows = {};
      for (const dir of [-1, 1]) {
        const g = scene.add.graphics();
        const arrow = scene.add.container(cx + dir * (rowW / 2 + SETUP_ROW.arrowGap * G + arrowR), y, [g]);
        const zone = scene.add.zone(arrow.x, y, arrowR * 2.6, SETUP_ROW.h * G + 10).setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => {
          this.focus(i);
          this.change(dir);
        });
        zone.on('pointerover', () => this.focus(i));
        row.arrows[dir] = { g, arrow, dir, pressed: false };
        parts.push(arrow, zone);
      }
    });
    const hazardsY = top + 250 * G - lift + (rows.length - 1) * gap;
    parts.push(fitWidth(uiText(scene, cx, hazardsY + 48 * G, t('setup.hazardsHint'), Math.round(15 * G), PALETTE.cyan), half * 2 - 40));

    this.play = button(scene, cx, top + height - 60 * G, (lift ? 400 : 340) * G, 70 * G, playLabel, () => this.start(), Math.round(30 * G));
    this.play.zone.on('pointerover', () => this.focus(rows.length));
    // On a phone no focus is shown, so the button that starts the game stands out on its own.
    if (!SHOW_FOCUS) this.play.setPrimary(true);
    parts.push(this.play.container, this.play.zone);
    // Back (top left), over the screen's own back button: closes the panel.
    parts.push(backButton(scene, () => this.close(true)));
    parts.push(uiText(scene, cx, top + height + 34, t('setup.hint'), 15).setVisible(SHOW_KEY_HINTS));

    this.parts = parts;
    for (const part of parts) part.setDepth(100);
    rows.forEach((row) => this.refresh(row));
    this.focused = null;
    this.focus(rows.length, true);
  }

  refresh(row) {
    const G = this.G;
    const font = Math.round(SETUP_ROW.font * G);
    row.text.setText(`${row.label}:  ${row.values[row.index].label}`).setFontSize(font);
    // Long values (or languages) shrink to fit the bar.
    for (let size = font; row.text.width > this.rowW - 36 * G && size > 14; size--) row.text.setFontSize(size);
    // One dot per value, the current one bigger and filled.
    const n = row.values.length;
    const active = SHOW_FOCUS && this.rows.indexOf(row) === this.focused;
    const dotR = SETUP_ROW.dotR * G;
    const dotGap = SETUP_ROW.dotGap * G;
    const dotY = (SETUP_ROW.h / 2 - 15) * G;
    row.dots.clear();
    for (let k = 0; k < n; k++) {
      const current = k === row.index;
      row.dots.fillStyle(current ? (active ? COLORS.ink : COLORS.yellow) : COLORS.ink, current ? 1 : 0.35);
      row.dots.fillCircle((k - (n - 1) / 2) * dotGap, dotY, current ? dotR + 1.5 * G : dotR);
    }
    for (const a of Object.values(row.arrows)) drawArrow(a.g, a.dir, SETUP_ROW.arrowR * G, active || a.pressed);
  }

  focus(index, silent = false) {
    if (index !== this.focused && !silent) sfx.select();
    this.focused = index;
    [...this.rows.map((r) => r.btn), this.play].forEach((b, i) => {
      b.setActive(i === index);
      b.container.setScale(i === index ? 1.05 : 1);
    });
    this.rows.forEach((r) => this.refresh(r));
  }

  change(step) {
    const row = this.rows[this.focused];
    if (!row) return;
    sfx.select();
    row.index = (row.index + step + row.values.length) % row.values.length;
    this.opts.onChange?.(row, this.rows);
    // Feel it: that side's arrow gets pressed and the new value slides in from there.
    const a = row.arrows[step];
    a.pressed = true;
    pressFeedback(a.arrow, 1, () => {
      a.pressed = false;
      this.refresh(row);
    });
    this.rows.forEach((r) => this.refresh(r));
    this.scene.tweens.killTweensOf(row.text);
    row.text.setX(step * SETUP_ROW.slide * this.G).setAlpha(0.3);
    this.scene.tweens.add({ targets: row.text, x: 0, alpha: 1, duration: 180, ease: 'Cubic.Out' });
  }

  // Keyboard / joystick (fake key codes from padMenu).
  key(code) {
    const n = this.rows.length + 1;
    if (code === 'ArrowUp' || code === 'KeyW') this.focus((this.focused + n - 1) % n);
    else if (code === 'ArrowDown' || code === 'KeyS') this.focus((this.focused + 1) % n);
    else if (code === 'ArrowLeft' || code === 'KeyA') this.change(-1);
    else if (code === 'ArrowRight' || code === 'KeyD') this.change(1);
    else if (code === 'Enter' || code === 'Space') {
      if (this.focused === this.rows.length) this.start();
      else this.change(1);
    } else if (code === 'Escape') this.close(true);
  }

  close(cancelled) {
    for (const part of this.parts) part.destroy();
    this.opts.onClosed?.();
    if (cancelled) {
      sfx.back();
      this.opts.onCancel?.();
    }
  }

  start() {
    if (this.scene.leaving) return;
    const settings = { difficulty: null, hazards: false };
    for (const row of this.rows) settings[row.key] = row.values[row.index].id;
    // Next time the screen starts with these same choices.
    this.scene.registry.set('hazards', settings.hazards);
    if (settings.difficulty && this.opts.rememberBotLevel) this.scene.registry.set('botLevel', settings.difficulty);
    sfx.confirm();
    this.opts.onStart(settings);
  }
}
