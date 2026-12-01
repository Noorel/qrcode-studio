# QRCode Studio

[![CI & GitHub Pages](https://github.com/Noorel/qrcode-studio/actions/workflows/deploy.yml/badge.svg)](https://github.com/Noorel/qrcode-studio/actions/workflows/deploy.yml)

Générateur de QR codes stylés, **100 % dans le navigateur** : aucune donnée envoyée, aucun compte, installable comme une app et utilisable hors ligne.

**→ [noorel.github.io/qrcode-studio](https://noorel.github.io/qrcode-studio/)**

![Vue d'ensemble de QRCode Studio](docs/screenshots/hero.png)

## Galerie

Chaque rendu ci-dessous est relu par le décodeur intégré avant d'être affiché.

![Huit styles prêts : Papyrus, Art déco, Seventies, Vaporwave, Néon, Botanique, Terminal, Médaillon](docs/screenshots/gallery.png)

## Fonctionnalités

### Des contenus prêts à scanner

| Type          | Ce que fait le téléphone                                  |
| ------------- | --------------------------------------------------------- |
| Lien, texte   | Ouvre la page / affiche le texte                          |
| Wi‑Fi         | Se connecte au réseau (WPA, WEP, ouvert, masqué)          |
| Contact       | Ajoute une fiche vCard 3.0                                |
| E‑mail, SMS   | Prépare le message avec destinataire, objet, texte        |
| Téléphone     | Lance l'appel                                             |
| WhatsApp      | Ouvre la conversation avec un message prérempli           |
| Événement     | Ajoute au calendrier (iCalendar)                          |
| Virement SEPA | Préremplit le virement dans l'app bancaire (EPC/Girocode) |
| Lieu          | Ouvre la carte aux coordonnées                            |

Les saisies sont contrôlées : clé de l'IBAN, montant, dates de l'événement, coordonnées.

![Virement SEPA avec cadre « PAYER ICI »](docs/screenshots/sepa.png)

### Un style sur mesure

- **18 styles prêts** : Papyrus, Parchemin, Art déco, Diner, Seventies, Gazette, Terminal, Vaporwave, Pop art, Botanique, Néon, Médaillon…
- **Modules** : carrés, points, arrondis, fluides, élégants, feuilles ; silhouette carrée ou **ronde**.
- **Couleurs** : unies ou dégradés linéaires / radiaux, fond transparent.
- **Coins** : carré, arrondi, rond, pointillé, et trois formes dessinées pour l'app : **feuille**, **Art déco** (octogone), **losange**.
- **Cadre** avec appel à l'action (« SCANNEZ-MOI », « MENU DU JOUR »…), en haut ou en bas, inclus dans l'export.

![Styles prêts en thème sombre](docs/screenshots/dark.png)

### Un logo au centre

- 22 pictogrammes maison avec pastille ronde ou carrée.
- **Bibliothèque Font Awesome Free** : ~2 000 icônes dont les logos de marques (Instagram, LinkedIn, TikTok, GitHub…), recherche en **français** ou en anglais. Chargée seulement à la première recherche.
- Ou ton propre logo : fichier, glisser-déposer, ou coller (⌘V / Ctrl+V).

<img src="docs/screenshots/icons.png" alt="Recherche d'icônes Font Awesome en français" width="640">

### Fiable à l'impression

- **Test de lecture réel** : chaque aperçu est décodé (jsQR) et comparé au contenu attendu. Badge vert ou orange.
- Alertes : contraste WCAG trop faible, QR inversé, logo trop grand pour le niveau de correction, marge trop fine.
- Taille imprimée à 300 dpi et distance de lecture conseillée.

### Export et productivité

- **PNG, SVG vectoriel, JPG, WebP** jusqu'à 4096 px, copie dans le presse‑papiers, et **Enregistrer sous…** pour choisir dossier, nom et format (Chrome, Edge, app installée).
- **Génération en lot** : une ligne = un QR (nom de fichier optionnel), même style, ZIP de PNG ou SVG, jusqu'à 500 codes.
- **Lien de partage** qui recrée le QR à l'identique (sans les champs des autres types de contenu).
- Réglages mémorisés, thème clair / sombre automatique, interface adaptée au mobile.

<img src="docs/screenshots/mobile.png" alt="QRCode Studio sur mobile" width="300">

## Installer comme une application

QRCode Studio est une **PWA** : une fois installée, elle s'ouvre dans sa propre fenêtre, avec son icône, et **fonctionne hors ligne** (icônes Font Awesome comprises).

| Plateforme                 | Comment                                                                     |
| -------------------------- | --------------------------------------------------------------------------- |
| Chrome / Edge (ordinateur) | Bouton **Installer l'app** dans l'en-tête, ou icône ⊕ de la barre d'adresse |
| Safari (macOS)             | Fichier → **Ajouter au Dock**                                               |
| iPhone / iPad              | Partager → **Sur l'écran d'accueil**                                        |
| Android                    | Menu ⋮ → **Installer l'application**                                        |

Les mises à jour se font toutes seules au lancement suivant.

## Serveur MCP : générer des QR depuis Claude

Le dossier `mcp/` contient un petit serveur [MCP](https://modelcontextprotocol.io) qui réutilise le moteur de l'app. Demande simplement à Claude « fais-moi un QR Wi‑Fi style Art déco avec le texte WI‑FI GRATUIT » : il génère le PNG/SVG, le relit pour vérifier qu'il se scanne et te renvoie l'aperçu.

![QR Wi‑Fi généré par le serveur MCP](docs/screenshots/mcp-wifi.png)

**Outils**

| Outil              | Rôle                                                                                        |
| ------------------ | ------------------------------------------------------------------------------------------- |
| `generate_qr_code` | Contenu typé (lien, Wi‑Fi, vCard, SEPA…), style prêt, couleurs, coins, logo, cadre, PNG/SVG |
| `search_icons`     | Cherche une icône Font Awesome (français ou anglais) pour le logo                           |

Les fichiers sont enregistrés dans `~/Downloads/qrcodes/` (ou le dossier demandé).

**Installation**

```bash
git clone https://github.com/Noorel/qrcode-studio.git
cd qrcode-studio
npm install
npm run build:mcp
```

Puis, dans Claude Code :

```bash
claude mcp add qrcode-studio -- node "$PWD/mcp/dist/server.js"
```

Pour Claude Desktop, ajoute dans `claude_desktop_config.json` :

```json
{
  "mcpServers": {
    "qrcode-studio": {
      "command": "node",
      "args": ["/chemin/vers/qrcode-studio/mcp/dist/server.js"]
    }
  }
}
```

Exemples de demandes :

- « QR vers https://monsite.fr, style Papyrus, icône instagram, cadre SUIVEZ-NOUS »
- « QR de virement SEPA de 25 € pour l'association, IBAN FR76…, motif Cotisation 2027 »
- « Une carte de visite vCard pour Camille Martin, style Botanique, en SVG »

## Développement

Prérequis : Node 22+ (voir `.nvmrc`).

```bash
npm install
npm run dev          # serveur de développement
npm run check        # prettier + eslint + tsc + vitest
npm run build        # build statique dans dist/ (avec service worker)
npm run build:mcp    # build du serveur MCP dans mcp/dist/
npm run preview      # sert le build en local
```

Après `npm install`, tout tourne sans connexion ; seules les polices Google Fonts demandent internet (et sont mises en cache par la PWA après la première visite). Ouvrir `dist/index.html` directement depuis le disque ne marche pas : passe par `npm run preview`.

Autres scripts :

```bash
npm run icons        # régénère les icônes de l'app depuis public/favicon.svg
npm run screenshots  # régénère les captures du README (après npm run build, utilise Chrome installé)
```

**Stack** : Vite, TypeScript strict, [qr-code-styling](https://github.com/kozakdenys/qr-code-styling), [jsQR](https://github.com/cozmo/jsQR), [fflate](https://github.com/101arrowz/fflate), [Font Awesome Free](https://fontawesome.com), [vite-plugin-pwa](https://vite-pwa-org.netlify.app), modern-normalize ; serveur MCP avec le SDK officiel, jsdom et sharp.
**Qualité** : ESLint (`strictTypeChecked`), Prettier, EditorConfig, Vitest (logique pure, liaison formulaire et coins sous jsdom, décodage réel).

## Déploiement GitHub Pages

1. Pousse le dépôt sur GitHub (branche `main`).
2. **Settings → Pages → Source : GitHub Actions**.
3. Chaque push sur `main` lance `.github/workflows/deploy.yml` : vérifications, build, publication. Les pull requests sont vérifiées sans être publiées.

Le build utilise des chemins relatifs (`base: './'`) : il fonctionne quel que soit le nom du dépôt.

## Structure

```
src/
  state.ts       état de l'interface (types, valeurs par défaut, persistance)
  payload.ts     contenu → texte encodé (Wi‑Fi, vCard, iCalendar, EPC, mailto…) + validations
  qr-options.ts  état → options qr-code-styling, avertissements, taille d'impression
  corners.ts     coins maison (feuille, Art déco, losange)
  frame.ts       cadre avec étiquette (canvas et SVG)
  icons.ts       pictogrammes maison et pastille
  fa.ts          bibliothèque Font Awesome : chargement à la demande, recherche FR/EN
  presets.ts     styles prêts
  scan.ts        relecture du QR rendu (jsQR, chargé à la demande)
  bulk.ts        analyse des lignes de la génération en lot
  share.ts       lien de partage (#s=…)
  form.ts        liaison formulaire ↔ état
  main.ts        câblage DOM, aperçu, export, PWA
mcp/
  render.ts      rendu Node (SVG via jsdom, PNG via sharp, relecture jsQR)
  server.ts      serveur MCP stdio : generate_qr_code, search_icons
scripts/
  screenshots.mjs  captures du README (Playwright + Chrome installé)
```

## Crédits

Icônes [Font Awesome Free](https://fontawesome.com/license/free) sous licence CC BY 4.0. Les logos de marques restent la propriété de leurs détenteurs.
