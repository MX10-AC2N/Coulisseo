# Mode d'emploi

Coulisseo est un tableau de bord. Tout se saisit dans le navigateur, rien n'est envoyé nulle part.

| Écran | Ce qu'il sert |
|---|---|
| **Tableau de bord** | Où j'en suis : droit ouvert, jours restants, AJ, 507 h, revenus, échéances |
| **Actions** | Ma liste de tâches : à faire, traitées, rappels |
| **Réexamen** | Ce qui va se passer : quand mon droit ne sera plus garanti, et que signer pour l'éviter |
| **Comparateur** | Deux contrats envisagés, comparés côte à côte — et leur cumul |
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
- **Jours (AEM)** — facultatif : les **jours de travail effectifs indiqués sur l'AEM**. C'est cette
  valeur qui sert à la franchise congés payés (voir plus bas), et non un nombre de jours déduit
  des heures. Une journée de 3 h compte pour un jour, pas pour 0,375.
- **Statut** — en cours ou terminé.

Les contrats servent à deux choses : compter les **507 h** et calculer l'**allocation journalière**.
Le revenu d'une activité hors spectacle réduit l'ARE du mois mais ne compte pas dans les 507 h.

### Saisie assistée

- **Les employeurs déjà saisis sont proposés** : le champ *Employeur* complète les noms
  présents dans vos contrats. Un même employeur se saisit une fois.
- **Un contrat se duplique** : le bouton (icône de copie) recopie employeur, type, volume, brut
  et jours d'AEM. Il ne reste qu'à ajuster les dates — pratique pour une saison qui se répète.
- **Sur téléphone**, les champs numériques ouvrent le pavé numérique (chiffres et virgule),
  pas le clavier complet.

### Franchise congés payés : les jours de l'AEM

Le guide de France Travail calcule la franchise congés payés sur les **jours de travail effectifs
indiqués sur l'AEM** : 2,5 jours de congés pour 24 jours travaillés, franchise totale plafonnée à
30 jours, consommée à raison de 2 jours par mois (3 au-delà de 24 jours de franchise totale).

Si vous ne saisissez pas vos jours d'AEM, l'application les **estime** à partir des heures
(heures ÷ 8 en annexe 8) et le signale (« Estimé à partir des heures »). L'estimation est
trop basse quand vos journées de travail sont courtes : elle conduit à sous-estimer la franchise,
donc à annoncer **plus de jours d'ARE que France Travail n'en verse**. Pour coller au réel, reportez
les jours de travail effectifs de vos AEM dans la colonne **Jours (AEM)**.

Tant que la colonne reste vide, la page **Mon droit** permet de passer les franchises en mode
**Notification** : on y recopie la franchise congés payés indiquée sur le courrier France Travail.

### Le jeu d'exemple

Au premier lancement, un jeu de données fictif est chargé pour que l'application soit tout de
suite lisible. **Réinitialiser** (barre latérale ou barre du haut) vide tout : à faire avant de
saisir vos propres données.

### Sur téléphone

La page **Contrats** s'adapte à l'écran : sur un téléphone, chaque contrat est une **carte**
(champs empilés et étiquetés) au lieu de la grille à neuf colonnes, qui dépasserait de plus de
500 px la largeur de l'écran. Tout se saisit de la même façon ; seule la présentation change.

En bas de l'écran, une **barre de navigation** donne accès aux quatre écrans principaux (Accueil,
Contrats, Suivi, Droit). Le bouton **Plus** ouvre un tiroir avec les autres pages, regroupées
comme dans la barre latérale du poste de travail. Le **suivi mensuel** suit la même règle :
ses treize colonnes deviennent, sur téléphone, une **carte par mois** — net du mois, jours payés
et ARE versée en tête, le détail en dessous.

Sur les tableaux qui restent trop larges (historique), un message invite à les faire glisser :
toutes les colonnes restent accessibles.

### Coller une période d'activité

Pour éviter de ressaisir contrat par contrat, la page **Contrats** propose de **coller une période
d'activité** : un relevé de périodes d'activité, une attestation employeur, un récapitulatif de paie.

Le texte est analysé **dans le navigateur** : chaque ligne reconnue est proposée dans un tableau
(date, employeur, type, volume, **jours (AEM)**, brut). Vous cochez ce que vous retenez, puis **Ajouter à mes
contrats**. Les lignes non comprises sont listées à part, et une ligne ambiguë est marquée
« à relire ».

