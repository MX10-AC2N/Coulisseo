# Développement

## Stack

| | |
|---|---|
| React 18 + TypeScript (strict) | interface |
| Vite 4 | build et serveur de développement |
| Tailwind CSS 3 | thème sombre (jetons sémantiques dans `tailwind.config.js`) |
| Vitest | tests |
| ExcelJS | export Excel |
| lucide-react | icônes |

Aucune requête réseau à l'exécution, aucune police externe, aucune dépendance de rendu SVG : tout
est en SVG natif, pour que l'application reste hors ligne et sans trace.

## Démarrer

```bash
npm install
npm run dev       # http://localhost:3000
```

| Script | Effet |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm test` | les 143 tests (vitest) |
| `npm run build` | typecheck + build de production dans `dist/` |
| `npm run check` | typecheck + tests + build, exactement comme la CI |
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
│   └── retraite.ts       trimestres de retraite
├── pages/        un écran par route (chargées à la demande)
├── components/   design system (ui.tsx), navigation, marque, palette ⌘K, rappels,
│                 installation PWA, bandeau de mise à jour
├── hooks/        useSimulation, useSituation (recommandations + actions générées)
├── context/      état global et format de sauvegarde (v4, migration v1/v2/v3)
└── lib/*.test.ts les tests, à côté du code qu'ils couvrent
```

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
