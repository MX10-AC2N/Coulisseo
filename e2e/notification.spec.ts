import { expect, test, type Page } from '@playwright/test';
import { attendreApp } from './aide';

/**
 * Relecture d'une notification France Travail.
 *
 * La notification dit deux choses que l'application doit confronter aux
 * contrats saisis : l'allocation journalière nette (et non brute), et la
 * franchise congés payés (calculée sur les jours de la période qui a ouvert
 * le droit). Une erreur de saisie sur l'une des deux fausse tout le suivi.
 */

const base = { employeur: 'E', type: 'Heures', brut: 0 };

// Période d'ouverture : 710 h, SR 11 179,22 EUR, 93 jours de travail effectifs.
const PRA = [
  { ...base, id: 'a', date: '2025-10-06', dateFin: '2025-12-31', nombre: 240, brut: 3800, joursTravaille: 40 },
  { ...base, id: 'b', date: '2026-01-05', dateFin: '2026-03-31', nombre: 200, brut: 3200, joursTravaille: 30 },
  { ...base, id: 'c', date: '2026-04-06', dateFin: '2026-06-30', nombre: 150, brut: 2400, joursTravaille: 15 },
  { ...base, id: 'd', date: '2026-07-01', dateFin: '2026-08-31', nombre: 60, brut: 900, joursTravaille: 5 },
  { ...base, id: 'e', date: '2026-09-01', dateFin: '2026-10-02', nombre: 60, brut: 879.22, joursTravaille: 3 },
];

// Contrat de novembre : il ouvre le droit suivant, pas le droit actuel.
const NOV = { ...base, id: 'f', date: '2026-11-02', dateFin: '2026-11-30', nombre: 138, brut: 3400, joursTravaille: 17 };

const etat = (ajBruteNotifiee: string, contrats: unknown[]) => ({
  version: 4,
  annexe: 'A8',
  dateIndem: '2026-10-04',
  dateFinContrat: '2026-10-02',
  ajBruteNotifiee,
  delaiAttente: true,
  franchisesAuto: true,
  historique: [],
  contrats,
});

/** Injecte un état avant le chargement de l'application. */
async function demarrer(page: Page, etatLocal: unknown): Promise<void> {
  await page.addInitScript((d) => {
    window.localStorage.setItem('simulateur-intermittence:v2', JSON.stringify(d));
  }, etatLocal);
}

test.describe('notification', () => {
  test('le montant net saisi est signalé, et peut être corrigé', async ({ page }) => {
    await demarrer(page, etat('53.26', [...PRA, NOV]));
    await attendreApp(page, '/mon-aj');

    // La notification annonce le net : l'application attend le brut.
    const alerte = page.getByText(/montant net de la notification/);
    await expect(alerte).toBeVisible();
    await expect(alerte).toContainText('54,43');

    // Le bouton propose la valeur brute calculée sur les contrats saisis.
    await page.getByRole('button', { name: 'Corriger' }).click();
    await expect(page.getByLabel(/AJ brute de votre notification/)).toHaveValue('54.43');
    await expect(alerte).toBeHidden();
  });

  test("sans les contrats de la période d'ouverture, la franchise est signalée", async ({ page }) => {
    await demarrer(page, etat('53.26', [NOV]));
    await attendreApp(page, '/mon-aj');

    await expect(page.getByText("Période d'ouverture incomplète")).toBeVisible();
  });

  test('la notification retrouvée conduit au même suivi que France Travail', async ({ page }) => {
    await demarrer(page, etat('', [...PRA, NOV]));
    await attendreApp(page, '/mon-aj');

    // Le champ laissé vide, l'application calcule le brut et rappelle le net.
    await expect(page.getByText(/Votre notification indique l'allocation/)).toBeVisible();

    await attendreApp(page, '/suivi-mensuel');
    const novembre = page.locator('tr', { hasText: '11/2026' }).first();
    // 4 jours indemnisés, 213 EUR versés (France Travail : 213,04 EUR).
    await expect(novembre).toContainText('213');
  });
  test('le champ AJ porte un nom accessible', async ({ page }) => {
    await demarrer(page, etat('', [...PRA, NOV]));
    await attendreApp(page, '/mon-aj');

    // Le nom accessible est le libelle, sans le jargon du bouton d'aide.
    await expect(page.getByRole('spinbutton', { name: /AJ brute de votre notification/ })).toBeVisible();
  });
});
