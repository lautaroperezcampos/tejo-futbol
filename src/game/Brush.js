// Draws the shapes that change every frame of a match (eyes, rings, shadows, particles,
// touch controls...) with images of a few ready-made textures, tinted and scaled. A Graphics
// works out every circle again point by point on each frame, which was most of the frame's
// time on a phone; an image costs next to nothing.
// It's used like a Graphics (clear, fillStyle, fillCircle, lineStyle, strokeCircle...), but
// only has the shapes below. For things that don't change, use bake() instead.
import * as Phaser from 'phaser';

// Radius, in pixels, of the circle textures: each shape uses the smallest one it fits in
// (a big one shrunk a lot looks jagged).
const SIZES = [16, 48, 140];
const PAD = 2; // transparent border, so the edge stays smooth
const RING_STEPS = 40; // ring textures: thickness / radius, rounded to 1/40

function sizeFor(r) {
  return SIZES.find((s) => s >= r) ?? SIZES[SIZES.length - 1];
}

function makeTexture(textures, key, size, draw) {
  if (textures.exists(key)) return key;
  const canvas = textures.createCanvas(key, size, size);
  canvas.context.fillStyle = canvas.context.strokeStyle = '#ffffff';
  draw(canvas.context, size / 2);
  canvas.refresh();
  return key;
}

function dotTexture(textures, s) {
  return makeTexture(textures, `brush-dot-${s}`, (s + PAD) * 2, (ctx, c) => {
    ctx.beginPath();
    ctx.arc(c, c, s, 0, Math.PI * 2);
    ctx.fill();
  });
}

// A ring whose outer edge has radius s; step: its thickness, in 1/40 of the outer radius.
function ringTexture(textures, s, step) {
  return makeTexture(textures, `brush-ring-${s}-${step}`, (s + PAD) * 2, (ctx, c) => {
    const w = (s * step) / RING_STEPS;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.arc(c, c, s - w / 2, 0, Math.PI * 2);
    ctx.stroke();
  });
}

export default class Brush {
  constructor(scene, depth) {
    this.scene = scene;
    this.textures = scene.textures;
    this.layer = scene.add.layer().setDepth(depth);
    this.pixel = makeTexture(this.textures, 'brush-pixel', 8, (ctx) => ctx.fillRect(0, 0, 8, 8));
    this.images = [];
    this.used = 0;
    this.fillStyle(0xffffff, 1);
    this.lineStyle(1, 0xffffff, 1);
  }

  // Starts a new frame. Images of the last one that aren't used again stay hidden.
  clear() {
    for (let i = 0; i < this.used; i++) this.images[i].visible = false;
    this.used = 0;
    return this;
  }

  fillStyle(color, alpha = 1) {
    this.fill = { color, alpha };
    return this;
  }

  lineStyle(width, color, alpha = 1) {
    this.line = { width, color, alpha };
    return this;
  }

  put(key, x, y, scaleX, scaleY, rotation, { color, alpha }) {
    let image = this.images[this.used];
    if (!image) {
      image = new Phaser.GameObjects.Image(this.scene, 0, 0, key);
      this.layer.add(image);
      // Only the cameras that show the layer (the match has one for the play and one for
      // the scoreboard).
      image.cameraFilter = this.layer.cameraFilter;
      this.images.push(image);
    }
    this.used++;
    if (image.texture.key !== key) image.setTexture(key);
    image.setPosition(x, y).setScale(scaleX, scaleY).setRotation(rotation).setTint(color).setAlpha(alpha);
    image.visible = alpha > 0;
  }

  fillCircle(x, y, r) {
    this.fillEllipse(x, y, r * 2, r * 2);
  }

  fillEllipse(x, y, w, h) {
    const s = sizeFor(Math.max(w, h) / 2);
    this.put(dotTexture(this.textures, s), x, y, w / 2 / s, h / 2 / s, 0, this.fill);
  }

  strokeCircle(x, y, r) {
    const outer = r + this.line.width / 2;
    const s = sizeFor(outer);
    const step = Math.max(1, Math.min(RING_STEPS, Math.round((this.line.width / outer) * RING_STEPS)));
    this.put(ringTexture(this.textures, s, step), x, y, outer / s, outer / s, 0, this.line);
  }

  // Rectangle centred on x, y.
  fillRotatedRect(x, y, w, h, rotation) {
    this.put(this.pixel, x, y, w / 8, h / 8, rotation, this.fill);
  }

  lineBetween(x1, y1, x2, y2) {
    const len = Math.hypot(x2 - x1, y2 - y1);
    this.put(this.pixel, (x1 + x2) / 2, (y1 + y2) / 2, len / 8, this.line.width / 8, Math.atan2(y2 - y1, x2 - x1), this.line);
  }

  // Part of a circle, clockwise from one angle to the other, made of short straight bits.
  strokeArc(x, y, r, from, to) {
    const sweep = to - from;
    if (sweep <= 0) return;
    if (sweep >= Math.PI * 2 - 0.001) {
      this.strokeCircle(x, y, r);
      return;
    }
    const n = Math.max(1, Math.ceil(sweep / 0.2));
    const a = sweep / n;
    // Long enough for the outer edges to meet.
    const len = 2 * (r + this.line.width / 2) * Math.tan(a / 2);
    for (let i = 0; i < n; i++) {
      const mid = from + (i + 0.5) * a;
      this.put(this.pixel, x + Math.cos(mid) * r, y + Math.sin(mid) * r, this.line.width / 8, len / 8, mid, this.line);
    }
  }
}
