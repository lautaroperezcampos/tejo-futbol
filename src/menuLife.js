// What moves behind the menus: clouds drifting across the sky. They depend on the clock, so
// changing screens doesn't make them jump.
import { GAME_W, GAME_H, MENU_LIFE } from './config.js';

// Runs fn(now) on every frame while the screen is open.
function everyFrame(scene, fn) {
  const tick = () => fn(performance.now());
  tick();
  scene.events.on('update', tick);
  scene.events.once('shutdown', () => scene.events.off('update', tick));
}

// The sky and its clouds. top: the screen's top; k: the background's scale. clipH: only
// this much of it, from the top (the strip that hides a list's rows). Returns its images.
export function addSky(scene, top, k, { clipH = null, depth = 0 } = {}) {
  const height = clipH ?? GAME_H * k;
  const sky = scene.add.image(0, top, 'menuSky').setOrigin(0).setDepth(depth);
  sky.setScale(GAME_W / sky.width, k);
  if (clipH !== null) sky.setCrop(0, 0, sky.width, height / k);
  const { w, h, list, margin } = MENU_LIFE.clouds;
  const clouds = list.map((cloud) => {
    const scale = cloud.scale * k;
    const y = cloud.y * k;
    const image = scene.add.image(0, top + y, 'cloud').setOrigin(0).setScale(scale).setDepth(depth);
    if (clipH !== null) image.setCrop(0, 0, w, Math.max(0, Math.min(h, (height - y) / scale)));
    return { image, cloud, span: GAME_W + w * scale + margin, left: -w * scale };
  });
  everyFrame(scene, (now) => {
    for (const { image, cloud, span, left } of clouds) {
      image.x = left + ((cloud.x * span + (now / 1000) * cloud.speed) % span);
    }
  });
  return [sky, ...clouds.map((c) => c.image)];
}
