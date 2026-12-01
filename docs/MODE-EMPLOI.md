# Mode d'emploi

Coulisseo est un tableau de bord en six écrans. Tout se saisit dans le navigateur, rien n'est
envoyé nulle part.

| Écran | Ce qu'il sert |
|---|---|
| **Tableau de bord** | Où j'en suis : droit ouvert, jours restants, AJ, 507 h, revenus, échéances |
| **Actions** | Ma liste de tâches : à faire, traitées, rappels |
| **Réexamen** | Ce qui va se passer : quand mon droit ne sera plus garanti, et que signer pour l'éviter |
| **Contrats** | La saisie : mes contrats de spectacle, mes heures, mes salaires |
| **Mon droit** | Le détail de l'AJ : A + B + C, franchises, retenues sociales |
| **Suivi mensuel** | Le mois par mois : jours travaillés, ARE versée, franchise imputée |
| **Fiscalité** | La déclaration de revenus : frais pro, montants ARE, CESU, calendrier |
| **Dossier** | La feuille A4 à imprimer et à déposer |
| **Historique · Actualisation · Échéances · Mes droits** | Les archives et les outils annexes |

---

## 1. Renseigner ses contrats

La page **Contrats** est le point d'entrée : tout le reste en découle.

Pour chaque contrat :

- **Type** — `Cachet` (artiste), `Heures` (technicien), `Enseignement`, `Formation`, `Arrêt`,
  `Autre activité`. Le type décide de l'annexe : *cachet* et *heures* relèvent du spectacle
  (annexes 8 ou 10), les autres non.
- **Dates** — début et fin. Une date de fin précise change le calcul : c'est elle qui fixe la
  période de référence du droit suivant.
- **Volume** — le nombre d'heures (ou de cachets, convertis à 12 h) et le **salaire brut** payé.
- **Statut** — en cours ou terminé.

Les contrats servent à deux choses : compter les **507 h** et calculer l'**allocation journalière**.
Le revenu d'une activité hors spectacle réduit l'ARE du mois mais ne compte pas dans les 507 h.

### Le jeu d'exemple

Au premier lancement, un jeu de données fictif est chargé pour que l'application soit tout de
suite lisible. **Réinitialiser** (barre latérale ou barre du haut) vide tout : à faire avant de
saisir vos propres données.

### Exporter et réimporter

**Exporter** (barre du haut) produit un fichier JSON contenant vos contrats et vos paramètres de
fiscalité. **Importer** le relit sur un autre poste. À traiter comme un document personnel : il
contient vos salaires en clair.

---

## 2. Lire le tableau de bord

- L'**anneau** donne les jours de droit restants, et la date d'examen des nouveaux droits.
- L'AJ affichée est **brute** puis **nette** :/CSG, CRDS et retraite complémentaire sont appliqués
  comme France Travail les applique.
- Le compteur des **507 h** indique ce qui est déjà acquis, et la projection indique ce qui reste à
  faire pour le droit suivant.
- **Points de vigilance** : ce sont les échéances qui pueden vous coûter le droit (seuil non atteint,
  jour non indemnisable, franchise qui aboutit à zéro). Chaque point est daté.

---

## 3. Anticiper

La page **Réexamen** fait trois choses : projeter, comparer, recommander.

- **Projeter** : la fenêtre des 507 h glisse mois par mois sur 24 mois ; on voit le mois où le
  seuil ne serait plus atteint.
- **Comparer** : ajoutez un contrat « envisagé » (ce que vous signeriez) et voyez l'AJ au réexamen,
  l'écart journalier et le gain sur les 12 mois du droit suivant.
- **Recommander** : la page indique la date de fin de contrat la plus favorable, et les signatures
  à ne pas laisser passer.

Détail : [ANTICIPATION.md](ANTICIPATION.md).

---

## 4. Déclarer ses revenus

La page **Fiscalité** est en quatre onglets : frais professionnels, montants à déclarer, CESU,
calendrier. Elle prépare la déclaration, elle ne la dépose pas.

Détail : [FISCALITE.md](FISCALITE.md).

---

## 5. Imprimer le dossier

La page **Dossier** sort un récapitulatif A4 : identification, droit en cours, période de référence,
détail du calcul de l'AJ, contrats, suivi mensuel, échéances, pièces jointes.

**Imprimer / PDF** ouvre la boîte d'impression du navigateur : choisir *Enregistrer au format PDF*
pour l'envoyer par mail ou le déposer en ligne. La feuille est mise en page pour le noir et blanc.

L'identité que vous saisissez (nom, numéro SIRET, employeur, adresse) est enregistrée **à part** du
modèle de simulation : elle n'entre dans aucun calcul et ne part jamais dans un export JSON.

---

## Ce que l'application ne fait pas

- Elle ne dépose rien à votre place : ni la déclaration de revenus, ni le dossier France Travail.
- Elle n'envoie rien : pas de compte, pas de synchronisation, pas de cookie.
- Elle ne remplace pas votre notification de France Travail : les montants sont indicatifs.
