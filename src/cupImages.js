// Trophies that come as an image (public/copas/, 560 x 760, transparent background). They are
// loaded before the game starts (src/main.js); src/art.js makes the textures.
const FILES = { libCup: 'libertad', sudCup: 'sudamerica' };
const images = {};

export const cupImage = (key) => images[key] ?? null;

export function loadCupImages() {
  return Promise.all(Object.entries(FILES).map(([key, file]) => new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      images[key] = img;
      resolve();
    };
    img.onerror = () => resolve(); // art.js shows the plain golden cup instead
    img.src = `${import.meta.env.BASE_URL}copas/${file}.png`;
  })));
}
