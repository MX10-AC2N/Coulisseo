# Résumés juridiques

Les règles appliquées par le moteur, ligne par ligne. Toute la logique est dans
[`src/lib`](../src/lib) (`calculs.ts`, `droits.ts`, `retraite.ts`…), testée sur les exemples
chiffrés du guide France Travail (**152 tests** : `npm test`).

Ce document est la référence technique du calcul. Il ne remplace pas le guide officiel, et les
montants restent indicatifs : **seule votre notification de France Travail fait foi**.

| Règle | Détail |
|---|---|
| Affiliation | 507 h sur les 12 mois précédant la fin du dernier contrat spectacle ; 1 cachet = 12 h ; plafond mensuel 208 h (250 h multi-employeurs) en annexe 8, 28 cachets en annexe 10 ; pour le droit suivant, les heures qui ont déjà servi à ouvrir le droit en cours ne comptent plus |
| Droit en cours / prochain droit | l'AJ calculée, les franchises et la retenue retraite du droit en cours viennent de la période qui l'a ouvert ; le compteur des 507 h et l'AJ projetée portent sur les heures faites depuis |
| Enseignement | compte pour les 507 h (70 h max, 120 h à 50 ans et plus), mais ni dans les heures (partie B) ni dans le salaire (partie A) de l'AJ ; reste une activité du mois |
| Périodes assimilées | arrêt hors contrat (maladie longue, accident du travail, maternité) : 5 h/jour pour les 507 h et l'AJ, salaire de référence aménagé, pas d'ARE ces jours-là ; formation + cours ≤ 338 h |
| Annexes mixtes | droit ouvert dans l'annexe qui a le plus d'heures (guide, exemple 3) |
| AJ brute | A + B + C avec AJ minimale 31,96 € — A8 : A = AJmin × (0,42 × SR ≤ 14 400 € + 0,05 × au-delà) / 5000, B = AJmin × (0,26 × NHT ≤ 720 h + 0,08 × au-delà) / 507, C = AJmin × 0,40 — A10 : 0,36 / 13 700 €, 690 h, C = AJmin × 0,70 |
| Plancher / plafond | 38 € (A8), 44 € (A10) / **181,18 €** (plafond 2026, Unédic *Paramètres utiles* juillet 2026) |
| AJ nette | aucune retenue ≤ 31,96 € ; retraite complémentaire 0,93 % du SJM (annexes 8 et 10) ; CSG (6,2 % ou 3,8 %) + CRDS 0,5 % sur 98,25 % au-delà de 60 € |
| Date anniversaire | 12 mois (365 jours) après la fin du contrat qui a ouvert le droit ; examen le lendemain, ou au premier jour sans contrat spectacle si un contrat est en cours ce jour-là (guide, exemple 13) |
| Délai d'attente | 7 jours à l'ouverture, sur des jours indemnisables |
| Franchise congés payés | ⌊jours travaillés × 2,5 / 24⌋, plafonnée à 30 j ; 2 j/mois (≤ 24 j) ou 3 j/mois. Jours = jours de travail effectifs de l'AEM (guide p. 13), sinon jours déduits des heures |
| Franchise salaires | ⌊(salaires / SMIC mensuel) × (SJM / (3 × SMIC journalier))⌋ − 27, étalée sur 8 mois (arrondi supérieur) |
| Activité dans le mois | jours de travail = heures / 8 (A8) ou / 10 (A10) ; seuil 26 j (A8) / 27 j (A10) → aucune ARE ; jours non indemnisables = ⌊jours × 1,4⌋ (A8) ou ⌊jours × 1,3⌋ (A10) |
| Autres activités | hors spectacle : réduisent l'ARE du mois, ne comptent pas pour les 507 h ; non salarié : heures = revenu brut ÷ SMIC horaire |
| Ordre des déductions | délai d'attente → forfait CP → forfait salaires → reliquats reportés |
| Plafond de cumul | salaires bruts + ARE ≤ 118 % du PMSS (4 559,52 € en 2024, 4 631,50 € en 2025, 4 725,90 € en 2026) ; jours recalculés à l'entier supérieur |
| Clause de rattrapage | 338 à 506 h + 5 ans d'ancienneté : 6 mois à la dernière AJ, franchises 2 + 2 j/mois non reportables |
| AFD | 30 € nets/jour, 61 / 92 / 182 jours selon l'ancienneté |
| Maternité | IJ = salaires des 12 mois civils / 365 × 0,79 (104,02 € max en 2026) ; 5 h/jour assimilées ; SR × 365 / (365 − jours de congé) |
| Congés Spectacles | 10 % des salaires bruts spectacle du 1er avril au 31 mars, payables dès le 1er mai |
| Retraite | 1 trimestre = 150 × SMIC horaire au 1er janvier (1 803 € en 2026) ou 50 jours indemnisés, 4 par an |

## Sources du calcul

- Guide « Intermittents du spectacle » de France Travail
  ([GUIDE-INTERMITTENT.pdf](../GUIDE-INTERMITTENT.pdf)) ;
- flyer « Franchises, délai d'attente… » et notice « Allocations de solidarité » (Unédic) ;
- ameli.fr (congé maternité) ;
- Audiens (Congés Spectacles, garantie santé) ;
- service-public.gouv.fr et L'Assurance retraite (trimestres).

## Ce qui est révisé chaque année

Les valeurs revalorisées vivent dans des tables de `src/lib/calculs.ts` :

| Table | Contenu |
|---|---|
| `PMSS` | plafond mensuel de la sécurité sociale, par année |
| `SMIC_HORAIRE` | SMIC horaire brut, par date d'entrée en vigueur |
| `AJ_MIN`, `AJ_MAX`, `PLANCHER` | paramètres de l'allocation journalière |

Elles sont **contrôlées automatiquement** chaque semaine : voir
[SOURCES.md](SOURCES.md#contrôle-automatique).

## Limites connues

- Le plafond de l'AJ est une constante unique (`AJ_MAX`) : il correspond au plafond 2026. Une
  revalorisation au 1er janvier suivant demande de le revoir — c'est exactement ce que le
  contrôle automatique signale.
- Le barème de l'abattement de 10 % publié par le BOFiP s'arrête aux revenus 2025 : au-delà,
  l'application réutilise le barème 2025 **et le signale** dans l'interface.
- Les montants d'une année de transition (SMIC revalorisé en cours d'année, plafond de cumul) sont
  appliqués à la date de la période de référence : c'est le comportement documenté par le guide.
