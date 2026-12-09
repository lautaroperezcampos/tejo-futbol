import * as Phaser from 'phaser';
import {
  GAME_W, GAME_H, COLORS, PALETTE, CAREER,
} from '../config.js';
import { makeTextures, kitTexture } from '../art.js';
import {
  titleText, uiText, ribbon, button, goTo, wipeIn, playMenuMusic, optionsButton, menuBackground, backButton,
  sportsCard, SHOW_FOCUS,
} from '../ui.js';
import { sfx, unlockAudio } from '../sound.js';
import { TEAM_BY_ID } from '../league/teams.js';
import { totalRounds } from '../league/league.js';
import {
  loadCareer, syncCareer, nextSeason, clearCareer, userDivision, careerLeague, currentEntry,
  CAREER_LEAGUE, CAREER_CUP,
} from '../career/career.js';
import { padMenu } from '../gamepads.js';
import { t } from '../i18n.js';

const CX = GAME_W / 2;
const CARD = { x: 50, y: 168, w: GAME_W - 100, h: 300 };
const OBJECTIVE_Y = 520;
const BODY_Y = 640; // the "now" line, or the season summary
const HISTORY_Y = 880;
const BUTTONS_Y = 1040;
const HISTORY_ROWS = 3;

// Career hub: the club, the season, the board's objective and the prestige; what comes
// next (the league, the cup) or how the season went; the trophies and the last seasons.
// The league and the cup are played on their usual screens (with data.storage set to the
// career's); coming back here moves the career on (syncCareer).
export default class CareerScene extends Phaser.Scene {
  constructor() {
    super('Career');
  }

  create() {
    makeTextures(this);
    wipeIn(this);
    this.career = loadCareer();
    if (!this.career) {
      this.scene.start('TeamSelect', { purpose: 'career' });
      return;
    }
    syncCareer(this.career);
    const c = this.career;
    const entry = currentEntry(c);
    const wonThisSeason = c.phase === 'summary' && c.trophies.some((tr) => tr.season === c.season);
    playMenuMusic(this, { champion: wonThisSeason });
    this.club = TEAM_BY_ID[c.userId];
    this.modal = null;

    menuBackground(this, 0.62);
    titleText(this, CX, 64, t('career.title'), 50).setAngle(-3);
    backButton(this, () => (this.modal ? this.closeModal() : goTo(this, 'Menu')));
    optionsButton(this, GAME_W - 48, 48);
    ribbon(this, CX, 132, t('career.season', { n: c.season }), 300, 46);

    this.drawClub();
    this.drawObjective();
    if (c.phase === 'summary') this.drawSummary(entry);
    else this.drawNow();
    this.drawHistory();
    this.drawButtons();

    const onKey = (event) => {
      unlockAudio();
      if (this.modal) {
        this.modalKey(event.code);
        return;
      }
      const n = this.buttons.length;
      const c2 = event.code;
      if (c2 === 'ArrowLeft' || c2 === 'KeyA') this.focusButton((this.focus + n - 1) % n);
      else if (c2 === 'ArrowRight' || c2 === 'KeyD') this.focusButton((this.focus + 1) % n);
      else if (c2 === 'Enter' || c2 === 'Space') this.buttons[this.focus].action();
      else if (c2 === 'Escape') goTo(this, 'Menu');
    };
    this.input.keyboard.on('keydown', onKey);
    padMenu(this, onKey);
  }

  // ---------- drawing ----------

