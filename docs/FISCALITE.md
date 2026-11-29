# Fiscalité

La page **Fiscalité** prépare la déclaration de revenus des intermittents. Elle est écrite dans
`src/lib/fiscal.ts` (21 tests) et s'appuie sur les sources listées en
[SOURCES.md](SOURCES.md#sources-fiscales).

> **Rappel** : l'application calcule et affiche des montants **indicatifs**. Elle ne dépose rien,
> elle ne remplace pas un conseiller fiscal.

---

## Onglet 1 — Frais professionnels

Quatre options sont comparées chiffriquement, avec le **gain d'impôt en euros** au taux que vous
choisissez :

| Option | Sur quoi elle s'applique |
|---|---|
| **Abattement 10 %** | sur le **salaire brut**, borné par le barème BOFiP (10 % du revenu, dans la limite de 509 € pour la part > 14 555 €) |
| **Frais réels** | vos dépenses professionnelles réelles, déduites du brut |
| **Abattement 5 %** | ensemble des professions artistiques — sur l'ensemble de la rémunération annuelle, **ARE comprise** |
| **Abattement 14 %** | artistes musiciens, choristes, chorégraphes, lyriques — même périmètre, ARE comprise |

Les 5 % et 14 % se cumulent, et ils portent sur l'ensemble de la rémunération **ARE comprise** :
c'est la nuance qui change le résultat, et elle est appliquée par le moteur.

## Onglet 2 — À déclarer

Le récapitulatif prêt à reporter sur la déclaration :

- **Salaires bruts par employeur** (cases de la déclaration) ;
- **ARE brute** déclarée en **1AP à 1DP** ;
- **CSG déductible** à 3,8 points ;
- **CRDS**, **non déductible** ;
- **Retraite complémentaire** ;
- réintégration du **défraiement**.

Un bouton **copier** met le récapitulatif dans le presse-papiers.

### Attestation de prélèvement à la source

Si l'employeur a appliqué le prélèvement à la source, il faut une **attestation de prélèvement à la
source** : c'est lui qui la fournit, elle se dépose avec la déclaration. La page rappelle la
procédure.

## Onglet 3 — CESU

- **Rythme** : déclaration de rémunération au plus tard le **5 du mois suivant**.
- **Attestation de vigilance URSSAF** : elle va de l'**employeur au client**, à partir de
  **5 000 € HT** facturés sur 6 mois glissants. Ce n'est **pas** la même chose que l'attestation
  employeur de fin de contrat.
- **Attestation employeur de fin de contrat** : c'est celle qui va à France Travail ; pour les
  CESU elle est transmise automatiquement.

## Onglet 4 — Calendrier

Les dates qui comptent :

| Échéance | Date |
|---|---|
| Campagne de déclaration | avril–mai (selon l'année) |
| Déclaration CESU | le 5 du mois suivant |
| Congés spectacles | période du 1er avril au 31 mars, demande à partir de la mi-avril, versement au 1er mai |

Et ce qui **n'existe pas**, parce que les-stageurs le demandent souvent :

- pas de **contribution sociale additionnelle** sur les revenus du spectacle ;
- pas d'**acompte** pour un salarié.

---

## Points de vigilance

- **Abattement 10 %** : il s'applique au brut, pas au net, et il est borné par un barème. L'écran
  compare les options sur la même base.
- **5 % et 14 %** : ils portent sur l'ensemble de la rémunération, ARE comprise. Les omettre ou les
  appliquer sur les seuls salaires change le résultat.
- **CSG / CRDS** : la CSG est partiellement déductible (3,8 points), la CRDS ne l'est pas.
- **Frais réels** : ils doivent être justifiés, et ils supposent de tenir un relevé.
