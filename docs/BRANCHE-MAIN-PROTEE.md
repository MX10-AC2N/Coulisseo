# Protéger la branche `main`

GitHub affiche sur ton dépôt :

> *Your main branch isn't protected*
> *Protect this branch from force pushing or deletion, or require status checks before merging.*

Ce n'est pas une erreur : c'est une **recommandation**. Voici le réglage adapté à un projet
personnel comme le tien, et deux points à connaître avant de cocher.

---

## Où faire le réglage

**Settings ▸ Branches ▸ Add rule** (ou *Branch protection rules*).

| Champ | Valeur | Pourquoi |
|---|---|---|
| Branch name pattern | `main` | la branche publiée |
| Require a pull request before merging | voir ci-dessous | un push direct peut casser la CI et le site |
| Require status checks to pass before merging | ✅ cocher | rien ne fusionne si les tests sont rouges |
| Require conversation resolution | ✅ | les remarques de relecture doivent être traitées |
| Block force pushes | ✅ | impossible d'écraser `main` par accident |
| Allow deletions | ❌ décoché | `main` ne peut pas être supprimée |
| Do not allow bypassing the above settings | ✅ | même les administrateurs passent par la PR |
| Restrict pushes | ❌ décoché | sinon plus aucun envoi direct possible |

## Les contrôles de statut à exiger

Dans le champ de recherche des *status checks*, ajoute :

- **`Node 20`** — job de la matrice CI (Node 20)
- **`Node 22`** — job de la matrice CI (Node 22)

Ils n'apparaissent qu'**après une première exécution** de la CI (le premier push que tu as fait
les a déclenchés : ils sont déjà verts). Si la recherche ne trouve rien, pousse une fois sur une
branche pour que les contrôles existent, puis reviens.

Tu peux aussi ajouter **`build`** (le job de construction du workflow *Déploiement — GitHub Pages*)
pour qu'aucun merge ne parte sans build.

---

## ⚠️ Le point qui change tes habitudes : l'upload direct

Tu as téléversé tes fichiers avec **Add file ▸ Upload files** directement sur `main`.
**Si tu coches « Require a pull request before merging », GitHub refusera ces téléversements.**

Deux options, selon ce que tu préfères :

### Option A — passage par les pull requests (recommandé)

1. Crée une branche depuis l'onglet *Branches* ou en local :
   `git checkout -b mes-mods && git push -u origin mes-mods`
2. Téléverse ou pousse tes changements sur **cette branche**.
3. *Compare & pull request* → *Create pull request*.
4. La CI se lance, l'aperçu du site est produit en artefact, tu merges quand c'est vert.

C'est exactement le cycle que les workflows déjà en place sont conçus pour : CI + aperçu de PR +
publication automatique au merge.

### Option B — garder les téléversements directs sur `main`

Coche uniquement :

- ✅ *Require status checks to pass before merging* (ne s'applique qu'aux PR, les pushes directs
  passent),
- ✅ *Block force pushes*, ❌ *Allow deletions*,
- ❌ *Require a pull request*.

Tu perds la revue par PR, mais tu gardes tes uploads habituels — et le filet de sécurité
automatique reste actif (voir ci-dessous).

---

## Le filet de sécurité automatique (indépendant du réglage)

Même en option B, une erreur ne passe pas en production :

1. **Le workflow *Déploiement — GitHub Pages* ne construit qu'après `npm run check`** — typage
   TypeScript strict, les 111 tests, puis le build. Si un test échoue, **rien n'est publié** et le
   site en ligne reste la version saine précédente.
2. **Le job *Vérifier le site en ligne*** contrôle la réponse HTTP du site publié après chaque
   déploiement : si le site ne répond pas ou si le titre n'est pas « Coulisseo », le workflow
   échoue et tu le vois immédiatement.
3. **La CI** rejoue typage + tests sur Node 20 **et** Node 22, sur chaque push et chaque PR.
4. **CodeQL** analyse le code chaque mois et à chaque push sur `main`.
5. Le **badge** en tête du README reflète l'état réel de la CI.

Conséquence concrète : la PR Dependabot #8 (Tailwind 4 / TypeScript 7 / Vite 8), qui casse le
build, ne peut plus être mergée si « Node 22 » est exigé comme contrôle de statut.

---

## Bonus : les Discussions

**Settings ▸ General ▸ Features ▸ Discussions** — active les Discussions. Les modèles d'issue du
pack y renvoient déjà les questions d'ordre général (droit, fiscalité), quidiscussionnent mieux
qu'en issue.

## Bonus : historique linéaire

**Settings ▸ General ▸ Pull Requests ▸ Allow squash merging / rebase merging** : active
*Allow squash merging* et *Allow rebase merging*, désactive *Allow merge commits* si tu préfères
un historique propre. Le dépôt a déjà des commits de mise en route (« Add files via upload ») :
rien d'irréversible, c'est de la présentation.
