/**
 * Comparaison de scénarios : « si je signais celui-ci plutôt que celui-là ».
 *
 * On part de la situation réelle (les contrats saisis), on ajoute une ou
 * plusieurs hypothèses, et on recalcule **avec le même moteur** que le reste
 * de l'application : l'AJ au réexamen, l'écart journalier, le gain sur 12 mois
 * et la courbe de l'AJ sur les mois qui viennent.
 */
import {
  evaluerScenario,
  hypotheseVersContrat,
  projectionSecurite,
  type Hypothese,
  type OptionProjection,
  type PointSecurite,
  type Reference,
  type ScenarioEvalue,
} from './reexamen';
import type { Contrat } from './calculs';

export type CleScenario = 'reference' | 'A' | 'B' | 'AB';

export interface ScenarioCompare extends ScenarioEvalue {
  cle: CleScenario;
  /** Libellé court affiché dans le tableau. */
  libelle: string;
  /** Courbe de l'AJ sur les mois projetés. */
  courbe: PointSecurite[];
}

export interface HypotheseEtiquette {
  cle: 'A' | 'B';
  hypothese: Hypothese;
}

export interface OptionsComparaison extends OptionProjection {
  dateAnniversaire: string;
  reference: Reference;
}

/** Nom lisible d'une hypothèse (« CDD 12 jours en mars »). */
export const nomHypothese = (h: Hypothese): string =>
  h.nom || `${h.nombre} ${h.type === 'Cachet' ? 'cachet(s)' : 'h'}`;

/**
 * Compare la situation réelle, chaque hypothèse seule, et leur cumul.
 * C'est cette dernière colonne qui répond à la vraie question : « si je signe
 * les deux, qu'est-ce que ça change ? »
 */
export function comparerScenarios(
  contrats: Contrat[],
  hypotheses: HypotheseEtiquette[],
  o: OptionsComparaison
): ScenarioCompare[] {
  // Une hypothèse sans volume n'est pas un contrat : elle ne donne pas lieu
  // à une colonne.
  const remplies = hypotheses.filter(
    (h) => h.hypothese.nombre > 0 || h.hypothese.brut > 0
  );

  const combos: Record<CleScenario, Hypothese[]> = {
    reference: [],
    A: remplies.filter((h) => h.cle === 'A').map((h) => h.hypothese),
    B: remplies.filter((h) => h.cle === 'B').map((h) => h.hypothese),
    AB: remplies.map((h) => h.hypothese),
  };

  const out: ScenarioCompare[] = [];
  for (const cle of ['reference', 'A', 'B', 'AB'] as CleScenario[]) {
    const hyps = combos[cle];
    // Une colonne vide n'a pas lieu d'exister.
    if (cle !== 'reference' && hyps.length === 0) continue;

    const evalue = evaluerScenario(contrats, hyps, o);
    const libelles: Record<CleScenario, string> = {
      reference: 'Aujourd’hui',
      A: hyps.length ? nomHypothese(hyps[0]) : 'Hypothèse A',
      B: hyps.length ? nomHypothese(hyps[0]) : 'Hypothèse B',
      AB: hyps.map(nomHypothese).join(' + '),
    };
    out.push({
      ...evalue,
      cle,
      libelle: libelles[cle],
      courbe: courbeScenario(contrats, hyps, o),
    });
  }

  // Recalage des écarts : le moteur mesure l'écart par rapport à l'AJ *actuelle*
  // (le droit ouvert aujourd'hui). Or toutes les colonnes de ce tableau
  // affichent l'AJ du *prochain* droit. On rebascule donc l'écart sur la
  // colonne de référence : « Aujourd'hui » vaut 0 par construction, et chaque
  // hypothèse se lit comme un apport par rapport à ne rien signer.
  const reference = out.find((s) => s.cle === 'reference');
  if (reference) {
    for (const s of out) {
      s.deltaAj = s.aj - reference.aj;
      s.gain12Mois = s.deltaAj * 12;
    }
  }

  return out;
}

/** Projection mensuelle de l'AJ pour un ensemble d'hypothèses (fenêtre qui glisse). */
function courbeScenario(contrats: Contrat[], hypotheses: Hypothese[], o: OptionsComparaison): PointSecurite[] {
  const combos: Contrat[] = [...contrats, ...hypotheses.map(hypotheseVersContrat)];
  return projectionSecurite(combos, o);
}
