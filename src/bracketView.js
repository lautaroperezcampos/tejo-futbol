// Shared drawing of knockout ties for the league and the career's cups: the 16-team
// bracket (four ties on each side closing in on the final in the middle), single tie
// boxes and the list of matches with scores. Everything is added to `add` (usually a
// container's add) so a screen can clear it all at once. userId: the user's club,
// highlighted in yellow.
import { GAME_W, COLORS, PALETTE, FONTS } from './config.js';
import { kitTexture } from './art.js';
import { uiText } from './ui.js';
import { TEAM_BY_ID } from './league/teams.js';
import { t } from './i18n.js';

const CX = GAME_W / 2;
// w: tie width in each column, from the outside in; only the first one has room for full
// names.
export const BRACKET = { headY: 164, top: 182, bottom: 870, w: [156, 82, 82], finalW: 104, gap: 9, rowH: 42 };

// rounds: [round of 16 (8 ties), quarters (4), semis (2), final (1)], the later ones
// missing while they haven't been drawn. reveal: the ties pop in one by one.
export function drawBracket(scene, add, rounds, userId, reveal = false) {
  const { headY, top, bottom, w, gap, finalW } = BRACKET;
  const lines = scene.add.graphics();
  add(lines);
  lines.lineStyle(3, 0xffffff, 0.45);
  const slot = (bottom - top) / 4;
  const midY = top + slot * 2;
  add(scene.add.image(CX, midY - 150, 'trophy').setScale(0.3));
  add(uiText(scene, CX, headY, t('league.col.2'), 14, PALETTE.yellow));

  [0, 1].forEach((side) => {
    let x = 10;
    w.forEach((width, r) => {
      const count = 4 >> r;
      const left = side === 0 ? x : GAME_W - x - width;
      add(uiText(scene, left + width / 2, headY, t(`league.col.${16 >> r}`), 14, PALETTE.yellow));
      for (let k = 0; k < count; k++) {
        const y = top + slot * (2 ** r) * (k + 0.5);
        drawTie(scene, add, left, y, width, rounds[r]?.[k + side * count], userId, { compact: r > 0, delay: reveal ? (r * 4 + k) * 70 : null });
        // Elbow to the tie this one feeds (a straight line into the final).
        const fromX = side === 0 ? left + width : left;
        const toX = side === 0 ? fromX + gap : fromX - gap;
        const parentY = r === w.length - 1 ? y : top + slot * (2 ** (r + 1)) * (Math.floor(k / 2) + 0.5);
        const elbowX = (fromX + toX) / 2;
        lines.lineBetween(fromX, y, elbowX, y);
        lines.lineBetween(elbowX, y, elbowX, parentY);
        lines.lineBetween(elbowX, parentY, toX, parentY);
      }
      x += width + gap;
    });
  });
  drawTie(scene, add, CX - finalW / 2, midY, finalW, rounds[3]?.[0], userId, { compact: true, delay: reveal ? 16 * 70 : null });
  if (rounds.flat().some((m) => m.pens)) add(uiText(scene, CX, bottom + 8, t('cup.pens'), 14, '#bfb3ff'));

  if (reveal) {
    lines.setAlpha(0);
    scene.tweens.add({ targets: lines, alpha: 1, delay: 500, duration: 500 });
  }
}

