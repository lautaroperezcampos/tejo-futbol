// Kits drawn by hand: a PNG per kit in public/kits/ (512 x 512, transparent background,
// the round player seen from above with its outline, shine and shading, no number). A kit
// uses one with `image: '<file name without .png>'` (src/league/teams.js); its pattern and
// colours stay as the fallback and for the colour-clash check. Every image is loaded before
// the game starts (src/main.js), so kitTexture (src/art.js) can draw it straight away.
import { TEAM_BY_ID } from './league/teams.js';
import { NATIONS } from './cup/nations.js';

const images = {};
// Outline, shine and shadow of the hand-drawn kits, on their own: they go over the shirts
// the game paints (src/kitArt.js).
const LIGHT = '_luz';
export const kitLight = () => images[LIGHT] ?? null;

// The visible part of the image (where it isn't transparent), so a drawing that isn't
// exactly centred or square still fills the player.
function visibleBox(img) {
  const canvas = document.createElement('canvas');
  canvas.width = img.width;
  canvas.height = img.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, img.width, img.height);
  let left = img.width;
  let right = -1;
  let top = img.height;
  let bottom = -1;
  for (let y = 0; y < img.height; y++) {
    for (let x = 0; x < img.width; x++) {
      if (data[(y * img.width + x) * 4 + 3] > 16) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }
  if (right < 0) return { x: 0, y: 0, w: img.width, h: img.height };
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1 };
}

function loadOne(name) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images[name] = { img, box: visibleBox(img) };
      resolve();
    };
    img.onerror = () => resolve(); // the kit falls back to its pattern and colours
    img.src = `${import.meta.env.BASE_URL}kits/${name}.png`;
  });
}

export function loadKitImages() {
  const names = new Set([LIGHT]);
  for (const team of [...Object.values(TEAM_BY_ID), ...NATIONS]) {
    for (const kit of [team.home, team.away]) if (kit?.image) names.add(kit.image);
  }
  return Promise.all([...names].map(loadOne));
}

// { img, box } for a kit's drawing, or null if it has none (or it couldn't load).
export function kitImage(kit) {
  return (kit?.image && images[kit.image]) || null;
}
