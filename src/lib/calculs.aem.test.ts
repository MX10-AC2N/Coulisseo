import { describe, it, expect } from 'vitest';
import { affiliation, franchiseCP, type Contrat } from './calculs';

/**
 * Jours de travail effectifs (guide p. 13).
 *
 * Pour la franchise congés payés, le guide retient les « jours de travail
 * effectifs indiqués sur l'AEM », et non un nombre de jours déduit des
 * heures. Un intermittent qui travaille 3 h par jour pendant 20 jours
 * compte 20 jours pour la franchise, pas 7,5.
 */

const c = (id: string, date: string, fin: string, nombre: number, brut: number, jours?: number): Contrat => ({
  id,
  date,
  dateFin: fin,
  employeur: 'E',
  type: 'Heures',
  nombre,
  brut,
  joursTravaille: jours,
});

describe('jours de travail effectifs (AEM)', () => {
  const contrats = [
    c('a', '2026-09-01', '2026-09-30', 60, 1500, 20),
    c('b', '2026-10-02', '2026-10-30', 60, 1500, 20),
  ];

  it('sont comptés dans l’affiliation quand ils sont saisis', () => {
    const aff = affiliation(contrats, 'A8', '2026-10-30');
    expect(aff.joursTravailAEM).toBe(40);
    // les jours déduits des heures restent disponibles pour le seuil
    expect(aff.joursTravail).toBeCloseTo((60 + 60) / 8, 6);
  });

  it('valent zéro quand ils ne sont pas saisis', () => {
    const aff = affiliation(
      [c('a', '2026-09-01', '2026-09-30', 60, 1500), c('b', '2026-10-02', '2026-10-30', 60, 1500)],
      'A8',
      '2026-10-30'
    );
    expect(aff.joursTravailAEM).toBe(0);
  });

  it('changent la franchise congés payés', () => {
    // 40 jours de l’AEM → ⌊40 × 2,5 / 24⌋ = 4 jours de franchise
    expect(franchiseCP(40).total).toBe(4);
    // 15 jours déduits des heures → ⌊15 × 2,5 / 24⌋ = 1 jour
    expect(franchiseCP(15).total).toBe(1);
    // 9 jours déduits des heures → aucune franchise
    expect(franchiseCP(9).total).toBe(0);
  });

  it('sont proratisés mois par mois, comme les heures', () => {
    // contrat du 15 août au 15 septembre : 32 jours, répartis sur deux mois
    const aout = c('a', '2026-08-15', '2026-09-15', 60, 1500, 32);
    const surLesDeux = affiliation([aout], 'A8', '2026-09-30');
    expect(surLesDeux.joursTravailAEM).toBeCloseTo(32, 6);

    // période qui s’arrête au 31 août : seule la part d’août est retenue
    const jusqueAout = affiliation([aout], 'A8', '2026-08-31');
    expect(jusqueAout.joursTravailAEM).toBeCloseTo(17, 6);
  });
});