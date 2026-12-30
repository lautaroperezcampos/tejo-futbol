// The tiles shared by the career's screens (CareerScene and CalendarScene).
import { COLORS, PALETTE } from '../config.js';
import { kitTexture } from '../art.js';
import { titleText, uiText } from '../ui.js';
import { TEAM_BY_ID, matchKits } from '../league/teams.js';
import { GROW } from '../mobile.js';
import { dateLabel } from './calendar.js';
import { t } from '../i18n.js';

const F = (size) => Math.round(size * GROW); // text sizes, a bit bigger on a phone
export const OUTCOME = {
  win: { color: 0x3dd68c, text: '#7dff6b' },
  draw: { color: 0xaeb6c6, text: '#aeb6c6' },
  loss: { color: 0xff5a5a, text: '#ff8a8a' },
};

// Shrinks a text (or image) that's wider than max.
export function fit(obj, max) {
  if (obj.width * obj.scaleX > max) obj.setScale(max / obj.width);
  return obj;
}

// Purple tile with the look of the menu cards. active: yellow border (what's played now);
// dim: darker (what isn't played).
export function tile(scene, x, y, w, h, { active = false, dim = false } = {}) {
  const g = scene.add.graphics();
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(x, y + 8, w, h, 24);
  g.fillStyle(active ? COLORS.purple : COLORS.purpleDark, 1);
  g.fillRoundedRect(x, y, w, h, 24);
  g.fillStyle(0xffffff, dim ? 0.05 : 0.12);
  g.fillRoundedRect(x + 12, y + 10, w - 24, 26, 12);
  g.lineStyle(active ? 11 : 5, COLORS.ink, 1);
  g.strokeRoundedRect(x, y, w, h, 24);
  if (active) {
    g.lineStyle(5, COLORS.yellow, 1);
    g.strokeRoundedRect(x, y, w, h, 24);
  }
  return g;
}

// An icon that fits in a square of that size: a texture's key, or a function that draws it
// on a Graphics (those use iconScale instead).
export function tileIcon(scene, x, y, size, icon, iconScale = 1) {
  if (typeof icon === 'function') {
    const g = scene.add.graphics({ x, y }).setScale(iconScale);
    icon(g);
    return g;
  }
  const image = scene.add.image(x, y, icon);
  return image.setScale(size / Math.max(image.width, image.height));
}

// A wall calendar, about 34 px wide, around the Graphics' 0,0.
export function drawCalendarIcon(g) {
  g.fillStyle(0xffffff, 1);
  g.lineStyle(3, COLORS.ink, 1);
  g.fillRoundedRect(-17, -13, 34, 30, 5);
  g.fillStyle(COLORS.pink, 1);
  g.fillRoundedRect(-17, -13, 34, 10, { tl: 5, tr: 5, bl: 0, br: 0 });
  g.strokeRoundedRect(-17, -13, 34, 30, 5);
  g.fillStyle(COLORS.ink, 1);
  for (const x of [-9, 9]) g.fillRoundedRect(x - 2.5, -18, 5, 10, 2);
  for (const y of [2, 10]) for (const x of [-9, 0, 9]) g.fillRect(x - 2.5, y - 2.5, 5, 5);
}

// The icon of a match's competition. cupKind: the career's cup this season.
export const competitionIcon = (match, cupKind) => (match.comp === 'cup' ? `${cupKind}Cup` : 'standings');

// A match of the calendar (src/career/calendar.js): competition, date, the two kits, and
// the score or whether it's at home. Returns everything it draws.
export function matchTile(scene, { x, y, w, h }, match, cupKind, { active = false } = {}) {
  const parts = [tile(scene, x, y, w, h, { active })];
  const add = (obj) => {
    parts.push(obj);
    return obj;
  };
  const cx = x + w / 2;
  const iconSize = h * 0.62;
  const iconX = x + 26 + iconSize / 2;
  add(tileIcon(scene, iconX, y + h / 2, iconSize, competitionIcon(match, cupKind)));
  const left = iconX + iconSize / 2 + 14;
  const right = x + w - 24;
  const mid = (left + right) / 2;
  const comp = match.comp === 'cup' ? t(`clubCup.${cupKind}`) : t('cal.league');
  add(fit(uiText(scene, mid, y + h * 0.18, `${dateLabel(match.date)}  ·  ${comp}  ·  ${match.label}`, F(16), PALETTE.yellow), right - left));
  if (match.tbd) {
    add(fit(titleText(scene, mid, y + h * 0.56, t('cal.tbd'), F(24)), right - left));
    return parts;
  }

  const home = TEAM_BY_ID[match.home];
  const away = TEAM_BY_ID[match.away];
  const kits = matchKits(home, away);
  const kitSize = h * 0.4;
  const rowY = y + h * 0.51;
  const half = (right - left) / 2;
  const gap = 58 * GROW; // room for the score
  for (const [club, kit, side] of [[home, kits.home, -1], [away, kits.away, 1]]) {
    const kitX = mid + side * (half - kitSize / 2);
    add(tileIcon(scene, kitX, rowY, kitSize, kitTexture(scene, kit, '')));
    const name = titleText(scene, kitX - side * (kitSize / 2 + 10), rowY, club.short, F(28), club.id === (match.userIsHome ? match.home : match.away) ? PALETTE.yellow : PALETTE.titleFill);
    add(fit(name.setOrigin(side < 0 ? 0 : 1, 0.5), half - kitSize - 10 - gap));
  }
  add(titleText(scene, mid, rowY, match.played ? `${match.hg} - ${match.ag}` : t('common.vs'), F(match.played ? 32 : 26)));

  let note = t(match.neutral ? 'cal.neutral' : match.userIsHome ? 'cal.home' : 'cal.away');
  let color = '#aeb6c6';
  if (match.played) {
    color = OUTCOME[match.outcome].text;
    note = t(`cal.${match.outcome}`);
    if (match.pens) note = t('cal.pens');
    const through = match.through ?? match.won;
    if (through !== null && through !== undefined && match.comp === 'cup') note += `  ·  ${t(through ? 'cal.through' : 'cal.out')}`;
  } else if (match.classic) {
    note += `  ·  ${t('cal.classic')}`;
    color = '#ff8a8a';
  }
  add(fit(uiText(scene, mid, y + h * 0.85, note, F(16), color), right - left));
  return parts;
}
