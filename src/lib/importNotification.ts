/**
 * Lecture d'une notification d'admission ARE (annexes 8 et 10).
 *
 * France Travail adresse un courrier qui dit noir sur blanc ce que
 * l'application doit savoir : l'allocation journalière nette, la date à
 * partir de laquelle l'utilisateur est indemnisable, la date anniversaire,
 * le salaire de référence, le nombre d'heures travaillées et les franchises.
 *
 * On le lit **localement** : le texte ne quitte jamais le navigateur (il est
 * extrait du PDF dans la page, sans serveur). Rien n'est écrit sans
 * validation, et rien n'est deviné : un champ absent du courrier reste
 * absent.
 *
 * Les motifs de recherche sont écrits sans accent : le texte est plié
 * (plier) avant d'être cherché. Un PDF dont l'extraction perd les accents est
 * donc lu aussi bien qu'un texte parfait.
 */
import { calculAJ, dateAnniversaireDepuis, type Annexe } from './calculs';
import { netAttenduPourBrut } from './notification';

/** Un champ lu dans le courrier. */
export interface ChampNotification {
  /** Identifiant technique du champ. */
  cle: string;
  /** Libellé affiché. */
  libelle: string;
  /** Valeur lue, formatée pour l'affichage. */
  valeur?: string;
  /** Phrase du courrier d'où vient la lecture. */
  source?: string;
}

/** Franchise annoncée par le courrier. */
export interface FranchiseLue {
  /** Total de jours. */
  total: number;
  /** Jours appliqués par mois (si le courrier le dit). */
  parMois?: number;
}

export interface RapportNotification {
  /** Champs trouvés dans le courrier. */
  champs: ChampNotification[];
  /** Champs attendus mais absents du courrier. */
  manquants: string[];
  /** Avertissements : incohérences et pièges connus. */
  avertissements: string[];
  /** Date à partir de laquelle l'utilisateur est indemnisable. */
  dateIndem?: string;
  /** Fin du contrat qui a ouvert le droit. */
  dateFinContrat?: string;
  /** Date anniversaire annoncée par le courrier. */
  dateAnniversaire?: string;
  /** Début de la période qui a ouvert le droit. */
  debutPeriodeOuverture?: string;
  /** Fin de la période qui a ouvert le droit. */
  finPeriodeOuverture?: string;
  /** Salaire de référence annoncé. */
  salaireReference?: number;
  /** Heures travaillées annoncées (heures retenues pour l'AJ). */
  heures?: number;
  /** Jours de travail effectifs de la période d'ouverture. */
  joursTravailles?: number;
  /** AJ nette annoncée par le courrier. */
  ajNetteAnnoncee?: number;
  /** AJ brute recalculée depuis le SR et les heures du courrier. */
  ajBruteCalculee?: number;
  /** AJ nette attendue d'après cette AJ brute. */
  ajNetteAttendue?: number;
  /** Franchise congés payés. */
  franchiseCP?: FranchiseLue;
  /** Franchise salaires. */
  franchiseSalaires?: FranchiseLue;
  /** Délai d'attente annoncé (jours) ; undefined si le courrier n'en parle pas. */
  delaiAttenteJours?: number;
  /** Réadmission (et non première ouverture). */
  readmission: boolean;
  /** Date du courrier. */
  dateCourrier?: string;
  /** Numéro France Travail (référence). */
  numeroFranceTravail?: string;
}

const MOIS: Record<string, number> = {
  janvier: 1, fevrier: 2, mars: 3, avril: 4, mai: 5, juin: 6,
  juillet: 7, aout: 8, septembre: 9, octobre: 10, novembre: 11, decembre: 12,
};

/** Lettre accentuée -> lettre simple, pour lire un texte quel que soit son encodage. */
const SANS_ACCENT: Record<string, string> = {
  'à': 'a', 'á': 'a', 'â': 'a', 'ä': 'a', 'ã': 'a', 'å': 'a',
  'é': 'e', 'è': 'e', 'ê': 'e', 'ë': 'e',
  'î': 'i', 'ï': 'i', 'í': 'i',
  'ô': 'o', 'ö': 'o', 'ó': 'o', 'õ': 'o',
  'ù': 'u', 'û': 'u', 'ü': 'u', 'ú': 'u',
  'ç': 'c', 'ñ': 'n', 'ÿ': 'y', 'œ': 'oe', 'æ': 'ae',
  // ponctuation : un PDF restitue souvent les apostrophes typographiques
  '’': "'", '‘': "'", 'ʼ': "'", '«': '"', '»': '"',
  '–': '-', '—': '-', ' ': ' ',
};

