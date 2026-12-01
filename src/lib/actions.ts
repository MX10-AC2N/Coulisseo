import type { Recommandation } from './reexamen';
import type { Echeance } from './echeances';

/**
 * Actions à faire — le « pense-bête » de Coulisseo.
 *
 * Une action est une tâche simple : un titre, une date cible, un état fait / à
 * faire. Certaines sont écrites à la main, d'autres sont **générées** par le
 * moteur (recommandations du réexamen, échéances de France Travail, congés
 * spectacles). Les actions générées portent une clé `source` stable : elles
 * apparaissent et disparaissent avec la situation, sans jamais créer de
 * doublon.
 */

export type TypeAction = 'reconstitution' | 'declaration' | 'cesu' | 'contrat' | 'reunion' | 'autre';

export interface ActionItem {
  id: string;
  titre: string;
  detail?: string;
  /** Date cible au format AAAA-MM-JJ. */
  date?: string;
  type: TypeAction;
  fait: boolean;
  /** Date de réalisation (AAAA-MM-JJ). */
  faitLe?: string;
  /** Date de création (AAAA-MM-JJ). */
  creeLe: string;
  /** Clé de la source automatique : `reco:<id>`, `echeance:<id>`, `auto:<cle>`. */
  source?: string;
}

export interface NotificationsData {
  /** Rappels navigateur activés. */
  active: boolean;
  /** Heure du rappel quotidien (HH:MM). */
  heure: string;
  /** Nombre de jours avant l'échéance pour déclencher un rappel. */
  joursAvant: number;
}

export const TYPES_ACTION: { id: TypeAction; libelle: string }[] = [
  { id: 'reconstitution', libelle: 'Droit' },
  { id: 'declaration', libelle: 'Déclaration' },
  { id: 'cesu', libelle: 'CESU' },
  { id: 'contrat', libelle: 'Contrat' },
  { id: 'reunion', libelle: 'Rendez-vous' },
  { id: 'autre', libelle: 'Autre' },
];

export const defaultNotifications: NotificationsData = {
  active: false,
  heure: '09:00',
  joursAvant: 15,
};

/** Source automatique à partir de laquelle on fabrique une action. */
export interface SourceAction {
  /** Clé stable (ex. `reco:seuil`). */
  cle: string;
  titre: string;
  detail?: string;
  date?: string;
  type: TypeAction;
  /** Une action générée déjà faite disparaît-elle quand la source disparaît ? */
  jetable?: boolean;
}

export const actionId = (source: string): string => `a:${source}`;

export function actionDepuisSource(source: SourceAction, aujourdHui: string): ActionItem {
  return {
    id: actionId(source.cle),
    titre: source.titre,
    detail: source.detail,
    date: source.date,
    type: source.type,
    fait: false,
    creeLe: aujourdHui,
    source: source.cle,
  };
}

/**
 * Fusionne les actions générées avec celles de l'utilisateur.
 *
 * - une action générée absente est ajoutée ;
 * - une action générée dont la source a disparu est retirée **sauf si elle a
 *   été cochée** (l'utilisateur l'a traitée, on garde la trace) ;
 * - une action écrite à la main n'est jamais touchée.
 */
export function reconcilier(manuelles: ActionItem[], generees: ActionItem[]): ActionItem[] {
  const clesAuto = new Set(generees.map((a) => a.source).filter(Boolean) as string[]);
  const conservees = manuelles.filter((a) => {
    if (!a.source) return true;
    if (clesAuto.has(a.source)) return true;
    return a.fait; // source disparue mais action déjà traitée : on la garde
  });
  const dejaLa = new Set(conservees.map((a) => a.id));
  return [...conservees, ...generees.filter((a) => !dejaLa.has(a.id))];
}

/** Actions à faire, triées : les plus urgentes d'abord, puis par date, puis par priorité de type. */
export function actionsEnAttente(taches: ActionItem[]): ActionItem[] {
  const poids: Record<TypeAction, number> = {
    reconstitution: 0,
    declaration: 1,
    cesu: 2,
    contrat: 3,
    reunion: 4,
    autre: 5,
  };
  return taches
    .filter((t) => !t.fait)
    .sort((a, b) => {
      if (a.date && b.date && a.date !== b.date) return a.date < b.date ? -1 : 1;
      if (a.date && !b.date) return -1;
      if (!a.date && b.date) return 1;
      return poids[a.type] - poids[b.type];
    });
}