Les **jours de travail effectifs** de l’AEM sont lus eux aussi, s’ils écrivent dans le relevé
(« 20 jours travaillés », « jours AEM : 15 », « 12 j ») : ils sont reportés sur le contrat, et la
franchise congés payés se calcule alors dessus. Sans eux, l’application estime les jours à partir
des heures — et le signale.

L'analyse est volontairement prudente : elle ne devine pas. Une ligne ambiguë est signalée plutôt
que devinée, et rien n'est ajouté sans votre validation.

### Confirmer une action destructive

Effacer toutes les données ou clôturer le droit en cours demande une **confirmation explicite**,
dans une boîte de dialogue qui s'ouvre sur l'action. La touche **Échap** ou le bouton **Annuler**
renvoient en arrière ; le focus revient toujours sur le bouton qui a ouvert la boîte.

### Exporter et réimporter

**Exporter** (barre du haut) produit un fichier JSON contenant vos contrats et vos paramètres de
fiscalité. **Importer** le relit sur un autre poste. À traiter comme un document personnel : il
contient vos salaires en clair.

La barre latérale affiche la date du **dernier export** : elle dit quand vous avez sauvegardé
pour la dernière fois. Tant que cette date n'apparaît pas, vos données ne sont que dans ce
navigateur — un nettoyage du cache les effacerait. Le classeur Excel compte aussi comme une
sauvegarde.

---

## 2. Lire le tableau de bord

- L'**anneau** donne les jours de droit restants, et la date d'examen des nouveaux droits.
- L'AJ affichée est **brute** puis **nette** :/CSG, CRDS et retraite complémentaire sont appliqués
  comme France Travail les applique.
- Le compteur des **507 h** indique ce qui est déjà acquis, et la projection indique ce qui reste à
  faire pour le droit suivant.
- **Points de vigilance** : ce sont les échéances qui pueden vous coûter le droit (seuil non atteint,
  jour non indemnisable, franchise qui aboutit à zéro). Chaque point est daté.

### Comprendre d'où vient un montant

Un montant affiché sans son calcul ne rassure personne : on le compare à son courrier France
Travail, pas à son intuition. Deux blocs se déplient, repliés par défaut pour ne pas noyer la
page.

- **Comment l'AJ brute est calculée** (page *Mon droit*) : les parts A (salaires), B (heures) et
  C (part fixe), le plancher et le plafond de l'AJ, et l'AJ brute du droit en cours.
- **Comment c'est calculé** (page *Suivi mensuel*) : les jours de travail, les jours non
  indemnisables, la marge, les franchises et le délai, l'ARE et le net versé.

Les deux reprennent les règles telles qu'elles sont appliquées par le moteur, avec les
montants de votre dossier : rien n'y est inventé.

---

## 3. Relire sa notification France Travail

La page **Mon droit** confront votre notification à vos contrats. Deux pièges y sont détectés.

### Importer le courrier

Le courrier d'admission (ou de réadmission) est un PDF : déposez-le dans la carte
**Importer ma notification France Travail** (page *Mon droit*). Le PDF est lu **sur votre
poste** — il n'est jamais envoyé, et rien n'est gardé sur le disque.

L'application en relève :

- l'allocation journalière **nette** annoncée ;
- la date à partir de laquelle vous êtes **indemnisable** ;
- la **date anniversaire** et la fin du contrat qui a **ouvert le droit** ;
- le **salaire de référence** et le nombre d'**heures travaillées** ;
- la **période qui a ouvert le droit** et les **jours travaillés** de l'AEM ;
- les **franchises** (congés payés, salaires) et leur part mensuelle.

Elle montre d'abord ce qu'elle a compris, avec la phrase du courrier d'où elle tire chaque
valeur. **Remplir mon droit** écrit alors ces valeurs à la place des actuelles ; un champ que
le courrier ne mentionne pas n'est pas touché, il est signalé comme tel.

Le net annoncé est recalculé en brut à partir du salaire de référence et des heures du
courrier : c'est ce montant que l'application écrit dans « AJ brute de votre notification ».
Si le net retrouvé ne correspond pas, l'application invite à vérifier l'annexe (8 ou 10) et
le taux de CSG (6,2 % ou 3,8 %).

Un PDF scanné (une simple image) n'a pas de texte lisible : collez alors le texte du courrier —
la même lecture s'applique — ou saisissez les quelques paramètres à la main.

### L'allocation journalière nette, pas brute