// One tie, vertically centred on y; an empty box while it's undecided. compact: a
// three-letter code instead of the name. delay: pop in after that many ms (null: no pop).
export function drawTie(scene, add, x, y, w, m, userId, { compact = false, delay = null } = {}) {
  const { rowH } = BRACKET;
  const g = scene.add.graphics();
  const tie = scene.add.container(x, y - rowH, [g]);
  add(tie);
  g.fillStyle(COLORS.ink, 1);
  g.fillRoundedRect(-3, -3, w + 6, rowH * 2 + 6, 10);

  [['a', 'ag'], ['b', 'bg']].forEach(([side, goals], row) => {
    const rowY = row * rowH;
    const cy = rowY + rowH / 2;
    const id = m?.[side];
    const isUser = id === userId;
    g.fillStyle(isUser ? COLORS.yellow : (row ? 0x24164f : 0x2a1a5c), 1);
    g.fillRoundedRect(0, rowY, w, rowH, row ? { tl: 0, tr: 0, bl: 8, br: 8 } : { tl: 8, tr: 8, bl: 0, br: 0 });
    if (!id) return;
    const team = TEAM_BY_ID[id];
    const lost = m.winner && m.winner !== id;
    const color = isUser ? PALETTE.ink : PALETTE.white;
    const style = { fontFamily: FONTS.ui, fontStyle: '900', fontSize: '14px', color };
    const kit = scene.add.image(18, cy, kitTexture(scene, team.home, '')).setScale(0.2);
    const code = team.short.replace(/[^A-ZÁÉÍÓÚÑ]/g, '').slice(0, 3);
    const name = scene.add.text(34, cy, compact ? code : team.short, style).setOrigin(0, 0.5);
    tie.add([kit, name]);
    let room = w - 40;
    if (m[goals] !== null && m[goals] !== undefined) {
      const pens = m.pens && m.winner === id ? '*' : '';
      const score = scene.add.text(w - 6, cy, `${m[goals]}${pens}`, { ...style, fontFamily: FONTS.title, fontSize: '16px' }).setOrigin(1, 0.5);
      tie.add(score);
      room -= score.width + 4;
    }
    if (name.width > room) name.setScale(room / name.width);
    if (lost) {
      kit.setAlpha(0.45);
      name.setAlpha(0.45);
    }
  });

  if (delay !== null) {
    tie.setAlpha(0).setScale(0.8);
    scene.tweens.add({ targets: tie, alpha: 1, scale: 1, delay, duration: 220, ease: 'Back.Out' });
  }
}

// One row per match: { a, b, ag, bg, pens, winner }, with kits and the score (or VS),
// from y = top down to bottom (rows get shorter when there are many).
export function drawMatchList(scene, add, list, userId, top, bottom) {
  const rowH = Math.min(62, (bottom - top) / list.length);
  const fontSize = rowH < 40 ? 16 : 19;
  const g = scene.add.graphics();
  add(g);
  list.forEach((m, i) => {
    const y = top + i * rowH;
    const cy = y + rowH / 2;
    const home = TEAM_BY_ID[m.a];
    const away = TEAM_BY_ID[m.b];
    const isUser = m.a === userId || m.b === userId;
    g.fillStyle(isUser ? COLORS.yellow : COLORS.ink, isUser ? 1 : 0.88);
    g.fillRoundedRect(40, y + 2, GAME_W - 80, rowH - 4, 12);
    const color = isUser ? PALETTE.ink : PALETTE.white;
    const style = (won) => ({
      fontFamily: FONTS.ui, fontStyle: '900', fontSize: `${fontSize}px`,
      color: m.winner && !won ? (isUser ? '#6b5a00' : '#8f86b8') : color,
    });
    const kitScale = rowH < 40 ? 0.18 : 0.24;
    add(scene.add.image(70, cy, kitTexture(scene, home.home, '')).setScale(kitScale));
    add(scene.add.text(CX - 70, cy, home.short, style(m.winner === m.a)).setOrigin(1, 0.5));
    const score = m.ag === null || m.ag === undefined ? t('common.vs') : `${m.ag} - ${m.bg}${m.pens ? '*' : ''}`;
    add(scene.add.text(CX, cy, score, { fontFamily: FONTS.title, fontSize: `${fontSize + 3}px`, color }).setOrigin(0.5));
    add(scene.add.text(CX + 70, cy, away.short, style(m.winner === m.b)).setOrigin(0, 0.5));
    add(scene.add.image(GAME_W - 70, cy, kitTexture(scene, away.home, '')).setScale(kitScale));
  });
  if (list.some((m) => m.pens)) add(uiText(scene, CX, bottom + 6, t('cup.pens'), 15, '#bfb3ff'));
}
