# Sources

Toutes les sources officielles utilisées par Coulisseo, avec la date de vérification. Les liens
sont stables et publics ; les montants affichés dans l'application viennent d'ici.

> **Règle du projet** : aucune valeur réglementaire n'est inventée. Si une source n'a pas pu être
> confirmée, la valeur est signalée comme non vérifiée plutôt que devinée.

---

## Contrôle automatique

Le workflow [*Suivi des barèmes*](https://github.com/MX10-AC2N/Coulisseo/actions/workflows/suivi-baremes.yml)
tourne **chaque lundi** et compare les valeurs du code aux sources officielles :

| Contrôlé | Source primaire | Source secondaire |
|---|---|---|
| SMIC horaire brut | ministère du travail — *Le SMIC* | service-public — F2300 |
| Plafond mensuel de la sécurité sociale | MSA | Unédic — *Paramètres utiles* |
| Allocation journalière minimale | Unédic — *Paramètres utiles* | France Travail — *Le GUIDE Intermittent* |
| Planchers de l'AJ (38 € / 44 €) | Unédic — *Paramètres utiles* | France Travail — *Le GUIDE Intermittent* |
| Allocation journalière maximale | Unédic — *Paramètres utiles* | — |

Le script est [`scripts/verification-baremes.py`](../scripts/verification-baremes.py), sa
configuration est [`scripts/baremes.json`](../scripts/baremes.json) (une entrée par paramètre :
source, motif d'extraction, indice de lecture).

### Ce que fait le workflow

1. télécharge les sources, extrait les montants ;
2. compare avec les valeurs de `src/lib/calculs.ts` ;
3. publie le rapport dans le journal, le résumé de l'exécution et un artefact ;
4. **si un écart ou une divergence entre sources est détecté**, il ouvre une issue (ou complète
   l'issue existante) avec le rapport et le lien de la source à vérifier.

### Ce qu'il ne fait pas

Il **ne modifie jamais le code**. Un barème engage le droit des personnes : la mise à jour est
une décision humaine, validée par un test. Le workflow remplace l'ancienne issue de rappel
semestriel (2 janvier / 2 juillet), qui devenait inutile.

### Voir le dernier rapport en local

```bash
python3 scripts/verification-baremes.py --markdown   # rapport lisible
python3 scripts/verification-baremes.py --json      # données brutes
python3 scripts/verification-baremes.py --ecarts     # nombre de valeurs à vérifier
```

`pdftotext` ou `pypdf` est nécessaire pour lire le PDF de l'Unédic.

---

## Montants vérifiés

Vérifiés le **28 novembre 2026** :

| Montant | Valeur | Depuis | Source |
|---|---|---|---|
| SMIC horaire brut | 12,31 € | 1er juin 2026 | ministère du travail |
| SMIC horaire brut | 12,51 € | 1er décembre 2026 | décret du 25 novembre 2026 — appliqué |
| Plafond mensuel de la sécurité sociale | 4 005 € | 1er janvier 2026 | arrêté du 22 décembre 2025 |
| Allocation journalière minimale | 31,96 € | 1er juillet 2023 | Unédic, *Paramètres utiles* juillet 2026 |
| Plancher de l'AJ | 38 € (annexe 8), 44 € (annexe 10) | — | Unédic, *Paramètres utiles* juillet 2026 |
| Allocation journalière maximale | 181,18 € | 1er janvier 2026 | Unédic, *Paramètres utiles* juillet 2026 |

### Points d'attention

- **Plafond de l'AJ** : le guide France Travail peut encore afficher **174,80 €** (montant de
  2024). Le document de référence est celui de l'Unédic : *Paramètres utiles*, juillet 2026, qui
  donne **181,18 €** pour 2026 (34,4 % d'un 365ᵉ du plafond annuel des contributions d'assurance
  chômage). L'application suit la valeur Unédic.
- **SMIC au 1er décembre 2026** : 12,51 € (revalorisation de 1,6 %), appliqué dans
  `SMIC_HORAIRE` avec la date `2026-12-01`. La page du ministère du travail n'affichera encore
  12,31 € qu'après sa mise à jour : le contrôle automatique distingue alors « source en retard »
  d'un vrai écart.
- **Aucune revalorisation des allocations** au 1er juillet 2026 (décision de l'Unédic du 30 juin
  2026).

---

## Sources du calcul

- **Guide « Intermittents du spectacle »** de France Travail —
  [GUIDE-INTERMITTENT.pdf](../GUIDE-INTERMITTENT.pdf) (exemples chiffrés utilisés par les tests) ;
- **Unédic** — [Paramètres utiles](https://www.unedic.org/publications/parametres-utiles) (PDF
  trimestriel : AJ minimale, planchers, plafonds, contributions AC) ;
- **Unédic** — règlement d'assurance chômage, annexes VIII et X (convention du 15 novembre 2024) ;
- flyer « Franchises, délai d'attente… » et notice « Allocations de solidarité » (Unédic) ;
- **ameli.fr** — indemnité journalière de maternité, congé maternité ;
- **Audiens** — Congés Spectacles, garantie santé ;
- **service-public.gouv.fr** — F2300 (SMIC), F1989 et F1419 (déclaration des allocations) ;
- **L'Assurance retraite** — trimestres de retraite.

## Sources fiscales

- **BOFiP** — BOI-RSA-BASE-30-50-30-30 § 440, § 460, § 470, § 490, § 500 (abattement de 10 %) ;
  BOI-RSA-BASE-30-50-20 § 10 (5 % et 14 %) ; BOI-RSA-BASE-30-50-30 § 340 ;
- **BOFiP** — BOI-BAREME-000035 (barème d'imposition 2025) ;
- **impots.gouv.fr** — « Dois-je déclarer mes allocations chômage ? » ;
- **service-public.gouv.fr** — A15597 (attestation de prélèvement à la source) ;
- **urssaf.fr** — attestation de vigilance ;
- **francetravail.fr** — attestation de prélèvement à la source ;
- **Audiens** — congés spectacles.

---

## Crédits et origine

Coulisseo est une **réécriture et un enrichissement** de
[SImulateurIntermittece](https://github.com/mysteropodes/SImulateurIntermittece) de
[mysteropodes](https://github.com/mysteropodes), publié en **CC0 1.0 Universal** (domaine public).

- **Repris à l'identique** : le moteur de calcul `src/lib/calculs.ts`, les règles des annexes 8 et 10,
  les tests associés et les documents de référence. Ce code n'a pas été modifié depuis l'original :
  c'est la base de confiance de l'application.
- **Écrit pour Coulisseo** : l'interface, le module d'anticipation (`src/lib/reexamen.ts`), le
  module fiscal (`src/lib/fiscal.ts`), le dossier imprimable (`src/lib/dossier.ts`), la marque et
  l'outillage.
- **Licence** : MIT pour Coulisseo — relicence possible, l'original étant en domaine public. Voir
  [LICENSE](../LICENSE).

Nous remercions [mysteropodes](https://github.com/mysteropodes) pour le travail de fond, qui a rendu
ce projet possible.
