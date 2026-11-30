import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Génère les icônes PWA (192, 512, maskable, Apple) à partir du favicon : npm run icons
export default defineConfig({
  preset: {
    ...minimal2023Preset,
    maskable: { ...minimal2023Preset.maskable, resizeOptions: { background: '#3446e8' } },
    apple: { ...minimal2023Preset.apple, resizeOptions: { background: '#3446e8' } },
  },
  images: ['public/favicon.svg'],
});