La notification annonce l'allocation **nette** (avant le prélèvement à la source de l'impôt sur le
revenu). L'application raisonne en **brut** et applique elle-même les retenues sociales.

Si vous recopiez le net dans le champ « AJ brute de votre notification », l'application vous le
signale et propose le brut qu'elle recalcule sur vos contrats, bouton **Corriger**. La différence
tient à la retraite complémentaire et à la CSG/CRDS : de l'ordre d'un euro par jour, soit une
dizaine d'euros par mois de droit.

Vous pouvez aussi **laisser le champ vide** : l'application calcule le brut à partir de vos
contrats et rappelle le net qu'elle en déduit — c'est ce montant que votre notification annonce.
Le champ reste utile pour corriger l'AJ lorsque vos contrats ne suffisent pas à la retrouver.

### La franchise congés payés de la période d'ouverture

La franchise de votre courrier porte sur la **période qui a ouvert le droit** (les douze mois
précédant la fin du contrat d'ouverture). Si ces contrats-là ne sont pas saisis, l'application ne
peut pas reprendre les jours de travail effectifs de l'AEM : elle affiche « Période d'ouverture
incomplète » et la franchise se trouve sous-estimée — le mois affiche alors plus de jours d'ARE
que France Travail n'en verse.

Deux solutions : saisir les contrats de cette période (avec leurs **jours d'AEM**), ou passer les
franchises en mode **Notification** et recopier les jours de votre courrier (9 jours dans l'exemple
ci-dessus, à raison de 2 jours par mois). Les franchises non appliquées sont reportées sur le mois
suivant, comme France Travail les applique.

---

## 4. Anticiper

La page **Réexamen** fait trois choses : projeter, comparer, recommander.

- **Projeter** : la fenêtre des 507 h glisse mois par mois sur 24 mois ; on voit le mois où le
  seuil ne serait plus atteint.
- **Comparer** : ajoutez un contrat « envisagé » (ce que vous signeriez) et voyez l'AJ au réexamen,
  l'écart journalier et le gain sur les 12 mois du droit suivant.
- **Recommander** : la page indique la date de fin de contrat la plus favorable, et les signatures
  à ne pas laisser passer.

Détail : [ANTICIPATION.md](ANTICIPATION.md).

### Le comparateur de scénarios

La page **Comparateur** répond à une question que le réexamen ne pose pas de la même façon :
« si je signais celui-ci plutôt que celui-là, qu'est-ce que ça change ? »

- Vous décrivez deux contrats envisagés, **A** et **B** (dates, employeur, volume, brut).
- Le tableau affiche quatre colonnes : **Aujourd'hui**, **A**, **B**, et **A + B**.
- Chaque colonne donne l'AJ du **prochain** droit, l'écart par jour, le gain sur 12 mois, l'état des
  507 h, la date d'anniversaire et la date d'examen.
- La courbe montre l'AJ mois par mois sur 18 mois pour chaque colonne.

Les écarts sont mesurés **par rapport à la colonne « Aujourd'hui »** : 0 € pour elle, et pour les
autres l'apport exact du contrat. Le gain suppose un AJ constant pendant un an — c'est une
estimation, pas une garantie.

Rien n'est enregistré : le comparateur travaille sur une copie de vos contrats, et rien ne part
dans votre sauvegarde tant que vous ne l'avez pas saisi.

---

## 5. Déclarer ses revenus

La page **Fiscalité** est en quatre onglets : frais professionnels, montants à déclarer, CESU,
calendrier. Elle prépare la déclaration, elle ne la dépose pas.

Détail : [FISCALITE.md](FISCALITE.md).

---

## 6. Imprimer le dossier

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

---

## Installer l'application

Coulisseo est une application web installable (PWA). Depuis la barre latérale, **Installer
l'application** ajoute Coulisseo à votre écran d'accueil : elle s'ouvre ensuite comme un logiciel,
hors connexion, et sans barre de navigateur.

Sur iPhone et iPad, le bouton explique la marche à suivre (bouton *Partager* → *Sur l'écran
d'accueil*) : Safari n'expose pas l'invite d'installation automatique.

Les notifications de l'application (rappels J-15 et J-1 sur vos échéances) ne fonctionnent que
**tant que l'onglet est ouvert**. Pour un rappel qui fonctionne application fermée, exportez le
calendrier `.ics` depuis la page **Échéances** : il sera alors géré par votre agenda.