/** Retire les accents d'un texte. */
export function plier(texte: string): string {
  let out = '';
  for (const ch of texte) {
    const remplacement = SANS_ACCENT[ch.toLowerCase()];
    out += remplacement ? remplacement : ch;
  }
  return out;
}

const pad = (n: string | number): string => String(n).padStart(2, '0');

/** Date lue dans un fragment : « 04 octobre 2026 », « 04/10/2026 », « 2026-10-04 ». */
export function dateFrancaise(texte: string): string | null {
  const t = plier(texte.trim()).replace(/\s+/g, ' ');

  const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) return iso[1] + '-' + pad(iso[2]) + '-' + pad(iso[3]);

  const fr = t.match(/^(\d{1,2})[/.](\d{1,2})[/.](\d{4})$/);
  if (fr) return fr[3] + '-' + pad(fr[2]) + '-' + pad(fr[1]);

  const mot = t.match(/^(\d{1,2})\s+([a-z]{3,10})\.?\s+(\d{4})$/);
  if (mot) {
    const mois = MOIS[mot[2]];
    if (mois) return mot[3] + '-' + pad(mois) + '-' + pad(mot[1]);
  }
  return null;
}

/** Montant lu dans le texte : « 53,26 euros », « 11179,22 euros », « 1 250 euros ». */
export function montantFrancais(texte: string): number | null {
  const m = texte.match(/([\d][\d\s.,]*)/);
  if (!m) return null;
  const valeur = Number(m[1].replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(valeur) ? valeur : null;
}

/** Phrase du courrier autour d'une position : elle justifie la lecture. */
function phraseAutour(texte: string, index: number): string {
  const fin = texte.indexOf('. ', index);
  const finPhrase = fin === -1 ? undefined : fin + 1;
  const debutPhrase = texte.lastIndexOf('. ', index) + 1;
  // le courrier commence par des en-tetes sans point : on borne l'extrait,
  // sinon la premiere phrase cite le bandeau du courrier
  const debut = Math.max(debutPhrase, index - 130);
  const extrait = texte.slice(debut, finPhrase === undefined ? undefined : Math.min(finPhrase, debut + 190)).trim();
  return debut > debutPhrase ? '…' + extrait : extrait;
}

/** Franchise et part mensuelle : « 9 jours de franchise ... à raison de 2 jours par mois ». */
function lireFranchise(texte: string, motif: RegExp): FranchiseLue | undefined {
  const m = texte.match(motif);
  if (!m) return undefined;
  const total = Number(m[1]);
  if (!Number.isFinite(total) || total < 0) return undefined;
  const debut = m.index ?? 0;
  const suite = texte.slice(debut + m[0].length, debut + m[0].length + 320);
  const parMois = suite.match(/a raison de\s+(\d+)\s*jours?\s+par mois/i);
  return { total: total, parMois: parMois ? Number(parMois[1]) : undefined };
}

/**
 * Analyse un texte de notification.
 *
 * @param texte    texte du courrier (collé ou extrait du PDF)
 * @param annexe   annexe choisie par l'utilisateur (le courrier ne la dit pas)
 * @param tauxCSG  taux de CSG retenu dans l'application
 */
export function analyserNotification(
  texte: string,
  annexe: Annexe = 'A8',
  tauxCSG = 6.2
): RapportNotification {
  const t = plier(texte).replace(/\s+/g, ' ');
  const champs: ChampNotification[] = [];
  const avertissements: string[] = [];
  const manquants: string[] = [];

  const ajouter = (cle: string, libelle: string, valeur: string, index: number | undefined) => {
    champs.push({ cle: cle, libelle: libelle, valeur: valeur, source: phraseAutour(t, index ?? 0) });
  };

  // --- AJ nette annoncée -------------------------------------------------
  let ajNetteAnnoncee: number | undefined;
  const mNette =
    t.match(/allocation journaliere nette est de\s+([\d\s.,]+)\s*euros?/i) ??
    t.match(/allocation journaliere nette[^0-9]{0,40}([\d\s.,]+)\s*euros?/i);
  if (mNette) {
    const v = montantFrancais(mNette[1]);
    if (v !== null) {
      ajNetteAnnoncee = v;
      ajouter('ajNette', 'AJ nette annoncée', v.toFixed(2).replace('.', ',') + ' €', mNette.index);
    }
  }

  // --- Salaire de référence ----------------------------------------------
  let salaireReference: number | undefined;
  const mSr = t.match(/salaire de reference de\s+([\d\s.,]+)\s*euros?/i);
  if (mSr) {
    const v = montantFrancais(mSr[1]);
    if (v !== null) {
      salaireReference = v;
      ajouter('sr', 'Salaire de référence', v.toFixed(2).replace('.', ',') + ' €', mSr.index);
    }
  }

  // --- Heures travaillées ------------------------------------------------
  let heures: number | undefined;
  const mH = t.match(/nombre d'heures travaillees de\s+(\d+)/i) ?? t.match(/(\d+)\s*heures? travaillees/i);
  if (mH) {
    heures = Number(mH[1]);
    ajouter('heures', 'Heures travaillées', String(heures) + ' h', mH.index);
  }

  // --- Date d'indemnisation ----------------------------------------------
  let dateIndem: string | undefined;
  const mIndem = t.match(
    /indemnisable\s+a\s+partir\s+du\s+(\d{1,2}\s+[a-z]{3,10}\s+\d{4}|\d{1,2}[/.]\d{1,2}[/.]\d{4})/i
  );
  if (mIndem) {
    const d = dateFrancaise(mIndem[1]);
    if (d) {
      dateIndem = d;
      ajouter('dateIndem', 'Indemnisable à partir du', d, mIndem.index);
    }
  }

  // --- Date anniversaire -------------------------------------------------
  let dateAnniversaire: string | undefined;
  const mAnniv = t.match(
    /date anniversaire[^0-9]{0,40}?(\d{1,2}\s+[a-z]{3,10}\s+\d{4}|\d{1,2}[/.]\d{1,2}[/.]\d{4})/i
  );
  if (mAnniv) {
    const d = dateFrancaise(mAnniv[1]);
    if (d) {
      dateAnniversaire = d;
      ajouter('dateAnniversaire', 'Date anniversaire', d, mAnniv.index);
    }
  }

  // --- Fin du contrat d'ouverture ---------------------------------------
  let dateFinContrat: string | undefined;
  const mFin = t.match(
    /contrat de travail du\s+(\d{1,2}\s+[a-z]{3,10}\s+\d{4}|\d{1,2}[/.]\d{1,2}[/.]\d{4})/i
  );
  if (mFin) {
    const d = dateFrancaise(mFin[1]);
    if (d) {
      dateFinContrat = d;
      ajouter('dateFinContrat', 'Fin du contrat qui a ouvert le droit', d, mFin.index);
    }
  }

  // --- Période d'ouverture ------------------------------------------------
  let debutPeriodeOuverture: string | undefined;
  let finPeriodeOuverture: string | undefined;
  const mPeriode = t.match(
    /periode du\s+(\d{1,2}\s+[a-z]{3,10}\s+\d{4})\s+au\s+(\d{1,2}\s+[a-z]{3,10}\s+\d{4})/i
  );
  if (mPeriode) {
    const d1 = dateFrancaise(mPeriode[1]);
    const d2 = dateFrancaise(mPeriode[2]);
    if (d1) debutPeriodeOuverture = d1;
    if (d2) finPeriodeOuverture = d2;
    if (d1 && d2) {
      ajouter('periode', 'Période qui a ouvert le droit', d1 + ' au ' + d2, mPeriode.index);
    }
  }

  // --- Jours de travail effectifs ----------------------------------------
  let joursTravailles: number | undefined;
  const mJoursT = t.match(/a partir des\s+(\d+)\s*jours? travailles/i);
  if (mJoursT) {
    joursTravailles = Number(mJoursT[1]);
    ajouter('joursTravailles', 'Jours travaillés (AEM)', String(joursTravailles) + ' j', mJoursT.index);
  }

  // --- Franchises ---------------------------------------------------------
  let franchiseCP: FranchiseLue | undefined;
  const mFcp = /(\d+)\s*jours? de franchise conges payes/i;
  const fcp = lireFranchise(t, mFcp);
  if (fcp) {
    franchiseCP = fcp;
    ajouter(
      'franchiseCP',
      'Franchise congés payés',
      fcp.total + ' j' + (fcp.parMois ? ' (' + fcp.parMois + ' j/mois)' : ''),
      t.search(mFcp)
    );
  }

  let franchiseSalaires: FranchiseLue | undefined;
  const mFsal = /(\d+)\s*jours? de franchise (?:pour les )?salaires?/i;
  const fsal = lireFranchise(t, mFsal);
  if (fsal) {
    franchiseSalaires = fsal;
    ajouter(
      'franchiseSalaires',
      'Franchise salaires',
      fsal.total + ' j' + (fsal.parMois ? ' (' + fsal.parMois + ' j/mois)' : ''),
      t.search(mFsal)
    );
  }

  // --- Délai d'attente -----------------------------------------------------
  let delaiAttenteJours: number | undefined;
  const mDelai = t.match(/delai d'attente de\s+(\d+)\s*jours?/i);
  if (mDelai) {
    delaiAttenteJours = Number(mDelai[1]);
    ajouter('delaiAttente', "Délai d'attente", String(delaiAttenteJours) + ' j', mDelai.index);
  }

  // --- Date du courrier et références -------------------------------------
  let dateCourrier: string | undefined;
  const mCourrier = t.match(/,\s*le\s+(\d{1,2}\s+[a-z]{3,10}\s+\d{4})/i);
  if (mCourrier) {
    const d = dateFrancaise(mCourrier[1]);
    if (d) dateCourrier = d;
  }

  let numeroFranceTravail: string | undefined;
  const mNum = t.match(/numero france travail\s+(\d+)/i);
  if (mNum) numeroFranceTravail = mNum[1];

  const readmission = /readmission/i.test(t);

  // --- AJ brute recalculée ------------------------------------------------
  let ajBruteCalculee: number | undefined;
  let ajNetteAttendue: number | undefined;
  if (salaireReference !== undefined && heures !== undefined && heures > 0) {
    ajBruteCalculee = calculAJ(annexe, salaireReference, heures).aj;
    ajNetteAttendue = netAttenduPourBrut(annexe, salaireReference, heures, tauxCSG / 100);
    if (ajBruteCalculee > 0) {
      ajouter(
        'ajBrute',
        'AJ brute (recalculée)',
        ajBruteCalculee.toFixed(2).replace('.', ',') + ' €',
        mSr ? mSr.index : 0
      );
    }
  }

  // --- Ce qui manque -------------------------------------------------------
  if (dateIndem === undefined) manquants.push("Date à partir de laquelle vous êtes indemnisable");
  if (dateFinContrat === undefined) manquants.push('Fin du contrat qui a ouvert le droit');
  if (salaireReference === undefined) manquants.push('Salaire de référence');
  if (heures === undefined) manquants.push("Nombre d'heures travaillées");
  if (franchiseCP === undefined) manquants.push('Franchise congés payés');
  if (franchiseSalaires === undefined) manquants.push('Franchise salaires');
  if (delaiAttenteJours === undefined) manquants.push("Délai d'attente");

  if (champs.length === 0) {
    avertissements.push("Aucun champ reconnu : ce texte ne ressemble pas à une notification d'admission.");
  }
  if (ajNetteAnnoncee !== undefined && ajNetteAttendue !== undefined && ajNetteAttendue > 0) {
    const ecart = Math.abs(ajNetteAnnoncee - ajNetteAttendue);
    if (ecart > 0.6) {
      avertissements.push(
        'Le net annoncé (' +
          ajNetteAnnoncee.toFixed(2).replace('.', ',') +
          ' €) ne correspond pas au net recalculé (' +
          ajNetteAttendue.toFixed(2).replace('.', ',') +
          " €). Vérifiez l'annexe choisie et le taux de CSG (6,2 % ou 3,8 %)."
      );
    }
  }
  if (dateAnniversaire !== undefined && dateFinContrat !== undefined) {
    const attendu = dateAnniversaireDepuis(dateFinContrat);
    if (attendu !== dateAnniversaire) {
      avertissements.push(
        'La date anniversaire annoncée (' +
          dateAnniversaire +
        ") diffère de celle calculée sur la fin du contrat d'ouverture (" +
          attendu +
          ').'
      );
    }
  }
  if (dateIndem !== undefined && dateFinContrat !== undefined && dateIndem <= dateFinContrat) {
    avertissements.push(
      "La date d'indemnisation est antérieure ou égale à la fin du contrat d'ouverture."
    );
  }

  return {
    champs: champs,
    manquants: manquants,
    avertissements: avertissements,
    dateIndem: dateIndem,
    dateFinContrat: dateFinContrat,
    dateAnniversaire: dateAnniversaire,
    debutPeriodeOuverture: debutPeriodeOuverture,
    finPeriodeOuverture: finPeriodeOuverture,
    salaireReference: salaireReference,
    heures: heures,
    joursTravailles: joursTravailles,
    ajNetteAnnoncee: ajNetteAnnoncee,
    ajBruteCalculee: ajBruteCalculee,
    ajNetteAttendue: ajNetteAttendue,
    franchiseCP: franchiseCP,
    franchiseSalaires: franchiseSalaires,
    delaiAttenteJours: delaiAttenteJours,
    readmission: readmission,
    dateCourrier: dateCourrier,
    numeroFranceTravail: numeroFranceTravail,
  };
}
/** Les champs du droit que l'import peut ecrire. */
export interface DonneesDroit {
  dateIndem: string;
  dateFinContrat: string;
  ajBruteNotifiee: string;
  franchiseConges: string;
  joursConges: string;
  franchiseSalaires: string;
  joursSalaires: string;
  franchisesAuto: boolean;
  delaiAttente: boolean;
}

/** Un champ que l'import va ecrire, avec sa valeur actuelle. */
export interface ChampRempli {
  /** Nom du champ dans l'application. */
  cle:
    | 'dateIndem'
    | 'dateFinContrat'
    | 'ajBruteNotifiee'
    | 'franchiseConges'
    | 'joursConges'
    | 'franchiseSalaires'
    | 'joursSalaires'
    | 'franchisesAuto'
    | 'delaiAttente';
  /** Libelle affiche. */
  libelle: string;
  /** Valeur actuelle dans l'application (« — » si le champ est vide). */
  avant: string;
  /** Valeur lue dans le courrier. */
  apres: string;
}

/**
 * Ce que l'import va ecrire dans les parametres du droit.
 *
 * Les valeurs lues dans le courrier **remplacent** les valeurs actuelles.
 * Un champ que le courrier ne mentionne pas n'est pas touche : il n'y a pas
 * de valeur devinee.
 */
export function champsARemplir(r: RapportNotification, d: DonneesDroit): ChampRempli[] {
  const champs: ChampRempli[] = [];
  const avant = (v: string) => (v === '' ? '—' : v);

  if (r.dateIndem) {
    champs.push({ cle: 'dateIndem', libelle: 'Indemnisable à partir du', avant: avant(d.dateIndem), apres: r.dateIndem });
  }
  if (r.dateFinContrat) {
    champs.push({
      cle: 'dateFinContrat',
      libelle: 'Fin du contrat qui a ouvert le droit',
      avant: avant(d.dateFinContrat),
      apres: r.dateFinContrat,
    });
  }
  if (r.ajBruteCalculee !== undefined && r.ajBruteCalculee > 0) {
    champs.push({
      cle: 'ajBruteNotifiee',
      libelle: 'AJ brute de la notification',
      avant: avant(d.ajBruteNotifiee),
      apres: r.ajBruteCalculee.toFixed(2),
    });
  }
  if (r.franchiseCP) {
    champs.push({
      cle: 'franchisesAuto',
      libelle: 'Franchises',
      avant: d.franchisesAuto ? 'calculées' : 'notification',
      apres: 'notification',
    });
    champs.push({
      cle: 'franchiseConges',
      libelle: 'Franchise congés payés',
      avant: avant(d.franchiseConges),
      apres: String(r.franchiseCP.total),
    });
    if (r.franchiseCP.parMois !== undefined) {
      champs.push({
        cle: 'joursConges',
        libelle: 'Franchise congés payés, par mois',
        avant: avant(d.joursConges),
        apres: String(r.franchiseCP.parMois),
      });
    }
  }
  if (r.franchiseSalaires) {
    champs.push({
      cle: 'franchiseSalaires',
      libelle: 'Franchise salaires',
      avant: avant(d.franchiseSalaires),
      apres: String(r.franchiseSalaires.total),
    });
    if (r.franchiseSalaires.parMois !== undefined) {
      champs.push({
        cle: 'joursSalaires',
        libelle: 'Franchise salaires, par mois',
        avant: avant(d.joursSalaires),
        apres: String(r.franchiseSalaires.parMois),
      });
    }
  }
  if (r.delaiAttenteJours !== undefined) {
    champs.push({
      cle: 'delaiAttente',
      libelle: "Délai d'attente",
      avant: d.delaiAttente ? 'oui' : 'non',
      apres: r.delaiAttenteJours > 0 ? 'oui' : 'non',
    });
  }
  return champs;
}
