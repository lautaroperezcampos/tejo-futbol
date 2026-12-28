// Kits without a drawing of their own (src/kitImages.js), drawn by the game in the same
// style: the black outline, the shine and the shadow come from public/kits/_luz.png, taken
// from the hand-drawn kits, and what goes under it (the shirt) is painted here. Everything
// is in that image's 512 x 512 space.
//
// A kit is { pattern, colors: [main, second] } plus, all optional:
//   weave    a soft drawing on the cloth, tone on tone (WEAVES; only on 'trim' / 'solid')
//   vertical a 'band' that goes down the shirt instead of across
//   line     colour of a thin line between the stripes
import { TEAM_BY_ID } from './league/teams.js';
import { NATION_BY_ID } from './cup/nations.js';

const SIZE = 512;
export const KIT_CENTER = { x: 257, y: 255 };
export const KIT_BODY_R = 215; // the shirt, up to under the outline
const RIM_R = 194; // 'trim': the second colour shows from here to the outline
const { x: CX, y: CY } = KIT_CENTER;
const LEFT = CX - 214;
const WIDTH = 428;

const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => {
  const to = rgb(b);
  return `rgb(${rgb(a).map((v, i) => Math.round(v + (to[i] - v) * t)).join(',')})`;
};
const luma = (hex) => {
  const [r, g, b] = rgb(hex);
  return 0.3 * r + 0.59 * g + 0.11 * b;
};

function polyline(ctx, points, close = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  if (close) ctx.closePath();
}

