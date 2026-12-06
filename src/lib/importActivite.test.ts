import { describe, it, expect } from 'vitest';
import { analyserActivite, parserBrut, parserDate, parserEmployeur, parserJoursTravaille, parserVolume } from './importActivite';

const RELEVE = `
Période d'activité — Mon Employeur
01/03/2026 - 15/03/2026 | Chez Théâtre ABC | 35 heures | brut 1 250,00 €
10/04/2026 - 20/04/2026 | Chez Production XYZ | 3 cachets | 600 €
2026-05-02 | Chez Atelier 12 | 12 h | brut 480 €
6 juin 2026 | Cours de clown | 8 heures | 300 €
01/07/2026 | Chez Théâtre ABC | 20 heures | 800 €
`;

describe('import d’une période d’activité', () => {
  it('lit les dates dans les formats français', () => {
    expect(parserDate('01/03/2026 - 15/03/2026')).toBe('2026-03-01');
    expect(parserDate('le 2026-05-02')).toBe('2026-05-02');
    expect(parserDate('6 juin 2026')).toBe('2026-06-06');
    expect(parserDate('pas une date')).toBeNull();
  });

  it('lit le volume et en déduit le type', () => {
    expect(parserVolume('35 heures')).toEqual({ nombre: 35, type: 'Heures' });
    expect(parserVolume('3 cachets')).toEqual({ nombre: 3, type: 'Cachet' });
    expect(parserVolume('volume : 12')).toEqual({ nombre: 12, type: 'Heures' });
    expect(parserVolume('rien')).toBeNull();
  });

  it('lit le brut', () => {
    expect(parserBrut('brut 1 250,00 €')).toBe(1250);
    expect(parserBrut('600 €')).toBe(600);
    expect(parserBrut('pas de montant')).toBe(0);
  });

  it('lit l’employeur après « chez »', () => {
    expect(parserEmployeur('01/03/2026 | Chez Théâtre ABC | 35 heures')).toBe('Théâtre ABC');
    expect(parserEmployeur('01/03/2026')).toBeNull();
  });

  it('extrait les cinq contrats du relevé', () => {
    const r = analyserActivite(RELEVE);
    expect(r.lignes).toHaveLength(5);
    expect(r.lignes[0]).toMatchObject({ date: '2026-03-01', employeur: 'Théâtre ABC', nombre: 35, type: 'Heures', brut: 1250 });
    expect(r.lignes[1]).toMatchObject({ date: '2026-04-10', type: 'Cachet', nombre: 3, brut: 600 });
    expect(r.lignes[2]).toMatchObject({ date: '2026-05-02', nombre: 12 });
    expect(r.lignes[3].type).toBe('Enseignement');
    expect(r.lignes[4]).toMatchObject({ date: '2026-07-01', nombre: 20 });
  });

  it('signale les lignes partielles sans les inventer', () => {
    const r = analyserActivite('01/03/2026 | 35 heures');
    expect(r.lignes).toHaveLength(1);
    expect(r.lignes[0].confiance).toBe('moyenne');
    expect(r.lignes[0].note).toContain('Employeur non trouvé');
    expect(r.lignes[0].brut).toBe(0);
    expect(r.avertissements.some((a) => a.includes('partielles'))).toBe(true);
  });

  it('avertit quand rien n’est reconnu', () => {
    const r = analyserActivite('bonjour, voici mon relevé');
    expect(r.lignes).toHaveLength(0);
    expect(r.avertissements[0]).toContain('Aucune ligne reconnue');
  });

  it('ignore les lignes sans date', () => {
    const r = analyserActivite('Période d’activité\n01/03/2026 | Chez X | 10 h | 100 €');
    expect(r.lignes).toHaveLength(1);
    expect(r.ignores.some((i) => i.includes('Période'))).toBe(true);
  });

  it('lit les jours de travail effectifs de l’AEM', () => {
    expect(parserJoursTravaille('20 jours travaillés')).toBe(20);
    expect(parserJoursTravaille('93 jours de travail effectif')).toBe(93);
    expect(parserJoursTravaille('jours AEM : 15')).toBe(15);
    expect(parserJoursTravaille('12 j')).toBe(12);
    // rien n’est deviné : sans nombre de jours, rien n’est lu
    expect(parserJoursTravaille('35 heures | brut 1 250,00 €')).toBeUndefined();
    // un mois n’est pas un nombre de jours
    expect(parserJoursTravaille('6 juin 2026 | 8 heures')).toBeUndefined();
  });

  it('propose les jours de l’AEM quand le relevé les porte', () => {
    const r = analyserActivite(
      '01/03/2026 - 15/03/2026 | Chez Théâtre ABC | 35 heures | 12 jours travaillés | brut 1 250,00 €'
    );
    expect(r.lignes[0].joursTravaille).toBe(12);
    expect(r.lignes[0].confiance).toBe('haute');

    // une ligne sans jours : le champ reste vide, l’application estimera
    const sans = analyserActivite('01/03/2026 | Chez Théâtre ABC | 35 heures | 1 250 €');
    expect(sans.lignes[0].joursTravaille).toBeUndefined();
  });
});