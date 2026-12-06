/**
 * Import d'une période d'activité par copier-coller.
 *
 * Beaucoup d'intermittents ont sous la main un relevé de périodes
 * d'activité (attestation employeur, notification France Travail, récapitulatif
 * d'un logiciel de paie) : du texte, pas un fichier exploitable.
 *
 * On parse ce texte **localement** : aucune donnée n'est envoyée, rien n'est
 * lu sur un serveur. Le résultat est une proposition, jamais une écriture
 * directe : l'utilisateur voit ce qui a été compris, corrige, puis valide.
 */
import type { TypeContrat } from './calculs';

export interface LigneImportee {
  /** Date de début au format AAAA-MM-JJ. */
  date: string;
  /** Date de fin si elle a été trouvée. */
  dateFin?: string;
  /** Employeur trouvé dans le texte (sinon « Employeur »). */
  employeur: string;
  type: TypeContrat;
  /** Volume : heures ou nombre de cachets. */
  nombre: number;
  /** Salaire brut trouvé, sinon 0. */
  brut: number;
  /**
   * Jours de travail effectifs de l'AEM, si le relevé les mentionne.
   *
   * C'est cette valeur qui sert à la franchise congés payés (guide p. 13) :
   * le relevé les porte souvent, l'application ne les déduit jamais.
   */
  joursTravaille?: number;
  /** Confiance de la lecture de la ligne. */
  confiance: 'haute' | 'moyenne';
  /** Ce qui n'a pas été compris (à relire). */
  note?: string;
}

export interface RapportImport {
  lignes: LigneImportee[];
  /** Lignes du texte qui n'ont pas pu être comprises. */
  ignores: string[];
  /** Avertissements généraux. */
  avertissements: string[];
}

const MOIS: Record<string, number> = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6,
  juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
  janvier_: 1,
};

const MOIS_COURT: Record<string, number> = {
  jan: 1, fev: 2, fév: 2, mar: 3, avr: 4, mai: 5, jun: 6,
  jui: 7, aou: 8, sep: 9, oct: 10, nov: 11, dec: 12, déc: 12,
};