// Each one paints the whole square in the colour already set (fill and stroke): `main` is
// the shirt's colour, for the ones that need to cover what's under them.
const WEAVES = {
  aztec(ctx) {
    ctx.lineWidth = 9;
    for (let y = 20; y < SIZE; y += 46) {
      const line = [[0, y]];
      for (let x = 0; x < SIZE; x += 32) line.push([x + 16, y + 16], [x + 32, y]);
      polyline(ctx, line);
      ctx.stroke();
      for (let x = 16; x < SIZE; x += 64) {
        polyline(ctx, [[x, y + 22], [x + 9, y + 31], [x, y + 40], [x - 9, y + 31]], true);
        ctx.fill();
      }
    }
  },
  waves(ctx, main) {
    ctx.lineWidth = 5;
    const tone = ctx.fillStyle;
    ctx.fillStyle = main;
    for (let row = 0; row < 16; row++) {
      for (let col = -1; col < 9; col++) {
        for (const r of [32, 21, 10]) {
          ctx.beginPath();
          ctx.arc(col * 68 + (row % 2) * 34, row * 34 + 30, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
    }
    ctx.fillStyle = tone;
  },
  chevrons(ctx) {
    ctx.lineWidth = 14;
    for (let y = -40; y < 560; y += 58) {
      polyline(ctx, [[0, y + 120], [CX, y], [514, y + 120]]);
      ctx.stroke();
    }
  },
  yoke(ctx) {
    polyline(ctx, [[0, 330], [CX, 200], [514, 330], [SIZE, 0], [0, 0]], true);
    ctx.fill();
  },
  diamonds(ctx) {
    ctx.lineWidth = 6;
    for (let i = -8; i < 16; i++) {
      polyline(ctx, [[i * 52, 0], [i * 52 + 300, SIZE]]);
      ctx.stroke();
      polyline(ctx, [[i * 52, 0], [i * 52 - 300, SIZE]]);
      ctx.stroke();
    }
  },
  pinstripes(ctx) {
    for (let x = CX - 5 * 42; x < SIZE; x += 42) ctx.fillRect(x - 3, 0, 6, SIZE);
  },
  shadowStripes(ctx) {
    for (let x = CX - 26 - 4 * 104; x < SIZE; x += 104) ctx.fillRect(x, 0, 52, SIZE);
  },
  hoops(ctx) {
    for (let y = 22; y < SIZE; y += 76) ctx.fillRect(0, y, SIZE, 38);
  },
  diagonals(ctx) {
    ctx.lineWidth = 16;
    for (let x = -SIZE; x < SIZE * 2; x += 54) {
      polyline(ctx, [[x, SIZE], [x + 300, 0]]);
      ctx.stroke();
    }
  },
  dots(ctx) {
    for (let row = 0; row < 15; row++) {
      for (let col = 0; col < 14; col++) {
        ctx.beginPath();
        ctx.arc(col * 40 + (row % 2) * 20, row * 36 + 6, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  triangles(ctx) {
    for (let row = 0; row < 9; row++) {
      for (let col = -1; col < 9; col++) {
        const x = col * 66 + (row % 2) * 33;
        const y = row * 60;
        polyline(ctx, [[x, y + 52], [x + 33, y + 4], [x + 66, y + 52]], true);
        ctx.fill();
      }
    }
  },
  hexagons(ctx) {
    ctx.lineWidth = 6;
    const r = 38;
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 9; col++) {
        const x = col * r * Math.sqrt(3) + (row % 2) * r * Math.sqrt(3) * 0.5;
        const points = [];
        for (let k = 0; k < 6; k++) points.push([x + r * Math.sin((k * Math.PI) / 3), row * r * 1.5 + r * Math.cos((k * Math.PI) / 3)]);
        polyline(ctx, points, true);
        ctx.stroke();
      }
    }
  },
  tiles(ctx) {
    for (let row = 0; row < 11; row++) {
      for (let col = 0; col < 11; col++) if ((row + col) % 2) ctx.fillRect(col * 48 - 7, row * 48 - 9, 48, 48);
    }
  },
  rays(ctx) {
    for (let k = 0; k < 14; k++) {
      const a = (k * Math.PI) / 7;
      polyline(ctx, [[CX, 470], [CX + Math.cos(a) * 700, 470 + Math.sin(a) * 700], [CX + Math.cos(a + 0.22) * 700, 470 + Math.sin(a + 0.22) * 700]], true);
      ctx.fill();
    }
  },
  ripples(ctx) {
    ctx.lineWidth = 8;
    for (let y = 0; y < 560; y += 36) {
      ctx.beginPath();
      for (let x = 0; x <= SIZE; x += 8) ctx.lineTo(x, y + Math.sin(x / 26) * 11);
      ctx.stroke();
    }
  },
  sleeves(ctx) {
    ctx.fillRect(0, 0, 124, SIZE);
    ctx.fillRect(390, 0, 124, SIZE);
  },
  shards(ctx) {
    for (let i = 0; i < 9; i++) {
      const x = i * 62 - 20;
      polyline(ctx, [[x, SIZE], [x + 62, SIZE], [x + 50 + (i % 3) * 14, 300 - ((i * 53) % 130)]], true);
      ctx.fill();
    }
  },
  fade(ctx, main) {
    const down = ctx.createLinearGradient(0, 130, 0, 440);
    down.addColorStop(0, main);
    down.addColorStop(1, ctx.fillStyle);
    ctx.fillStyle = down;
    ctx.fillRect(0, 0, SIZE, SIZE);
  },
};

// Paints the shirt over the whole square; whoever calls it clips it to the round player.
export function paintKit(ctx, kit) {
  const [main, second = main] = kit.colors;
  ctx.fillStyle = main;
  ctx.fillRect(0, 0, SIZE, SIZE);
  ctx.fillStyle = second;
  ctx.strokeStyle = second;

  switch (kit.pattern) {
    case 'stripes': {
      const w = WIDTH / 7;
      for (let i = 1; i < 7; i += 2) ctx.fillRect(LEFT + i * w, 0, w, SIZE);
      if (!kit.line) break;
      ctx.fillStyle = kit.line;
      for (let i = 1; i < 7; i++) ctx.fillRect(LEFT + i * w - 3, 0, 6, SIZE);
      break;
    }
    case 'band':
      if (kit.vertical) ctx.fillRect(CX - 85, 0, 170, SIZE);
      else ctx.fillRect(0, CY - 70, SIZE, 140);
      break;
    case 'sash':
      ctx.lineWidth = 92;
      polyline(ctx, [[CX - 300, CY + 300], [CX + 300, CY - 300]]);
      ctx.stroke();
      break;
    case 'halves':
      ctx.fillRect(CX, 0, SIZE, SIZE);
      break;
    case 'checks': { // checkerboard
      const sq = WIDTH / 5;
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j < 5; j++) if ((i + j) % 2) ctx.fillRect(LEFT + i * sq, CY - 214 + j * sq, sq + 1, sq + 1);
      }
      break;
    }
    case 'v':
      ctx.lineWidth = 88;
      polyline(ctx, [[LEFT, CY - 214], [CX, CY + 96], [LEFT + WIDTH, CY - 214]]);
      ctx.stroke();
      break;
    case 'trim':
    default: { // 'solid': the same without the rim
      const trim = kit.pattern === 'trim';
      if (trim) ctx.fillRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.beginPath();
      ctx.arc(CX, CY, trim ? RIM_R : KIT_BODY_R, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = main;
      ctx.fillRect(0, 0, SIZE, SIZE);
      if (WEAVES[kit.weave]) {
        // Tone on tone: light shirts take a bit of the second colour, dark ones lighten up
        // and the ones in between go darker.
        const l = luma(main);
        const tone = l > 200 ? mix(main, second, 0.16) : l < 75 ? mix(main, '#ffffff', 0.14) : mix(main, '#000000', 0.17);
        ctx.fillStyle = ctx.strokeStyle = tone;
        WEAVES[kit.weave](ctx, main);
      }
      ctx.restore();
    }
  }
}

// What makes two kits look different besides the pattern and the colours (texture keys).
export const kitDetails = (kit) => ['weave', 'vertical', 'line'].map((k) => (kit[k] ? `-${kit[k]}` : '')).join('');

// ---------- who wears what ----------

// Details picked by hand: [home, away].
const PICKED = {
  mexico: [{ weave: 'aztec' }, { weave: 'diamonds' }],
  japon: [{ weave: 'waves' }, { weave: 'rays' }],
  corea: [{ weave: 'chevrons' }, { weave: 'shards' }],
  canada: [{ weave: 'yoke' }, {}],
  eeuu: [{ weave: 'hoops' }, { weave: 'diagonals' }],
  chile: [{}, { weave: 'triangles' }],
  costarica: [{ weave: 'ripples' }, { weave: 'pinstripes' }],
  panama: [{ weave: 'tiles' }, { weave: 'waves' }],
  iran: [{ weave: 'hexagons' }, { weave: 'chevrons' }],
  qatar: [{ weave: 'shards' }, { weave: 'triangles' }],
  irak: [{ weave: 'diamonds' }, { weave: 'hexagons' }],
  arabia: [{ weave: 'rays' }, {}],
  uzbekistan: [{ weave: 'aztec' }, { weave: 'tiles' }],
  nzelanda: [{}, { weave: 'ripples' }],
  quilmes: [{}, { weave: 'ripples' }],
  sevilla: [{}, { weave: 'diagonals' }],
  benfica: [{}, { weave: 'shadowStripes' }],
  tottenham: [{ weave: 'chevrons' }, {}],
  chacarita: [{ line: '#ffffff' }, { weave: 'shadowStripes' }],
  ajax: [{ vertical: true }, { weave: 'diamonds' }],
};

// Everybody else takes turns, in the order of the clubs' lists, so the clubs of a league
// don't repeat each other: one kit in four is plain and the rest have a weave.
const NAMES = Object.keys(WEAVES);

// When the game starts, before the editor's changes (src/main.js).
export function dressClubs() {
  let turn = 0;
  for (const team of [...Object.values(TEAM_BY_ID), ...Object.values(NATION_BY_ID)]) {
    ['home', 'away'].forEach((side, i) => {
      const kit = team[side];
      if (!kit || kit.image) return;
      const plain = turn % 4 === 3;
      const auto = kit.pattern === 'trim' && !plain ? { weave: NAMES[(turn * 5) % NAMES.length] } : {};
      if (kit.pattern === 'trim') turn++;
      team[side] = { ...kit, ...(PICKED[team.id]?.[i] ?? auto) };
    });
  }
}
