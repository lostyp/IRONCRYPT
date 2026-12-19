import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    build: {
      // M5-B: split the single ~1.3MB entry chunk so no chunk crosses the
      // 500 kB warning line (Steam 商业级加载体验). Story/act script data,
      // i18n strings, pixel-art rigs, React vendor code and the overlay
      // layer each get their own chunk; remaining game code stays in
      // 'game-core'. Cache-friendly: data chunks change only when content
      // changes, vendor rarely changes.
      //
      // NOTE: this Vite ships rolldown — the classic `output.manualChunks`
      // function form gets mis-migrated there (several groups collapse), so
      // we use rolldown's native `codeSplitting.groups`. Groups match by
      // absolute module id; array order = priority (specific first).
      rollupOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'vendor-react',
                test: /node_modules[\\/](react|react-dom|scheduler)[\\/]/,
              },
              {
                name: 'story-acts',
                test: /[\\/]src[\\/]game[\\/]story[\\/]acts[\\/]|[\\/]src[\\/]game[\\/]story[\\/](storyData|storyI18n|mainScripts)\./,
              },
              {
                name: 'i18n',
                test: /[\\/]src[\\/]game[\\/]i18n\./,
              },
              {
                name: 'render-rigs',
                test: /[\\/]src[\\/]game[\\/](sprites|characterRig|npcRigs)\./,
              },
              {
                name: 'content-data',
                test: /[\\/]src[\\/]game[\\/](boss|weapons|inventory|entities)[\\/]|[\\/]src[\\/]game[\\/]data\.|[\\/]src[\\/]game[\\/]story[\\/](events|heroQuests|fragments)\./,
              },
              {
                name: 'ui-overlays',
                test: /[\\/]src[\\/]components[\\/]/,
              },
              {
                name: 'game-core',
                test: /[\\/]src[\\/]game[\\/]/,
              },
            ],
          },
        },
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
