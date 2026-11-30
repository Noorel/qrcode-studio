import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Chemins relatifs : le build fonctionne sur https://<user>.github.io/<repo>/ quel que soit le nom du dépôt.
  base: './',
  // Les packs Font Awesome (~1 Mo brut) sont des morceaux chargés à la demande, pas au démarrage.
  build: { target: 'es2022', chunkSizeWarningLimit: 1000 },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
