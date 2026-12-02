import { expect, type Page } from '@playwright/test';

/**
 * Aides partagées par les scénarios.
 *
 * Règle : aucun test ne dépend de l'état laissé par un autre. Chaque test
 * part d'un navigateur neuf, donc d'un stockage local vide, donc du jeu
 * d'exemple — sauf s'il demande explicitement un état vierge.
 */

/** Attend que l'application soit prête : le shell est affiché, la page a fini de charger. */
export async function attendreApp(page: Page, chemin = '/'): Promise<void> {
  await page.goto(chemin);
  // La page « Dossier » porte deux titres de niveau 1 (l'en-tête et la feuille
  // à imprimer) : on retient le premier.
  await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
  await expect(page.getByRole('main')).toBeVisible();
}

/** Le texte du bandeau d'exemple, tel qu'il est écrit dans l'application. */
export const TEXTE_EXEMPLE = "Ce sont des données d'exemple, entièrement fictives.";

/**
 * Repart d'un état vierge.
 *
 * Le bandeau qui signale les données d'exemple est affiché sur la page
 * Synthèse ; son bouton « Réinitialiser » vide les contrats.
 */
export async function repartirDeZero(page: Page): Promise<void> {
  await attendreApp(page, '/synthese');
  const bandeau = page.getByText(TEXTE_EXEMPLE);
  if (await bandeau.isVisible().catch(() => false)) {
    // La barre latérale porte un bouton « Réinitialiser » qui demande
    // confirmation : on vise celui du bandeau, dans le même bloc.
    const zone = page.locator('div[role="status"]').filter({ hasText: TEXTE_EXEMPLE });
    await zone.getByRole('button', { name: 'Réinitialiser' }).click();
    await expect(bandeau).toBeHidden();
  }
}

/** Relit une valeur numérique affichée (ex. « 1 250,00 € » → 1250). */
export function nombreFr(texte: string): number {
  return Number(texte.replace(/[^0-9,.-]/g, '').replace(',', '.'));
}

/** Collecte les erreurs de console et les exceptions de la page. */
export function surveillerErreurs(page: Page): string[] {
  const erreurs: string[] = [];
  page.on('pageerror', (e) => erreurs.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') erreurs.push(m.text());
  });
  return erreurs;
}