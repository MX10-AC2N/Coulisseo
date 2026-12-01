import { describe, it, expect } from 'vitest';
import { comparerScenarios, nomHypothese, type HypotheseEtiquette } from './comparaison';
import type { Hypothese } from './reexamen';
import type { Contrat } from './calculs';

const c = (date: string, nombre: number, brut: number, dateFin?: string): Contrat => ({
  id: `${date}-${nombre}`,
  date,
  dateFin,
  employeur: 'E',
  type: 'Heures',
  nombre,
  brut,
});

/** Contrats postérieurs au contrat d'ouverture : ils comptent pour le droit suivant. */
const contratsApres: Contrat[] = [
  c('2026-01-10', 200, 6000, '2026-01-20'),
  c('2026-03-10', 200, 6000, '2026-03-20'),
  c('2026-05-01', 200, 6000, '2026-05-10'),
];

const h = (id: string, nombre: number, brut: number): Hypothese => ({
  id,
  nom: '',
  date: '2026-07-01',
  dateFin: '2026-07-20',
  employeur: 'E',
  type: 'Heures',
  nombre,
  brut,
});

const options = {
  annexe: 'A8' as const,
  debut: '2026-01-01',
  mois: 18,
  heuresApres: '2025-12-31',
  plus50ans: false,
  dateAnniversaire: '2027-05-10',
  reference: {
    aj: 0, // recalculé par le comparateur : le test porte sur les écarts
    nht: 600,
    sr: 0,
    eligible: true,
    dateExamen: '2027-05-11',
    dateAnniversaire: '2027-05-10',
  },
};

describe('comparateur de scénarios', () => {
  it('la colonne de référence est présente et vaut un écart nul', () => {
    const scenarios = comparerScenarios(contratsApres, [{ cle: 'A', hypothese: h('A', 100, 3000) }], options);
    const ref = scenarios.find((s) => s.cle === 'reference');
    expect(ref).toBeDefined();
    expect(ref!.deltaAj).toBeCloseTo(0, 6);
    expect(ref!.gain12Mois).toBeCloseTo(0, 6);
  });

  it('une hypothèse vide ne crée pas de colonne', () => {
    const scenarios = comparerScenarios(contratsApres, [{ cle: 'A', hypothese: h('A', 0, 0) }], options);
    expect(scenarios.map((s) => s.cle)).toEqual(['reference']);
  });

  it('les écarts sont mesurés par rapport à la colonne de référence, pas à l’AJ actuelle', () => {
    // L'AJ de référence du moteur est volontairement fausse (0) : si le
    // comparateur ne rebascule pas les écarts, le test échoue.
    const scenarios = comparerScenarios(contratsApres, [{ cle: 'A', hypothese: h('A', 100, 3000) }], options);
    const ref = scenarios.find((s) => s.cle === 'reference')!;
    const a = scenarios.find((s) => s.cle === 'A')!;
    expect(a.deltaAj).toBeCloseTo(a.aj - ref.aj, 6);
    expect(a.gain12Mois).toBeCloseTo(a.deltaAj * 12, 6);
  });

  it('ajouter des heures augmente l’AJ et le gain', () => {
    const scenarios = comparerScenarios(contratsApres, [{ cle: 'A', hypothese: h('A', 100, 3000) }], options);
    const ref = scenarios.find((s) => s.cle === 'reference')!;
    const a = scenarios.find((s) => s.cle === 'A')!;
    expect(a.aj).toBeGreaterThan(ref.aj);
    expect(a.deltaAj).toBeGreaterThan(0);
    expect(a.gain12Mois).toBeGreaterThan(0);
  });

  it('le cumul A+B est supérieur à chaque hypothèse seule', () => {
    const hyps: HypotheseEtiquette[] = [
      { cle: 'A', hypothese: h('A', 100, 3000) },
      { cle: 'B', hypothese: h('B', 100, 3000) },
    ];
    const scenarios = comparerScenarios(contratsApres, hyps, options);
    const a = scenarios.find((s) => s.cle === 'A')!;
    const b = scenarios.find((s) => s.cle === 'B')!;
    const ab = scenarios.find((s) => s.cle === 'AB')!;
    expect(ab.aj).toBeGreaterThan(a.aj);
    expect(ab.aj).toBeGreaterThan(b.aj);
  });

  it('chaque scénario porte une courbe mensuelle', () => {
    const scenarios = comparerScenarios(contratsApres, [{ cle: 'A', hypothese: h('A', 100, 3000) }], options);
    for (const s of scenarios) {
      expect(s.courbe.length).toBeGreaterThan(1);
      expect(s.courbe[0]).toHaveProperty('aj');
    }
  });

  it('le libellé d’une hypothèse retombe sur son nom, sinon sur son volume', () => {
    expect(nomHypothese({ ...h('A', 12, 0), nom: 'CDD de mars' })).toBe('CDD de mars');
    expect(nomHypothese({ ...h('A', 12, 0), type: 'Cachet' })).toBe('12 cachet(s)');
    expect(nomHypothese({ ...h('A', 12, 0) })).toBe('12 h');
  });
});
