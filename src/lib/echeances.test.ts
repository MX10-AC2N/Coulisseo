import { describe, it, expect } from 'vitest';
import { versICS, type Echeance } from './echeances';

const echeance: Echeance = {
  id: 'e1',
  date: '2026-03-15',
  titre: 'Date anniversaire; du droit, à vérifier',
  detail: 'Ligne 1\nLigne 2, avec une virgule et un \\ antislash',
  type: 'droit',
};

describe('export calendrier .ics', () => {
  it('produit un calendrier valide', () => {
    const ics = versICS([echeance], new Date('2026-01-02T03:04:05Z'));
    expect(ics.startsWith('BEGIN:VCALENDAR')).toBe(true);
    expect(ics.endsWith('END:VCALENDAR')).toBe(true);
    expect(ics).toContain('PRODID:-//Coulisseo//FR');
    expect(ics.split('BEGIN:VEVENT').length - 1).toBe(1);
    // Les fins de ligne iCalendar sont des CRLF.
    expect(ics).toContain('\r\n');
  });

  it('échappe les caractères de contrôle des valeurs textuelles', () => {
    const ics = versICS([echeance], new Date('2026-01-02T03:04:05Z'));
    const resume = ics.split('\r\n').find((l) => l.startsWith('SUMMARY:'));
    // Le point-virgule, la virgule, l'antislash et le retour à la ligne sont échappés.
    expect(resume).toBe('SUMMARY:Date anniversaire\\; du droit\\, à vérifier');
    const description = ics.split('\r\n').find((l) => l.startsWith('DESCRIPTION:'));
    expect(description).toContain('Ligne 1\\nLigne 2\\,');
    expect(description).toContain('\\\\ antislash');
  });

  it('n’écrit jamais un point-virgule nu dans une valeur', () => {
    const ics = versICS([echeance], new Date('2026-01-02T03:04:05Z'));
    for (const ligne of ics.split('\r\n')) {
      if (!ligne.startsWith('SUMMARY:') && !ligne.startsWith('DESCRIPTION:')) continue;
      // Un « ; » doit toujours être précédé d'un antislash.
      expect(ligne).not.toMatch(/[^\\];/);
    }
  });
});
