import { ajNette, calculAJ, parseDate, sjm, type Annexe, type Contrat } from './calculs';

/**
 * Relecture d'une notification France Travail.
 *
 * Deux pièges, tous deux rencontrés sur une notification réelle :
 *
 * 1. La notification annonce l'allocation journalière **nette** (avant le
 *    prélèvement à la source), alors que l'application raisonne en **brut**
 *    et applique elle-même les retenues sociales. Saisir le net donne un
 *    montant versé faux, de quelques euros par jour.
 *
 * 2. La franchise congés payés se calcule sur les jours travaillés de la
 *    période de référence qui a **ouvert le droit** — les douze mois
 *    précédant le contrat d'ouverture. Si ces contrats-là ne sont pas
 *    saisis, la franchise est sous-estimée, et le mois annonce plus de
 *    jours d'ARE que France Travail n'en verse.
 */

/** Tolérance de comparaison sur les montants (centimes). */
const TOLERANCE = 0.6;

/**
 * Allocation journalière nette attendue, sur les contrats qui ont ouvert le
 * droit : c'est le montant que France Travail annonce sur la notification.
 *
 * Même calcul que le moteur (retraite complémentaire, puis CSG/CRDS au-delà
 * de 60 € brut), mais appliqué au brut de la période d'ouverture.
 */
export function netAttenduPourBrut(annexe: Annexe, sr: number, nht: number, tauxCSG = 0.062): number {
  const aj = calculAJ(annexe, sr, nht).aj;
  if (!(aj > 0)) return 0;
  return ajNette(aj, sjm(annexe, sr, nht), tauxCSG).net;
}

/**
 * Vrai si le montant saisi est le **net** de la notification alors que
 * l'application attend le **brut**.
 *
 * @param saisi        montant saisi dans « AJ brute de votre notification »
 * @param ajOuverture  AJ brute recalculée sur les contrats qui ont ouvert le droit
 * @param netAttendu   AJ nette attendue sur ces mêmes contrats
 */
export function confusionNet(saisi: number, ajOuverture: number, netAttendu: number): boolean {
  if (!(saisi > 0) || !(ajOuverture > 0) || !(netAttendu > 0)) return false;
  if (Math.abs(saisi - netAttendu) > TOLERANCE) return false;
  // le brut lui-même ne doit pas être signalé à tort
  return Math.abs(saisi - ajOuverture) > TOLERANCE;
}

/**
 * Vrai si la période de référence qui a ouvert le droit n'est pas
 * entièrement saisie : aucun contrat n'a été saisi avant son début.
 *
 * @param contrats       contrats saisis
 * @param periode        période de référence d'affiliation (debut, fin)
 */
export function praIncomplet(contrats: Contrat[], periode?: { debut: string; fin: string } | null): boolean {
  if (!periode || !contrats.length) return false;
  const premier = contrats.reduce((min, c) => (c.date < min ? c.date : min), contrats[0].date);
  // Un contrat qui commence quelques jours après le début de la période est
  // normal : la période est calée sur le mois qui précède le contrat
  // d'ouverture. Ce n'est un manque que si rien n'a été saisi sur un
  // trimestre ou plus.
  const ecartJours = Math.round((parseDate(premier).getTime() - parseDate(periode.debut).getTime()) / 86400000);
  return ecartJours > 60;
}
