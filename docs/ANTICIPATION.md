# Anticipation du réexamen

Le module **Réexamen** ne change aucune règle : il fait tourner le moteur de calcul
(`src/lib/calculs.ts`, testé sur les exemples chiffrés du guide France Travail) sur des scénarios
que vous n'avez pas encore signing. Il est écrit dans `src/lib/reexamen.ts` (11 tests).

---

## 1. La fenêtre de sécurité

L'affiliation se joue sur une **fenêtre de 12 mois** qui glisse : elle va de la fin de votre
contrat spectacle jusqu'à 12 mois plus tard. Le problème est que ce n'est pas une date fixe — au
bout d'un an, la fenêtre s'est décalée et les heures du début ont disparu.

Le module fait glisser cette fenêtre **mois par mois sur 24 mois** et, pour chaque position :

- recalcule l'AJ que donnerait le droit suivant ;
- repère le **premier mois où les 507 h ne sont plus atteintes**.

La courbe affichée est cette fenêtre de sécurité : au-dessus, votre droit tient ; en dessous, il ne
tient plus. Le mois charnière est mis en évidence.

## 2. Les scénarios

Ajoutez un contrat **« envisagé »** — celui que vous pourriez signer : type, dates, volume, brut.
L'application compare alors :

| Ce qui est comparé | Ce que ça dit |
|---|---|
| AJ au réexamen | l'allocation que vous auriez avec ce contrat en plus |
| ΔAJ journalier | l'écart, jour par jour — souvent plus parlant que le total |
| Gain sur 12 mois | l'effet cumulé sur la durée du droit suivant |
| Heures restantes | le nombre d'heures qui manquent encore |

Le scénario est **virtuel** : il n'entre dans aucun autre calcul, il ne modifie ni vos contrats
ni vos données enregistrées.

### Le comparateur de scénarios

La page **Comparateur** (`src/lib/comparaison.ts`, 7 tests) reprend la même mécanique pour
comparer **deux contrats envisagés** entre eux, et non pas face à la situation réelle.

Quatre colonnes : **Aujourd'hui**, **A**, **B**, **A + B**. Toutes affichent l'AJ du *prochain*
droit, celui qui s'ouvre au réexamen — et non l'AJ du droit en cours.

Les écarts sont **rebasculés sur la colonne de référence** : le moteur (`evaluerScenario`) mesure
l'écart par rapport à l'AJ actuelle, qui n'est pas comparable à ce qu'affiche le tableau. Après
rebasage, « Aujourd'hui » vaut 0 € par construction et chaque hypothèse se lit comme un apport
par rapport à ne rien signer.

Une hypothèse sans volume (ni heures, ni brut) ne donne pas lieu à une colonne.

Courbe : l'AJ mois par mois sur 18 mois pour chaque colonne, via `projectionSecurite`.

## 3. Optimiser la date de fin

La fin de votre dernier contrat spectacle fixe la période de référence du droit suivant : selon la
date que vous arrêtez, les 507 h ne comptent pas les mêmes mois. Le module compare l'AJ obtenue
pour **chaque date de fin possible** et signale la date recommandée.

C'est un arbitrage réel : finir un contrat plus tôt peut réduire l'AJ d'ouverture mais sécuriser le
droit suivant, ou l'inverse. L'application chiffre les deux, elle ne choisit pas à votre place.

## 4. Les recommandations

Trois familles d'alertes, datées :

| Type | Exemple |
|---|---|
| Critique | « le seuil des 507 h ne serait plus atteint en juin 2027 : il manquerait 12 h » |
| Attention | « sortie d'heures » : une fin de contrat mal calée sur la fenêtre |
| Information | report de la date d'examen |

Chaque recommandation est actionnable : elle indique une **date** et une **action** (« signez au
moins 12 h avant fin juin 2027 »).

---

## Ce que ce module ne fait pas

- Il ne prédit pas l'activité que vous aurez : il simule celle que vous déclarez.
- Il ne remplace pas l'accompagnement France Travail : il montre des dates, pas des décisions.
- Il n'écrit jamais dans vos données : tout reste dans le calcul de la page.

---

## Sources

- Guide « Intermittents du spectacle » de France Travail (exemples 3 et 13 : annexes mixtes,
  date anniversaire) — voir [RESUMES-JURIDIQUES.md](RESUMES-JURIDIQUES.md).
- Moteur : `src/lib/calculs.ts` (non modifié depuis le projet d'origine), `src/lib/reexamen.ts`
  (projection, scénarios, optimisation, recommandations).
