import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths so the build works from any folder (artifact link, GitHub Pages, Capacitor).
  base: './',
  build: { outDir: 'dist', chunkSizeWarningLimit: 2000 },
});