  // The club: its kit, code, name, division and prestige.
  drawClub() {
    const c = this.career;
    sportsCard(this, CARD);
    const kit = this.add.image(CX - 190, CARD.y + CARD.h / 2 + 6, kitTexture(this, this.club.home, '10')).setScale(1.25);
    this.tweens.add({ targets: kit, y: kit.y - 10, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    const x = CX + 90;
    titleText(this, x, CARD.y + 96, this.club.short, this.club.short.length > 8 ? 44 : 54);
    if (this.club.city) uiText(this, x, CARD.y + 146, this.club.city.toUpperCase(), 18, '#bfb3ff');
    uiText(this, x, CARD.y + 190, t(`career.division.${userDivision(c)}`), 24, PALETTE.yellow);
    // Prestige, in a pill.
    const g = this.add.graphics();
    const pw = 260;
    const py = CARD.y + 246;
    g.fillStyle(COLORS.ink, 1);
    g.fillRoundedRect(x - pw / 2, py - 22 + 4, pw, 44, 22);
    g.fillStyle(COLORS.yellow, 1);
    g.fillRoundedRect(x - pw / 2, py - 22, pw, 44, 22);
    g.lineStyle(4, COLORS.ink, 1);
    g.strokeRoundedRect(x - pw / 2, py - 22, pw, 44, 22);
    uiText(this, x, py, `${t('career.prestige')}  ${c.prestige}`, 20, PALETTE.ink).setStroke(PALETTE.ink, 0);
  }

  drawObjective() {
    const c = this.career;
    uiText(this, CX, OBJECTIVE_Y - 20, t('career.objective'), 17, '#bfb3ff');
    titleText(this, CX, OBJECTIVE_Y + 22, t(`career.obj.${c.objective}`), 34, PALETTE.yellow);
  }

  // What comes next this season.
  drawNow() {
    const c = this.career;
    let text;
    if (c.phase === 'cup') text = t('career.now.cup', { cup: t(`clubCup.${c.cupKind}`) });
    else {
      const league = careerLeague();
      text = league && league.stage === 'zones'
        ? t('career.now.league', { n: league.round + 1, total: totalRounds(league) })
        : t('career.now.playoffs');
    }
    titleText(this, CX, BODY_Y + 30, text, 28);
    const cupNext = c.phase === 'league' && (c.cups.lib.includes(c.userId) || c.cups.sud.includes(c.userId));
    if (cupNext) {
      const kind = c.cups.lib.includes(c.userId) ? 'lib' : 'sud';
      uiText(this, CX, BODY_Y + 84, t('career.cupAfter', { cup: t(`clubCup.${kind}`) }), 18, PALETTE.cyan);
    }
  }

  // How the season went: the league, the board's verdict, the cup and what's next.
  drawSummary(entry) {
    const c = this.career;
    if (!entry) return;
    const lines = [];
    const pos = entry.division === 'A'
      ? t('career.pos.A', { pos: entry.position })
      : t('career.pos.B', { pos: entry.position, zone: entry.zone });
    let result = pos;
    if (entry.champion) result = `${t(entry.division === 'A' ? 'career.res.champion' : 'career.res.championB')}  ·  ${pos}`;
    else if (entry.promoted) result = `${t('career.res.promoted')}  ·  ${pos}`;
    else if (entry.relegated) result = `${t('career.res.relegated')}  ·  ${pos}`;
    lines.push([result, PALETTE.white, 22]);
    lines.push([
      t(entry.objectiveMet ? 'career.objMet' : 'career.objFailed', {
        n: Math.abs(entry.objectiveMet ? CAREER.prestige.objectiveMet : CAREER.prestige.objectiveFailed),
      }),
      entry.objectiveMet ? '#7dff6b' : '#ff8a8a', 20,
    ]);
    if (entry.cup) {
      lines.push([t('career.cupResult', { cup: t(`clubCup.${entry.cup}`), result: t(`career.cupRes.${entry.cupResult}`) }), PALETTE.cyan, 20]);
    }
    if (c.status === 'over') lines.push([t('career.over'), '#ff8a8a', 20]);
    else if (c.nextCups) {
      const kind = c.nextCups.lib.includes(c.userId) ? 'lib' : c.nextCups.sud.includes(c.userId) ? 'sud' : null;
      lines.push([kind ? t('career.nextCup', { cup: t(`clubCup.${kind}`) }) : t('career.noCup'), PALETTE.yellow, 19]);
    }
    titleText(this, CX, BODY_Y - 14, t('career.summary', { n: entry.season }), 24);
    lines.forEach(([text, color, size], i) => {
      const line = uiText(this, CX, BODY_Y + 34 + i * 40, text, size, color);
      if (line.width > GAME_W - 80) line.setScale((GAME_W - 80) / line.width);
    });
  }

  // Trophies and the last seasons.
  drawHistory() {
    const c = this.career;
    const done = c.history.filter((e) => c.phase === 'summary' || e.season < c.season);
    uiText(this, CX, HISTORY_Y - 26, `${t('career.trophies', { n: c.trophies.length })}  ·  ${t('career.history')}`, 17, '#bfb3ff');
    const rows = done.slice(-HISTORY_ROWS).reverse();
    if (!rows.length) {
      uiText(this, CX, HISTORY_Y + 12, t('career.noHistory'), 17);
      return;
    }
    rows.forEach((e, i) => {
      uiText(this, CX, HISTORY_Y + 12 + i * 32, t('career.histRow', {
        season: e.season, division: t(`career.division.${e.division}`), result: this.shortResult(e),
      }), 17);
    });
  }

  shortResult(e) {
    const parts = [];
    if (e.champion) parts.push(t(e.division === 'A' ? 'career.res.champion' : 'career.res.championB'));
    else if (e.promoted) parts.push(t('career.res.promoted'));
    else if (e.relegated) parts.push(t('career.res.relegated'));
    else parts.push(e.division === 'A' ? t('career.pos.A', { pos: e.position }) : t('career.pos.B', { pos: e.position, zone: e.zone }));
    if (e.cupResult) parts.push(`${t(`clubCup.${e.cup}`)}: ${t(`career.cupRes.${e.cupResult}`)}`);
    return parts.join('  ·  ');
  }

  drawButtons() {
    const c = this.career;
    let label;
    if (c.status === 'over') label = t('career.new');
    else if (c.phase === 'summary') label = t('career.next');
    else if (c.phase === 'cup') label = t('career.play.cup');
    else label = t('career.play.league');
    const quit = button(this, CX - 215, BUTTONS_Y, 270, 70, t('common.quit'), () => this.openQuit(), 22);
    const main = button(this, CX + 135, BUTTONS_Y, 400, 82, label, () => this.mainAction(), 28);
    main.setPrimary(true);
    this.tweens.add({ targets: main.container, scale: 1.04, duration: 650, yoyo: true, repeat: -1, ease: 'Sine.InOut' });
    this.buttons = [{ btn: quit, action: () => this.openQuit() }, { btn: main, action: () => this.mainAction() }];
    if (SHOW_FOCUS) this.buttons.forEach((b, i) => b.btn.zone.on('pointerover', () => this.focusButton(i)));
    this.focusButton(1, true);
  }

  focusButton(index, silent = false) {
    if (index !== this.focus && !silent) sfx.select();
    this.focus = index;
    this.buttons.forEach((b, i) => b.btn.setActive(i === index));
  }

  // ---------- actions ----------

  mainAction() {
    if (this.leaving || this.modal) return;
    const c = this.career;
    sfx.confirm();
    if (c.status === 'over') {
      clearCareer();
      goTo(this, 'TeamSelect', { purpose: 'career' });
    } else if (c.phase === 'summary') {
      nextSeason(c);
      goTo(this, 'Career');
    } else if (c.phase === 'cup') {
      goTo(this, 'ClubCup', { kind: c.cupKind, storage: CAREER_CUP });
    } else {
      goTo(this, 'League', { storage: CAREER_LEAGUE });
    }
  }

  // Abandoning throws the career away, so it asks first ("NO" selected by default).
  openQuit() {
    if (this.modal || this.leaving) return;
    sfx.select();
    const dim = this.add.rectangle(0, -GAME_H, GAME_W, GAME_H * 3, COLORS.ink, 0.75).setOrigin(0).setInteractive();
    const panel = this.add.graphics();
    panel.fillStyle(COLORS.ink, 1);
    panel.fillRoundedRect(CX - 316, 400, 632, 330, 26);
    panel.fillStyle(COLORS.purpleDark, 1);
    panel.fillRoundedRect(CX - 310, 394, 620, 330, 24);
    panel.lineStyle(5, COLORS.ink, 1);
    panel.strokeRoundedRect(CX - 310, 394, 620, 330, 24);
    const heading = titleText(this, CX, 470, t('career.quitTitle'), 36);
    const text = uiText(this, CX, 555, t('career.quitDetail', { team: this.club.short, season: this.career.season }), 19).setLineSpacing(6);
    const no = button(this, CX - 150, 655, 260, 64, t('common.noKeep'), () => this.closeModal(), 22);
    const yes = button(this, CX + 150, 655, 260, 64, t('common.yesQuit'), () => this.confirmQuit(), 22);
    this.modal = { sel: 0, buttons: [no, yes], parts: [dim, panel, heading, text, no.container, no.zone, yes.container, yes.zone] };
    for (const part of this.modal.parts) part.setDepth(100);
    this.selectModal(0);
  }

  selectModal(sel) {
    this.modal.sel = sel;
    this.modal.buttons.forEach((b, i) => b.setActive(i === sel));
  }

  modalKey(code) {
    if (code === 'ArrowLeft' || code === 'ArrowRight' || code === 'KeyA' || code === 'KeyD') {
      sfx.select();
      this.selectModal(1 - this.modal.sel);
    } else if (code === 'Enter' || code === 'Space') {
      if (this.modal.sel === 1) this.confirmQuit();
      else this.closeModal();
    } else if (code === 'Escape') this.closeModal();
  }

  closeModal() {
    if (!this.modal) return;
    sfx.back();
    for (const part of this.modal.parts) part.destroy();
    this.modal = null;
  }

  confirmQuit() {
    clearCareer();
    sfx.confirm();
    goTo(this, 'Menu');
  }
}
