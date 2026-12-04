import { describe, expect, it } from 'vitest';
import { confusionNet, netAttenduPourBrut, praIncomplet } from './notification';
import type { Contrat } from './calculs';

const contrat = (date: string): Contrat => ({
  id: date,
  date,
  type: 'Heures',
  nombre: 60,
  brut: 1200,
  employeur: 'E',
});

describe('notification France Travail', () => {
  it('calcule le net attendu sur la periode qui a ouvert le droit', () => {
    // notification reelle : 710 h, SR 11 179,22 EUR -> brut 54,43 EUR, net 53,26 EUR
    const net = netAttenduPourBrut('A8', 11179.22, 710);
    expect(net).toBeGreaterThan(53.2);
    expect(net).toBeLessThan(53.3);
  });

  it('signale le montant net saisi a la place du brut', () => {
    // notification reelle : net 53,26 EUR, brut calcule 54,43 EUR
    expect(confusionNet(53.26, 54.43, 53.26)).toBe(true);
    // le brut saisi ne doit pas etre signale
    expect(confusionNet(54.43, 54.43, 53.26)).toBe(false);
    // un autre montant n'est pas concerne
    expect(confusionNet(60, 54.43, 53.26)).toBe(false);
    // rien de saisi : rien a signaler
    expect(confusionNet(0, 54.43, 53.26)).toBe(false);
  });

  it('signale une periode de reference d ouverture incomplete', () => {
    const periode = { debut: '2025-10-03', fin: '2026-10-02' };
    // aucun contrat saisi avant le debut de la periode
    expect(praIncomplet([contrat('2026-11-02')], periode)).toBe(true);
    // un contrat saisi peu apres le debut : la periode peut etre complete
    expect(praIncomplet([contrat('2025-10-06'), contrat('2026-11-02')], periode)).toBe(false);
    // un trimestre sans aucun contrat saisi : la periode est incomplete
    expect(praIncomplet([contrat('2026-01-05')], periode)).toBe(true);
    // pas de periode d'ouverture connue
    expect(praIncomplet([contrat('2026-11-02')], null)).toBe(false);
    expect(praIncomplet([], periode)).toBe(false);
  });
});