/** Normalise une date trouvée dans le texte (JJ/MM/AAAA, JJ-MM-AAAA, AAAA-MM-JJ, « 12 mars 2026 »). */
export function parserDate(brut: string): string | null {
  const s = brut.trim().replace(/\s+/g, ' ');

  let m = s.match(/(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;

  m = s.match(/(\d{1,2})[/.](\d{1,2})[/.](\d{4})/);
  if (m) {
    const [, j, moi, a] = m;
    if (Number(j) >= 1 && Number(j) <= 31 && Number(moi) >= 1 && Number(moi) <= 12) {
      return `${a}-${moi.padStart(2, '0')}-${j.padStart(2, '0')}`;
    }
  }

  m = s.match(/(\d{1,2})\s+([a-zA-Zéû]{3,10})\.?\s+(\d{4})/);
  if (m) {
    const [, j, moisTxt, a] = m;
    const cle = moisTxt.toLowerCase().replace(/[^a-zéû]/g, '');
    const mois = MOIS[cle] ?? MOIS_COURT[cle.slice(0, 3)];
    if (mois) return `${a}-${String(mois).padStart(2, '0')}-${j.padStart(2, '0')}`;
  }

  return null;
}

/** Nombre d'heures ou de cachets trouvé dans la ligne. */
export function parserVolume(texte: string): { nombre: number; type: TypeContrat } | null {
  const t = texte.toLowerCase();

  const cachets = t.match(/(\d+)\s*cachet/);
  if (cachets) return { nombre: Number(cachets[1]), type: 'Cachet' };

  const heures = t.match(/(\d+)\s*(?:h\b|heures?|h\.?\b)/);
  if (heures) return { nombre: Number(heures[1]), type: 'Heures' };

  const volume = t.match(/(?:volume|nombre|heures?|cachets?)\s*[:=]\s*(\d+)/);
  if (volume) {
    const estCachet = /cachet/.test(t);
    return { nombre: Number(volume[1]), type: estCachet ? 'Cachet' : 'Heures' };
  }

  return null;
}

/** Montant brut trouvé dans la ligne. */
export function parserBrut(texte: string): number {
  const m = texte.match(/(?:brut|salaire|montant)?\s*([\d][\d\s]{2,}[.,]?\d*)\s*(?:€|eur|euros)/i);
  if (!m) return 0;
  const valeur = Number(m[1].replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(valeur) ? valeur : 0;
}

/**
 * Jours de travail effectifs de l'AEM trouves dans la ligne.
 *
 * Le guide France Travail calcule la franchise congés payés sur les « jours de
 * travail effectifs indiqués sur l'AEM » : 20 journées de 3 h comptent pour
 * 20 jours, pas pour 7,5. Un relevé les porte sous des formulations
 * variées, d'ou plusieurs motifs, du plus explicite au plus simple.
 *
 * Rien n'est deviné : une ligne sans nombre de jours renvoie `undefined`,
 * et l'application estimera alors les jours à partir des heures (en le
 * signalant).
 */
export function parserJoursTravaille(texte: string): number | undefined {
  const t = texte.toLowerCase();

  // 1. Formulation explicite : « 20 jours travaillés », « jours AEM : 20 »
  const explicites = [
    /(?:jours?\s+(?:de\s+)?(?:travail|travaillé|travaillés|effectif|effectifs)|j\.?\s*travaillé|j\.?\s*trav|jours?\s+aem)\s*[:=]?\s*(\d{1,3})/,
    /(\d{1,3})\s*(?:jours?\s+(?:de\s+)?(?:travail|travaillé|travaillés|effectif|effectifs)|j\.?\s*trav)/,
  ];
  for (const re of explicites) {
    const m = t.match(re);
    if (m) {
      const n = Number(m[1]);
      if (n > 0 && n <= 366) return n;
    }
  }

  // 2. Formulation simple : « 20 jours », « 20 j ».
  //    Le mot doit suivre le nombre : « 6 juin » n'est pas un nombre de jours.
  const m = t.match(/(\d{1,3})\s*(?:jours?\b|j\b)/);
  if (m) {
    const n = Number(m[1]);
    if (n > 0 && n <= 366) return n;
  }
  return undefined;
}

/** Type d'activité d'après les mots de la ligne. */
export function parserType(texte: string): TypeContrat | null {
  const t = texte.toLowerCase();
  if (/cachet/.test(t)) return 'Cachet';
  if (/enseignement|cours|prof/.test(t)) return 'Enseignement';
  if (/formation/.test(t)) return 'Formation';
  if (/heures/.test(t)) return 'Heures';
  if (/non salari|bénévole|indemnit/.test(t)) return 'NonSalarie';
  if (/arrêt|maladie|maternit|accident du travail/.test(t)) return 'Arret';
  return null;
}

/** Employeur : le nom qui suit « chez », ou la première suite de mots capitalisés. */
export function parserEmployeur(ligne: string): string | null {
  const chez = ligne.match(/\bchez\s+([A-ZÀ-Ý][\wÀ-ÿ'&.-]*(?:\s+[A-ZÀ-Ý][\wÀ-ÿ'&.-]*)*)/i);
  if (chez) return chez[1].trim();

  const apresDate = ligne.replace(/^.*?\d{4}-\d{2}-\d{2}/, '').replace(/^.*?\d{1,2}[/.]\d{1,2}[/.]\d{4}/, '');
  const nom = apresDate.match(/(?:^|\s)([A-ZÀ-Ý][\wÀ-ÿ'&.-]{2,}(?:\s+[A-ZÀ-Ý][\wÀ-ÿ'&.-]{2,}){0,2})/);
  if (nom) return nom[1].trim();
  return null;
}

/** Découpe le texte en lignes candidates (une par contrat). */
function decouperLignes(texte: string): string[] {
  return texte
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
}

/**
 * Analyse un texte collé. Une ligne qui contient une date est une ligne de
 * contrat ; les autres sont ignorées (avec un récapitulatif).
 */
export function analyserActivite(texte: string): RapportImport {
  const lignes: LigneImportee[] = [];
  const ignores: string[] = [];
  const avertissements: string[] = [];

  for (const ligne of decouperLignes(texte)) {
    const date = parserDate(ligne);
    if (!date) {
      // En-tête de tableau, séparateur, texte explicatif : on le note une fois.
      if (!/^[|+\-=_\s]+$/.test(ligne) && ligne.length > 3) ignores.push(ligne);
      continue;
    }

    const volume = parserVolume(ligne);
    const typeExplicite = parserType(ligne);
    const brut = parserBrut(ligne);
    const employeur = parserEmployeur(ligne);
    const joursTravaille = parserJoursTravaille(ligne);

    if (!volume) {
      ignores.push(ligne);
      continue;
    }

    const notes: string[] = [];
    if (!employeur) notes.push('Employeur non trouvé');
    if (!typeExplicite) notes.push('Type déduit du volume');
    if (brut === 0) notes.push('Brut non trouvé');

    lignes.push({
      date,
      dateFin: undefined,
      employeur: employeur ?? 'Employeur',
      type: typeExplicite ?? volume.type,
      nombre: volume.nombre,
      brut,
      joursTravaille,
      confiance: notes.length === 0 ? 'haute' : 'moyenne',
      note: notes.length ? notes.join(' · ') : undefined,
    });
  }

  if (lignes.length === 0) {
    avertissements.push('Aucune ligne reconnue : le texte ne contient pas de date et de volume.');
  }
  if (lignes.some((l) => l.confiance === 'moyenne')) {
    avertissements.push('Certaines lignes sont partielles : relisez-les avant de valider.');
  }
  if (ignores.length > 6) {
    avertissements.push(`${ignores.length} lignes non comprises ont été ignorées.`);
  }

  return { lignes, ignores: ignores.slice(0, 12), avertissements };
}
