# Publication

## GitHub Pages

Le site est publié par l'action *Déploiement — GitHub Pages* à chaque push sur `main` :
**https://mx10-ac2n.github.io/Coulisseo/**

### Mise en place (une fois)

1. **Settings ▸ Pages ▸ Build and deployment ▸ Source = `GitHub Actions`**.
2. **Settings ▸ Actions ▸ General ▸ *Allow all actions and reusable workflows*** : activé.

Sans l'étape 1, le workflow échoue sur *« Get Pages site failed »* et GitHub sert le `index.html`
source du dépôt — une page blanche.

### Chemin de base

| Contexte | Commande | Base |
|---|---|---|
| GitHub Pages (`MX10-AC2N/Coulisseo`) | `npm run build` | `/Coulisseo/` (par défaut dans `vite.config.ts`) |
| Racine d'un domaine | `BASE_PATH='./' npm run build` | relative |

⚠️ Un build en chemin relatif **casse les liens directs** s'il est servi sous un sous-chemin
(`/Coulisseo/fiscalite` ne trouve plus ses assets). Pour GitHub Pages, garder la base par défaut.

### Ce qui protège le site

- le déploiement n'exécute `npm run check` (typage + **154 tests** + build) : rien n'est publié si
  un test échoue, la version saine précédente reste en ligne ;
- un job *Vérifier le site en ligne* contrôle la réponse HTTP du site publié après chaque
  déploiement ;
- la CI rejoue tout sur Node 20 **et** Node 22.

## Publier une version

Deux entrées possibles :

- **par un tag** (le plus simple) :

  ```bash
  npm run check                  # comme la CI
  npm version minor              # 2.1.0
  git push --follow-tags         # déclenche « Publication — version »
  ```

- **depuis l'onglet Actions** : *Publication — version* ▸ *Run workflow* ▸ champ « version »
  (ex. `v2.1.0`). Le workflow crée alors le tag lui-même, sur le commit de la branche
  choisie — pratique quand on publie depuis l'interface, sans terminal.

Dans les deux cas, la version publie le site construit en archive, avec la **GitHub Release**
associée. Le workflow rejoue les tests avant de construire (`npm run check`) : une version ne
part jamais si un test échoue. Rejouer le workflow ne casse rien non plus : si la version existe
déjà, l'archive est remplacéee au lieu d'échouer.

## Les workflows

| Workflow | Déclencheur | Effet |
|---|---|---|
| *CI — tests, typage et build* | push, PR | typecheck + 154 tests + build (Node 20 et 22), artefact du site, audit des dépendances |
| *Déploiement — GitHub Pages* | push sur `main` | construit avec la base `/Coulisseo/`, publie, vérifie le site en ligne |
| *Prévisualisation — pull request* | PR ouverte ou mise à jour | artefact avec le site construit, téléchargeable depuis l'onglet Actions |
| *Publication — version* | tag `v*` | GitHub Release + archive du site |
| *Sécurité — CodeQL* | push sur `main`, 1er du mois | analyse de sécurité JavaScript/TypeScript |
| *Suivi des barèmes* | chaque lundi | compare les montants aux sources officielles, ouvre une issue si un écart apparaît |

## Branches

- `main` : la version stable, c'est elle qui est publiée ;
- branches de travail : la CI s'y applique, les pull requests produisent une prévisualisation ;
- protection de `main` : voir [BRANCHE-MAIN-PROTEE.md](BRANCHE-MAIN-PROTEE.md).

## Dependabot

`.github/dependabot.yml` propose des mises à jour npm et actions une fois par mois. Les mises à
jour **majeures** de Tailwind, TypeScript, Vite, Vitest, React et ExcelJS sont ignorées : ce sont
des migrations qui se font dans une branche dédiée, pas dans une PR automatique.