/** Actions dont l'échéance tombe dans les `jours` jours qui viennent, ou sont déjà dépassées. */
export function actionsEcheances(taches: ActionItem[], aujourdHui: string, jours = 15): ActionItem[] {
  const limite = addDays(parseISODate(aujourdHui), jours);
  return actionsEnAttente(taches).filter((t) => t.date && t.date <= toISO(limite));
}

/** Nombre de jours avant l'échéance (négatif si dépassée). */
export function joursAvant(tache: ActionItem, aujourdHui: string): number | null {
  if (!tache.date) return null;
  const cible = parseISODate(tache.date);
  const aj = parseISODate(aujourdHui);
  return Math.round((cible.getTime() - aj.getTime()) / 86400000);
}

/** Étiquette lisible d'une échéance : « dans 3 jours », « aujourd'hui », « en retard de 5 jours ». */
export function libelleEcheance(tache: ActionItem, aujourdHui: string): string {
  const j = joursAvant(tache, aujourdHui);
  if (j === null) return 'sans date';
  if (j === 0) return "aujourd'hui";
  if (j === 1) return 'demain';
  if (j === -1) return 'en retard de 1 jour';
  if (j < 0) return `en retard de ${-j} jours`;
  if (j <= 31) return `dans ${j} jours`;
  const mois = Math.round(j / 30);
  return mois <= 1 ? 'dans 1 mois' : `dans ${mois} mois`;
}

/** Statistiques de la liste : à faire, faites, en retard. */
export function statsActions(taches: ActionItem[], aujourdHui: string) {
  const faites = taches.filter((t) => t.fait).length;
  const enRetard = actionsEnAttente(taches).filter((t) => {
    const j = joursAvant(t, aujourdHui);
    return j !== null && j < 0;
  }).length;
  return { total: taches.length, faites, aFaire: taches.length - faites, enRetard };
}

// --- utilitaires de dates (locaux, pour ne pas dépendre du moteur de calcul) ---
function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1);
}
function toISO(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}


// ---------------------------------------------------------------------------
// Sources automatiques
// ---------------------------------------------------------------------------

/** Traduit une recommandation du réexamen en action à faire. */
export function sourceDepuisRecommandation(reco: Recommandation): SourceAction {
  const type: TypeAction = reco.id === 'seuil' || reco.id === 'seuil-actuel' || reco.id === 'fenetre' ? 'reconstitution' : 'contrat';
  return {
    cle: `reco:${reco.id}`,
    titre: reco.titre,
    detail: reco.action || reco.detail,
    date: reco.date,
    type,
  };
}

/** Traduit une échéance (actualisation, anniversaire, congés spectacles) en action. */
export function sourceDepuisEcheance(e: Echeance): SourceAction {
  const type: TypeAction =
    e.type === 'france-travail' ? 'declaration' : e.type === 'droit' ? 'reconstitution' : 'cesu';
  return {
    cle: `echeance:${e.id}:${e.date}`,
    titre: e.titre,
    detail: e.detail,
    date: e.date,
    type,
  };
}

/** Toutes les actions automatiques, dédupliquées par clé. */
export function sourcesAutomatiques(
  recos: Recommandation[],
  echeances: Echeance[],
  aujourdHui: string,
  horizonJours = 90
): SourceAction[] {
  const out: SourceAction[] = [];
  const vues = new Set<string>();
  for (const r of recos) {
    const s = sourceDepuisRecommandation(r);
    if (!vues.has(s.cle)) {
      vues.add(s.cle);
      out.push(s);
    }
  }
  const limite = toISO(addDays(parseISODate(aujourdHui), horizonJours));
  for (const e of echeances) {
    if (e.date && e.date > limite) continue;
    const s = sourceDepuisEcheance(e);
    if (!vues.has(s.cle)) {
      vues.add(s.cle);
      out.push(s);
    }
  }
  return out;
}
