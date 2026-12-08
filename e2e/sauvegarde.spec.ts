import { expect, test, type Page } from '@playwright/test';
import { attendreApp } from './aide';

/**
 * Confiance et sauvegarde.
 *
 * Deux exigences de l'intermittent : comprendre d'ou vient un montant, et
 * savoir si ses donnees ont ete sauvegardees.
 */

const base = { employeur: 'E', type: 'Heures', brut: 0 };

// Periode d'ouverture : 710 h, SR 11 179,22 EUR, 93 jours de travail effectifs.
const PRA = [
  { ...base, id: 'a', date: '2025-10-06', dateFin: '2025-12-31', nombre: 240, brut: 3800, joursTravaille: 40 },
  { ...base, id: 'b', date: '2026-01-05', dateFin: '2026-03-31', nombre: 200, brut: 3200, joursTravaille: 30 },
  { ...base, id: 'c', date: '2026-04-06', dateFin: '2026-06-30', nombre: 150, brut: 2400, joursTravaille: 15 },
  { ...base, id: 'd', date: '2026-07-01', dateFin: '2026-08-31', nombre: 60, brut: 900, joursTravaille: 5 },
  { ...base, id: 'e', date: '2026-09-01', dateFin: '2026-10-02', nombre: 60, brut: 879.22, joursTravaille: 3 },
];

/** Injecte un etat avant le chargement de l'application. */
async function demarrer(page: Page, etatLocal: unknown): Promise<void> {
  await page.addInitScript((d) => {
    window.localStorage.setItem('simulateur-intermittence:v2', JSON.stringify(d));
  }, etatLocal);
}

const etat = {
  version: 4,
  annexe: 'A8',
  dateIndem: '2026-10-04',
  dateFinContrat: '2026-10-02',
  ajBruteNotifiee: '',
  delaiAttente: true,
  franchisesAuto: true,
  historique: [],
  contrats: PRA,
};

test.describe('confiance et sauvegarde', () => {
  test("le detail du calcul de l'AJ se deplie", async ({ page }) => {
    await demarrer(page, etat);
    await attendreApp(page, '/mon-aj');

    const pli = page.getByRole('button', { name: "Comment l'AJ brute est calculée" });
    await expect(pli).toHaveAttribute('aria-expanded', 'false');
    await pli.click();
    await expect(pli).toHaveAttribute('aria-expanded', 'true');

    // Les trois parts de l'AJ et les bornes du droit en cours sont annoncees.
    // On cherche les termes de la liste (role « term ») : le texte de
    // l'explication contient le libelle, un filtre par « texte » ambivalent.
    const etapes = page.getByRole('term');
    await expect(etapes.filter({ hasText: 'Part A' })).toBeVisible();
    await expect(etapes.filter({ hasText: 'Part B' })).toBeVisible();
    await expect(etapes.filter({ hasText: 'Part C' })).toBeVisible();
    await expect(etapes.filter({ hasText: 'Plancher et plafond' })).toBeVisible();
  });

  test('le suivi mensuel explique comment il calcule', async ({ page }) => {
    await attendreApp(page, '/suivi-mensuel');

    const pli = page.getByRole('button', { name: "Comment c'est calculé" });
    await expect(pli).toHaveAttribute('aria-expanded', 'false');
    await pli.click();
    await expect(pli).toHaveAttribute('aria-expanded', 'true');

    const etapes = page.getByRole('term');
    await expect(etapes.filter({ hasText: 'Jours de travail' }).first()).toBeVisible();
    await expect(etapes.filter({ hasText: 'Jours non indemnisables' })).toBeVisible();
  });

  test("l'application dit quand la donnee a ete exportee", async ({ page }) => {
    await attendreApp(page, '/');

    const indicateur = page.getByTestId('dernier-export');
    await expect(indicateur).toContainText('Aucun export');

    const [telechargement] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('exporter-donnees').click(),
    ]);
    expect(telechargement.suggestedFilename()).toBe('simulation_intermittence.json');

    // La date du dernier export s'affiche aussitot.
    await expect(indicateur).toContainText('Dernier export');

    // Elle est conservee : un rechargement ne l'efface pas.
    await page.reload();
    await expect(page.getByTestId('dernier-export')).toContainText('Dernier export');
  });
});
