# Journal des versions

Chaque tag `v*` déclenche le workflow *Publication — version* : le site est construit,
archivé, et publié dans une GitHub Release. La version du paquet suit le tag.

## Non publié

## v2.2.0 — 2026-12-10

### Outil de build : Vite 7 et Vitest 4

- **Vite 4 → Vite 7** (7.3.8) et **Vitest 1 → Vitest 4** (4.1.12), avec
  `@vitejs/plugin-react` 5. Tailwind CSS 3 est conservé ;
- l’avis de sécurité sur Vite (<= 6.4.3) et les avis critiques sur Vitest,
  `tinypool` et `cross-spawn` disparaissent : le rapport d’audit des
  dépendances de développement passe de 14 avis (dont 3 critiques) à 5 avis
  modérés, tous dans le chemin Node d’exceljs ;
- aucun code de l’application n’a été modifié : le moteur de calcul, les
  écrans et les tests sont inchangés. Les 163 tests unitaires et les 37
  scénarios de bout en bout passent sur le nouveau build ;
- le bundle PDF gagne 35 ko (370 → 335 ko) ;
- `npm ci` fonctionne avec npm 10 ; pour **modifier** les dépendances, il
  faut npm 11 : npm 10.9 échoue sur le jeu de peers de Vitest 4.

### CI : le job « Audit des dépendances » repasse au vert

- les dépendances transitives d’**exceljs** (chemin Node : `archiver`,
  `unzipper`, `uuid`) sont épinglées par `overrides` dans `package.json` :
  `unzipper` passe de 0.10.14 à 0.12.5 (avis GHSA-2756-j7rr-9464,
  écriture de fichier arbitraire) et `uuid` de 8.3.2 à 11.1.1 ;
- l’avis qui bloquait la CI était donc lié à `exceljs`, **pas** à la
  nouvelle dépendance de lecture des PDF. Le bundle navigateur embarque
  `jszip`, pas ces paquets : le code concerné n’atteint pas le site ;
- **un scénario de bout en bout** couvre désormais l’export Excel (le
  classeur téléchargé est une archive zip valide) : le chemin touché par
  ces dépendances n’est plus à l’abri du hasard.

### Import de la notification d’admission (PDF)

- **le courrier se dépose** : le PDF de la notification d’admission (ou de réadmission) est déposé
  dans la page *Mon droit*. Il est lu **sur le poste de l’utilisateur** (pdf.js, chargé à la
  demande) : rien n’est envoyé, et le PDF n’est pas gardé ;
- **ce qui est lu** : l’AJ nette annoncée, la date à partir de laquelle l’utilisateur est
  indemnisable, la date anniversaire, la fin du contrat qui a ouvert le droit, la période qui a
  ouvert le droit et ses jours travaillés, le salaire de référence, les heures travaillées et les
  franchises (congés payés, salaires) ;
- **chaque valeur est justifiée** : l’import affiche la phrase du courrier d’où elle est tirée,
  puis ce qu’il va écrire à la place des valeurs actuelles. Un champ que le courrier ne mentionne
  pas n’est pas touché ;
- **le net est recalculé en brut** : à partir du salaire de référence et des heures du courrier. Si
  le net retrouvé ne correspond pas au net annoncé, l’application invite à vérifier l’annexe
  (8 ou 10) et le taux de CSG (6,2 % ou 3,8 %) ;
- un **PDF scanné** n’a pas de texte lisible : le texte du courrier peut être collé à la place, la
  lecture est la même ;
- **9 tests unitaires** et **3 scénarios de bout en bout** nouveaux.

### Confiance et sauvegarde

- **le détail des calculs se déplie** : « Comment l'AJ brute est calculée » (page *Mon droit*)
  et « Comment c'est calculé » (page *Suivi mensuel*) montrent les étapes du calcul, repliées
  par défaut. Les montants affichés (parts A, B et C de l'AJ, plancher et plafond, jours de
  travail, jours non indemnisables, marge, franchises, ARE versée) sont ceux du moteur, pas une
  paraphrase ;
- **la date du dernier export** : la barre latérale dit quand les données ont été sauvegardées
  pour la dernière fois — un export JSON comme un classeur Excel. Tant qu'aucune date
  n'apparaît, les données ne sont que dans le navigateur ;
- **hygiène du code** : la carte de suivi mensuel sort de la page
  (`src/components/suivi/CarteMois.tsx`) ; le bouton d'aide du glossaire n'est plus placé dans le
  bouton qui déplie le calcul (HTML invalide, et le nom accessible du pli prenait le mot
  « Explication ») ;
