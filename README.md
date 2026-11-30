# QRCode Studio

Générateur de QR codes stylés, 100 % côté navigateur (aucune donnée envoyée).

- **Contenus** : lien, texte, Wi‑Fi, contact (vCard 3.0), e‑mail, téléphone, SMS, WhatsApp, événement (iCalendar), virement SEPA (EPC « Girocode », IBAN vérifié), lieu (geo).
- **Style** : 18 styles prêts (Papyrus, Art déco, Seventies, Terminal…), coins maison feuille / Art déco / losange, 6 formes de modules, silhouette carrée ou ronde, dégradés linéaires/radiaux, 6 cadres et 5 yeux de coin, 8 styles prêts.
- **Logo** : 22 icônes maison + la bibliothèque Font Awesome Free (~2 000 icônes, dont les logos de marques), recherche en français ou en anglais, chargée à la demande. Ou ton image (fichier, glisser-déposer, coller).
- **Cadre** : étiquette « Scannez-moi » en haut ou en bas, incluse dans l’export.
- **Export** : PNG, SVG vectoriel, JPG, WebP jusqu’à 4096 px, copie dans le presse-papiers.
- **Test de lecture réel** : chaque aperçu est relu par un décodeur (jsQR) et comparé au contenu attendu.
- **Génération en lot** : une ligne = un QR, même style, ZIP de PNG ou SVG (jusqu’à 500).
- **Lien de partage** : recrée le QR à l’identique, sans les champs des autres types de contenu.
- **Impression** : taille en cm à 300 dpi et distance de lecture conseillée.
- **Garde-fous** : contraste WCAG, QR inversé, logo trop grand pour le niveau de correction, IBAN et dates invalides.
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
  scan.ts        relecture du QR rendu (jsQR, chargé à la demande)
  bulk.ts        analyse des lignes de la génération en lot
  share.ts       lien de partage (#s=…)
  form.ts        liaison formulaire ↔ état
  main.ts        câblage DOM, aperçu, export
```

## Crédits

Icônes [Font Awesome Free](https://fontawesome.com/license/free) sous licence CC BY 4.0. Les logos de marques restent la propriété de leurs détenteurs.
