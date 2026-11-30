# QRCode Studio

Générateur de QR codes stylés, 100 % côté navigateur (aucune donnée envoyée).

- **Contenus** : lien, texte, Wi‑Fi, contact (vCard 3.0), e‑mail, téléphone, SMS, lieu (geo).
- **Style** : 6 formes de modules, silhouette carrée ou ronde, dégradés linéaires/radiaux, 6 cadres et 5 yeux de coin, 8 styles prêts.
- **Logo** : 22 icônes avec pastille personnalisable, ou ton image (fichier, glisser-déposer, coller).
- **Cadre** : étiquette « Scannez-moi » en haut ou en bas, incluse dans l’export.
- **Export** : PNG, SVG vectoriel, JPG, WebP jusqu’à 4096 px, copie dans le presse-papiers.
- **Garde-fous** : contraste WCAG, QR inversé, logo trop grand pour le niveau de correction.
- Réglages mémorisés localement, thème clair/sombre automatique.

## Développement

```bash
npm install
npm run dev        # serveur local
npm run check      # prettier + eslint + tsc + vitest
npm run build      # build statique dans dist/
```

Stack : Vite, TypeScript strict, [qr-code-styling](https://github.com/kozakdenys/qr-code-styling), modern-normalize. Qualité : ESLint (`strictTypeChecked`), Prettier, Vitest (logique pure + liaison formulaire sous jsdom).

## Déploiement GitHub Pages

1. Pousse le dépôt sur GitHub (branche `main`).
2. Dans **Settings → Pages**, choisis **Source : GitHub Actions**.
3. Chaque push sur `main` lance `.github/workflows/deploy.yml` : vérifications, build, publication.

Le build utilise des chemins relatifs (`base: './'`), il fonctionne quel que soit le nom du dépôt.

## Structure

```
src/
  state.ts       état de l'UI (type, valeurs par défaut, persistance)
  payload.ts     contenu → chaîne encodée (Wi‑Fi, vCard, mailto…)
  qr-options.ts  état → options qr-code-styling + avertissements de lecture
  frame.ts       cadre avec étiquette (canvas et SVG)
  icons.ts       pictogrammes et pastille
  presets.ts     styles prêts
  form.ts        liaison formulaire ↔ état
  main.ts        câblage DOM, aperçu, export
```
