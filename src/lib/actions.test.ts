import { describe, it, expect } from 'vitest';
import {
  actionsEcheances,
  actionsEnAttente,
  actionDepuisSource,
  actionId,
  defaultNotifications,
  libelleEcheance,
  reconcilier,
  sourceDepuisEcheance,
  sourceDepuisRecommandation,
  sourcesAutomatiques,
  statsActions,
  type ActionItem,
} from './actions';
import type { Recommandation } from './reexamen';
import type { Echeance } from './echeances';

const AUJ = '2026-11-29';

const tache = (over: Partial<ActionItem> = {}): ActionItem => ({
  id: 'a1',
  titre: 'Tâche',
  type: 'autre',
  fait: false,
  creeLe: AUJ,
  ...over,
});

describe('actions à faire', () => {
  it('crée une action depuis une source, avec une clé stable', () => {
    const a = actionDepuisSource({ cle: 'reco:seuil', titre: 'Signer 12 h', type: 'reconstitution', date: '2027-06-30' }, AUJ);
    expect(a.id).toBe(actionId('reco:seuil'));
    expect(a.source).toBe('reco:seuil');
    expect(a.fait).toBe(false);
    expect(a.creeLe).toBe(AUJ);
  });

  it('réconcilie : ajoute les actions générées manquantes, sans doublon', () => {
    const existante = actionDepuisSource({ cle: 'reco:seuil', titre: 'Signer 12 h', type: 'reconstitution' }, AUJ);
    const nouvelle = actionDepuisSource({ cle: 'reco:report', titre: 'Déclarer', type: 'declaration' }, AUJ);
    const fusion = reconcilier([existante], [existante, nouvelle]);
    expect(fusion).toHaveLength(2);
    expect(fusion.filter((a) => a.source === 'reco:seuil')).toHaveLength(1);
  });

  it('réconcilie : une action générée disparue est retirée, sauf si elle a été traitée', () => {
    const traitee = { ...tache({ id: 'a:x', source: 'reco:seuil', fait: true }) };
    const enAttente = { ...tache({ id: 'a:y', source: 'reco:sortie' }) };
    const manuelle = tache({ id: 'a:z' });
    const fusion = reconcilier([traitee, enAttente, manuelle], []);
    expect(fusion.map((a) => a.id)).toEqual(['a:x', 'a:z']);
  });

  it('ne touche jamais aux actions écrites à la main', () => {
    const manuelle = tache({ id: 'a:m', titre: 'Appeler leecas' });
    const fusion = reconcilier([manuelle], []);
    expect(fusion).toHaveLength(1);
    expect(fusion[0].titre).toBe('Appeler leecas');
  });

  it('trie par urgence : date la plus proche d’abord, puis par type', () => {
    const liste = [
      tache({ id: '1', type: 'autre' }),
      tache({ id: '2', type: 'declaration', date: '2026-12-20' }),
      tache({ id: '3', type: 'reconstitution', date: '2026-12-01' }),
    ];
    expect(actionsEnAttente(liste).map((a) => a.id)).toEqual(['3', '2', '1']);
  });

  it('isole les actions qui échéance dans le délai', () => {
    const liste = [
      tache({ id: 'proche', date: '2026-12-10' }),
      tache({ id: 'loin', date: '2027-06-01' }),
      tache({ id: 'sans-date' }),
    ];
    expect(actionsEcheances(liste, AUJ, 15).map((a) => a.id)).toEqual(['proche']);
  });

  it('annonce l’échéance en clair', () => {
    expect(libelleEcheance(tache({ date: AUJ }), AUJ)).toBe("aujourd'hui");
    expect(libelleEcheance(tache({ date: '2026-11-30' }), AUJ)).toBe('demain');
    expect(libelleEcheance(tache({ date: '2026-12-10' }), AUJ)).toBe('dans 11 jours');
    expect(libelleEcheance(tache({ date: '2026-11-24' }), AUJ)).toBe('en retard de 5 jours');
    expect(libelleEcheance(tache({}), AUJ)).toBe('sans date');
  });

  it('compte les actions faites, à faire et en retard', () => {
    const liste = [
      tache({ id: '1', fait: true }),
      tache({ id: '2', date: '2026-11-20' }),
      tache({ id: '3', date: '2026-12-20' }),
    ];
    const s = statsActions(liste, AUJ);
    expect(s.total).toBe(3);
    expect(s.faites).toBe(1);
    expect(s.aFaire).toBe(2);
    expect(s.enRetard).toBe(1);
  });

  it('traduit une recommandation en action de bon type', () => {
    const reco: Recommandation = {
      id: 'seuil',
      priorite: 'critique',
      titre: 'Les 507 h ne seraient plus atteintes',
      detail: 'il manquerait 12 h',
      action: 'Signer 12 h avant fin juin 2027',
      date: '2027-06-30',
    };
    const s = sourceDepuisRecommandation(reco);
    expect(s.type).toBe('reconstitution');
    expect(s.cle).toBe('reco:seuil');
    expect(s.date).toBe('2027-06-30');
  });

  it('traduit les échéances en actions de bon type', () => {
    const e: Echeance = { id: 'e1', date: '2026-12-05', titre: 'Actualisation', detail: '', type: 'france-travail' };
    expect(sourceDepuisEcheance(e).type).toBe('declaration');
    expect(sourceDepuisEcheance({ ...e, type: 'droit' }).type).toBe('reconstitution');
    expect(sourceDepuisEcheance({ ...e, type: 'audiens' }).type).toBe('cesu');
  });

  it('déduplique les sources automatiques et respecte l’horizon', () => {
    const recos: Recommandation[] = [
      { id: 'seuil', priorite: 'critique', titre: 'A', detail: '' },
      { id: 'seuil', priorite: 'critique', titre: 'A', detail: '' },
    ];
    const echeances: Echeance[] = [
      { id: 'e1', date: '2026-12-05', titre: 'B', detail: '', type: 'france-travail' },
      { id: 'e2', date: '2029-01-01', titre: 'Trop loin', detail: '', type: 'droit' },
    ];
    const sources = sourcesAutomatiques(recos, echeances, AUJ, 90);
    expect(sources.map((s) => s.cle)).toEqual(['reco:seuil', 'echeance:e1:2026-12-05']);
  });

  it('les notifications par défaut sont sages', () => {
    expect(defaultNotifications.active).toBe(false);
    expect(defaultNotifications.joursAvant).toBe(15);
  });
});
