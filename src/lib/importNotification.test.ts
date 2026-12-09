import { describe, it, expect } from 'vitest';
import { analyserNotification, dateFrancaise, montantFrancais } from './importNotification';

/**
 * Extrait de notification d'admission ARE (annexe 8), anonymisé :
 * même formulation, mêmes montants que l'exemple réel.
 */
const COURRIER = `
              Références à rappeler
              numéro identifiant  7582838R

              Objet : Ouverture de droit à l'allocation d'Aide au Retour à l'Emploi
                      (A conserver sans limite de durée)

              ANNECY, le 15 novembre 2026

              Monsieur DUPONT,

              A la suite de votre fin d'indemnisation, nous vous informons que vous bénéficiez d'une réadmission au titre
              de l'allocation d'aide au retour à l'emploi.

              Vos droits
                       Le montant de votre allocation journalière nette est de 53,26 euros avant application éventuelle du
                       prélèvement à la source de l'impôt sur le revenu mis en place à compter du 1er janvier 2019.
                       Vous êtes indemnisable à partir du 04 octobre 2026. Votre actualisation mensuelle permettra votre
                       paiement.
                       Vos droits sont ouverts sur la base de la fin de votre contrat de travail du 02 octobre 2026 ayant
                       permis l'ouverture de vos droits jusqu'à votre date anniversaire, soit le : 02 octobre 2027 inclus.

              Le calcul de vos droits
                       Votre allocation a été calculée sur la base d'un salaire de référence de 11179,22 euros et d'un
                       nombre d'heures travaillées de 710.

              Votre indemnisation tiendra compte de :
                       9 jours de franchise congés payés calculés à partir des 93 jours travaillés dans la période du
                       04 octobre 2025 au 02 octobre 2026. Cette franchise sera appliquée à raison de 2 jours par
                       mois sous réserve que vous soyez indemnisable.
`;

describe('lecture d une notification', () => {
  it('lit les montants du courrier', () => {
    const r = analyserNotification(COURRIER);
    expect(r.ajNetteAnnoncee).toBe(53.26);
    expect(r.salaireReference).toBe(11179.22);
    expect(r.heures).toBe(710);
  });

  it('lit les dates du droit', () => {
    const r = analyserNotification(COURRIER);
    expect(r.dateIndem).toBe('2026-10-04');
    expect(r.dateFinContrat).toBe('2026-10-02');
    expect(r.dateAnniversaire).toBe('2027-10-02');
    expect(r.debutPeriodeOuverture).toBe('2025-10-04');
    expect(r.finPeriodeOuverture).toBe('2026-10-02');
    expect(r.readmission).toBe(true);
    expect(r.dateCourrier).toBe('2026-11-15');
  });

  it('lit la franchise congés payés et les jours de travail', () => {
    const r = analyserNotification(COURRIER);
    expect(r.franchiseCP).toEqual({ total: 9, parMois: 2 });
    expect(r.joursTravailles).toBe(93);
    expect(r.franchiseSalaires).toBeUndefined();
  });

  it('recalcule l AJ brute à partir du SR et des heures du courrier', () => {
    const r = analyserNotification(COURRIER, 'A8', 6.2);
    expect(r.ajBruteCalculee).toBeCloseTo(54.43, 2);
    // le net annoncé par France Travail se retrouve : le courrier est cohérent
    expect(r.ajNetteAttendue).toBeCloseTo(53.26, 2);
    expect(r.avertissements.filter((a) => a.includes('ne correspond pas'))).toHaveLength(0);
    expect(r.avertissements.filter((a) => a.includes('anniversaire'))).toHaveLength(0);
  });

  it('signale les champs que le courrier ne donne pas', () => {
    const r = analyserNotification(COURRIER);
    expect(r.manquants).toContain("Délai d'attente");
    expect(r.manquants).toContain('Franchise salaires');
  });

  it('lit un texte dont les accents ont été perdus', () => {
    const sansAccent = COURRIER
      .replace(/é/g, 'e')
      .replace(/è/g, 'e')
      .replace(/à/g, 'a')
      .replace(/ê/g, 'e');
    const r = analyserNotification(sansAccent);
    expect(r.ajNetteAnnoncee).toBe(53.26);
    expect(r.dateIndem).toBe('2026-10-04');
    expect(r.franchiseCP).toEqual({ total: 9, parMois: 2 });
  });

  it('ne trouve rien dans un texte étrange', () => {
    const r = analyserNotification('bonjour, voici mon relevé');
    expect(r.champs).toHaveLength(0);
    expect(r.avertissements[0]).toContain('Aucun champ reconnu');
  });
});

describe('helpers', () => {
  it('lit les dates françaises', () => {
    expect(dateFrancaise('04 octobre 2026')).toBe('2026-10-04');
    expect(dateFrancaise('02/10/2026')).toBe('2026-10-02');
    expect(dateFrancaise('2026-10-04')).toBe('2026-10-04');
    expect(dateFrancaise('nimporte quoi')).toBeNull();
  });

  it('lit les montants', () => {
    expect(montantFrancais('53,26')).toBe(53.26);
    expect(montantFrancais('11 179,22')).toBe(11179.22);
    expect(montantFrancais('aucun')).toBeNull();
  });
});