- **3 scénarios de bout en bout** nouveaux : le détail de l'AJ, l'explication du suivi mensuel et
  l'indicateur de dernier export.

### Saisie assistée et page Synthèse enfin atteignable

- les **employeurs déjà saisis** sont proposés dans le champ *Employeur* (desktop et téléphone) ;
- un **contrat se duplique en un clic** : employeur, type, volume, brut et jours d'AEM sont recopiés,
  il ne reste qu'à ajuster les dates ;
- les champs numériques de la page Contrats ouvrent le **pavé numérique** sur téléphone
  (`inputMode="decimal"`) ;
- la page **Synthèse** (le détail A + B + C de l'AJ) n'était joignable que par son URL : le tableau
  de bord y conduit désormais par un lien « détail de l'AJ » ;
- l'annexe d'un contrat survit à son ajout (import, duplication).

### Suivi mensuel : des cartes sur téléphone

- le tableau du détail mensuel compte treize colonnes : sur téléphone, chaque mois
  devient une carte (net du mois, jours payés, ARE versée, puis le détail). Sur le poste de
  travail, le tableau reste inchangé ; l'indicateur « faites glisser le tableau »
  ne s'affiche plus sur téléphone.
- le total des cartes est rappelé en tète de page (KPI) : rien n'est perdu.

### Import d'activité : les jours de l'AEM sont lus

- `src/lib/importActivite.ts` : le relevé collé est lu aussi pour les « jours de travail
  effectifs » de l'AEM (« 20 jours travaillés », « jours AEM : 15 », « 12 j »).
  Rien n'est deviné : sans nombre de jours dans la ligne, le champ reste vide et
  l'application continue d'estimer les jours à partir des heures — en le signalant.
- l'import transporte ces jours jusqu'aux contrats : la franchise congés payés se
  calcule alors sur les jours de l'AEM (guide p. 13), et non sur une estimation à partir
  des heures.
- le tableau de relecture affiche une colonne « J. (AEM) ».

## v2.1.0 — 2026-12-04

Première version publiée de **Coulisseo**, le tableau de bord de l'intermittent du
spectacle (annexes 8 et 10), fork applicatif de `SImulateurIntermittence`.

### Ajouté

- **Marque** : logo Coulisseo, favicon, icônes PWA, licence MIT, déclaration de l'origine.
- **Écrans** : tableau de bord de pilotage, réexamen (projection sur 24 mois), comparateur
  de scénarios, fiscalité complète (frais réels, abattement, CESU, calendrier),
  dossier imprimable en A4, historique, actualisation, échéances, droits.
- **Pensé-bête v4** : liste d'actions persistante, rappels du navigateur, recherche
  globale ⌘K.
- **Import d'activité** : une période d'activité collée est relue en contrats
  proposés, à relire avant validation. L'analyse se fait dans le navigateur.
- **PWA** : installation sur l'écran d'accueil, bandeau « nouvelle version ».
- **Barèmes automatisés** : un workflow compare chaque semaine le code aux sources
  officielles et ouvre une issue dès qu'une valeur change.
- **Franchise congés payés** : la base est le nombre de **jours de travail effectifs
  indiqués sur l'AEM**, pas un nombre de jours déduit des heures (guide p. 13).
- **Notification France Travail** : le montant **net** annoncé par le courrier est reconnu
  (et signalé), la période qui a ouvert le droit est vérifiée, le net rappelé quand le
  champ est laissé vide.
- **Téléphone** : les contrats passent en cartes, la barre basse remplace la barre
  horizontale, les tableaux très larges gardent le défilement avec une indication.
- **Accessibilité** : contrastes calculés et verrouillés par un test, scans axe-core de
  tous les écrans en CI, nom accessible de chaque champ, dialogues de confirmation,
  cibles tactiles d'au moins 44 px.

### Corrigé

- débordement horizontal du tableau de bord : la barre basse sortait de l'écran sur
  téléphone ;
- plafond d'AJ et deux alertes CodeQL (dont un vrai bug d'échappement dans le fichier
  évenement `.ics`) ;
- workflow de publication : identité git manquante (le tag ne pouvait pas être signé),
  reprise idempotente d'une version déjà publiée.

### Tests et documentation

- **152 tests unitaires** sur le moteur de calcul, **26 scénarios de bout en bout**
  (bureau et téléphone, dont deux scans axe-core), rejoués par la CI à chaque push ;
- documentation décomposée en neuf documents (mode d'emploi, anticipation,
  fiscalité, d\e9veloppement, publication, sources, résumés juridiques, protection de
  `main`, description du dépôt).
