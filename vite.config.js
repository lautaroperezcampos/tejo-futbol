import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the build also works from a subfolder (itch.io serves it that way).
  base: './',
  build: {
    // Phaser alone is ~1.5 MB, so the default 500 kB warning is just noise.
    chunkSizeWarningLimit: 2500,
  },
});
