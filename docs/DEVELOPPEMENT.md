# Développement

## Stack

| | |
|---|---|
| React 19 + TypeScript (strict) | interface |
| Vite 7 | build et serveur de développement |
| Tailwind CSS 3 | thème sombre (jetons sémantiques dans `tailwind.config.js`) |
| Vitest 4 | tests |
| ExcelJS | export Excel |
| pdf.js | lecture du PDF de la notification (chargé à la demande) |
| lucide-react | icônes |

Aucune requête réseau à l'exécution, aucune police externe, aucune dépendance de rendu SVG : tout
est en SVG natif, pour que l'application reste hors ligne et sans trace.

## Démarrer

```bash
npm install
npm run dev       # http://localhost:3000
```

`npm ci` installe exactement les versions du verrou : c'est ce que fait la CI.
Pour **modifier** les dépendances, il faut npm 11 ou plus : npm 10.9 échoue sur
le jeu de peers de Vitest 4 (bug d'arborist, `Cannot read properties of null`).

| Script | Effet |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm test` | les 163 tests unitaires (vitest) |
| `npm run test:e2e` | les 37 scénarios de bout en bout (Playwright) |
| `npm run build` | typecheck + build de production dans `dist/` |
| `npm run check` | typecheck + tests + build, exactement comme la CI |
| `npm run test:e2e:ui` | les scénarios en mode interactif (mise au point) |
| `npm run deploy` | publication sur GitHub Pages |

## Structure

```
src/
├── lib/          moteur de calcul et règles
│   ├── calculs.ts        affiliation, AJ, franchises, dates (repris de l'original, inchangé)
│   ├── droits.ts         dates anniversaire, congés, clauses
│   ├── reexamen.ts       projection, scénarios, recommandations
│   ├── fiscal.ts         barèmes fiscaux, revenus imposables
│   ├── dossier.ts        identité du demandeur (hors calcul)
│   ├── actions.ts        liste d'actions : sources automatiques, tri, échéances
│   ├── comparaison.ts    comparateur de scénarios (A / B / A+B)
│   ├── importActivite.ts lecture d'une période d'activité collée
│   ├── importNotification.ts lecture d'une notification d'admission ARE
│   ├── pdf.ts             extraction du texte d'un PDF, dans le navigateur
│   └── retraite.ts       trimestres de retraite
├── pages/        un écran par route (chargées à la demande)
├── components/   design system (ui.tsx), navigation (barre latérale, barre basse),
│                 dialogues de confirmation, tableaux défilants, marque, palette ⌘K,
│                 rappels, installation PWA, bandeau de mise à jour
├── hooks/        useSimulation, useSituation (recommandations + actions générées)
├── context/      état global et format de sauvegarde (v4, migration v1/v2/v3)
└── lib/*.test.ts les tests, à côté du code qu'ils couvrent
CHANGELOG.md   ce que chaque version apporte
```

## Les tests de bout en bout

Les tests unitaires (vitest) vérifient le **moteur** : les règles de calcul, la fiscalité, le
réexamen. Les tests de bout en bout (Playwright) vérifient l'**application** : ce que voit
l'utilisateur, sur le build de production.

| Fichier | Ce qu'il vérifie |
|---|---|
| `e2e/parcours.spec.ts` | chargement sans erreur console, navigation, recherche ⌘K, actions cochées, export JSON, dossier imprimable, lien d'évitement |
| `e2e/saisie.spec.ts` | saisie d'un contrat, import d'une période d'activité, ligne non comprise, comparateur de scénarios |
| `e2e/mobile.spec.ts` | sur téléphone : pas de débordement horizontal, saisie complète à l'écran, cartes à la place de la grille (contrats et suivi mensuel), barre de navigation basse et tiroir « Plus » |
| `e2e/accessibilite.spec.ts` | contrôle automatique (axe-core) de tous les écrans : aucune violation sérieuse ou critique |
| `e2e/notification.spec.ts` | relecture d'une notification France Travail : montant net détecté, franchise signalée quand la période d'ouverture manque, suivi conforme |

Ils se lancent avec `npm run test:e2e`. Playwright construit le site et lance lui-même le
serveur : `npm run test:e2e:ui` ouvre l'interface interactive, avec les traces et les captures
d'écran de chaque scénario.

La suite tourne sur deux profils : **chromium** (bureau, 1280 px) et **mobile** (390 px).
Chaque fichier de scénario est rattaché à un profil — les écrans denses ne se testent pas de la
même façon sur un téléphone.

Pour tester une version déjà en ligne (démonstration, déploiement), on pointe la suite vers elle :

```bash
E2E_BASE_URL=https://mx10-ac2n.github.io/Coulisseo/ npm run test:e2e
```

Un échec produit une trace, une capture d'écran et une vidéo, conservés dans `test-results/`.

## Accessibilité

Deux garde-fous automatiques, tous deux bloquants en CI :

| Contrôle | Ce qu'il vérifie | Où |
|---|---|---|
| `npm test` | le **contraste** des textes : chaque niveau de gris du thème doit tenir 4,5:1 sur tous les fonds, halo lumineux compris | `src/lib/contraste.test.ts` |
| `npm run test:e2e` | l'**arborescence ARIA** : nom accessible de chaque champ, listes de définitions, dialogues, regions live | `e2e/accessibilite.spec.ts` (axe-core) |

Le contraste est calculé, pas estimé : `contraste.test.ts` relit la palette dans
`tailwind.config.js`, reconstitue les surfaces translucides posées sur le fond de page, et
échoue si un texte passe sous 4,5:1. Modifier une couleur sans vérifier ce test casserait la CI.

axe-core passe en revue les quinze écrans à chaque exécution de la suite. Les contrôles
« à vérifier » (contraste sur fond dégradé, qu'axe ne peut pas calculer) sont signalés dans le
journal sans bloquer : c'est le test de contraste qui fait foi.

Les règles suivies : un champ a toujours un libellé (visible ou `aria-label`), une action
destructive passe par un dialogue (jamais `window.confirm`), un message qui apparaît est
annoncé (`role="status"`), et les cibles tactiles font au moins 44 px sur téléphone.

Le composant `Field` (le libellé de formulaire) nomme le champ par `aria-labelledby` : le
nom accessible est le texte du libellé, sans le jargon du bouton d'aide ni l'unité
affichée à côté. Le bouton d'aide est placé **hors** du `<label>` : placé dedans,
il en deviendrait le contrôle, et le champ n'aurait plus de nom accessible — un défaut
qu'axe-core ne voit pas. `e2e/notification.spec.ts` s'en assure sur le champ « AJ brute ».

## Les règles du projet

1. **`src/lib/calculs.ts` est le cœur.** Ne pas y toucher sans source officielle et test.
   Toute innovation (projection, scénario, optimisation) doit **recalculer** par ce moteur, pas
   le dupliquer.
2. **Un montant qui change s'accompagne d'un test** et d'une source dans
   [docs/SOURCES.md](SOURCES.md).
3. **Pas de dépendance externe** sans raison : l'application doit rester autonome.
4. **CSP stricte** : aucun script inline, aucun appel réseau — `script-src 'self'`.
5. **Textes en français**, ton factuel. Pas de jargon inutile.
6. **Aucune donnée envoyée** : l'état vit dans `localStorage`, l'export JSON est manuel.

## Tests

```bash
npm test                       # tout
npx vitest run src/lib/fiscal.test.ts   # un fichier
```

Les tests couvrent le moteur de l'original (48 tests sur les exemples chiffrés du guide), le module
d'anticipation (11), le module fiscal (21), la liste d'actions (12), les droits et la retraite, et la
migration du format de sauvegarde (v1 → v4).

### Format de sauvegarde

La version 4 ajoute le bloc `actions` (la liste à faire) et `notifications` (réglages de rappel).
`migrate()` convertit les exports v1, v2 et v3 sans perte : la clé de stockage local n'a pas changé,
les données existantes sont converties au chargement.

## Ajouter une source au contrôle des barèmes

`scripts/baremes.json` : une entrée par paramètre, avec ses sources et le motif d'extraction.

```json
{
  "id": "aj_max",
  "cle": "aj_max",
  "libelle": "Allocation journalière maximale (annexes 8 et 10)",
  "sources": [
    {
      "nom": "Unédic — Paramètres utiles",
      "url": "https://www.unedic.org/publications/parametres-utiles",
      "type": "html-pdf",
      "patterns": ["ARE Annexes VIII et X[^0-9€]{0,120}([0-9\\s.,]+)\\s*€"]
    }
  ]
}
```

Puis tester en local :

```bash
python3 scripts/verification-baremes.py --markdown
```

Le workflow [*Suivi des barèmes*](https://github.com/MX10-AC2N/Coulisseo/actions/workflows/suivi-baremes.yml)
rejoue ce contrôle chaque semaine.

## Contribuer

Voir [CONTRIBUTING.md](../CONTRIBUTING.md) et
[BRANCHE-MAIN-PROTEE.md](BRANCHE-MAIN-PROTEE.md) pour la protection de `main`.
