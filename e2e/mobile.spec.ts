import { expect, test } from '@playwright/test';
import { attendreApp, repartirDeZero } from './aide';

/**
 * Téléphone.
 *
 * Sur un écran de 390 px, la grille des contrats (neuf colonnes) est
 * inutilisable : elle déborde de plus de 500 px et les champs à remplir
 * restent hors de l'écran. Les contrats sont donc affichés en cartes.
 * Ce scénario verrouille ce comportement.
 */

test.describe('téléphone', () => {
  test('la page des contrats ne déborde pas horizontalement', async ({ page }) => {
    await attendreApp(page, '/contrats');

    const debordement = await page.evaluate(() => {
      window.scrollTo(600, 0);
      const x = window.scrollX;
      window.scrollTo(0, 0);
      return x;
    });
    expect(debordement).toBe(0);
  });

  test('le tableau de bord ne déborde pas horizontalement', async ({ page }) => {
    await attendreApp(page, '/');

    // Un enfant au contenu large élargissait la piste de la grille et
    // poussait la barre basse hors de l'écran.
    const debordement = await page.evaluate(() => {
      const largeur = document.documentElement.clientWidth;
      const tropLarge = Array.from(document.querySelectorAll<HTMLElement>('main *')).filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > largeur + 1;
      }).length;
      return { tropLarge, largeur };
    });
    expect(debordement.tropLarge).toBe(0);
    expect(debordement.largeur).toBeLessThanOrEqual(390);
  });

  test('un contrat se saisit entièrement à l’écran', async ({ page }) => {
    await repartirDeZero(page);
    // Sur téléphone, la navigation passe par la barre basse.
    await page.getByTestId('barre-mobile').getByRole('link', { name: 'Contrats' }).click();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Contrats');

    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();

    const carte = page.getByTestId('contrat-carte').first();
    await expect(carte).toBeVisible();

    // Tous les champs de la carte tiennent dans la largeur de l'écran.
    const largeur = page.viewportSize()?.width ?? 390;
    const champs = carte.locator('input, select');
    const nombre = await champs.count();
    expect(nombre).toBeGreaterThan(3);
    for (let i = 0; i < nombre; i++) {
      const boite = await champs.nth(i).boundingBox();
      expect(boite, 'champ hors de l’écran').not.toBeNull();
      expect(boite!.x).toBeGreaterThanOrEqual(0);
      expect(boite!.x + boite!.width).toBeLessThanOrEqual(largeur + 1);
    }

    // Le volume saisi se répercute sur le calcul des heures.
    // On prend le premier champ numérique : son étiquette dépend du type de
    // contrat (heures, cachets…), on ne veut pas y être lié.
    const volume = carte.locator('input[type="number"]').first();
    await volume.fill('120');
    await expect(volume).toHaveValue('120');
    await expect(carte.getByText(/\d[\d,.]* h/)).toBeVisible();
  });

  test('la barre basse mène aux écrans principaux et à toutes les pages', async ({ page }) => {
    await attendreApp(page, '/');

    // La barre basse est présente sur téléphone, avec ses quatre destinations.
    const barre = page.getByTestId('barre-mobile');
    await expect(barre).toBeVisible();
    await expect(barre.getByRole('link', { name: 'Accueil' })).toBeVisible();
    await expect(barre.getByRole('link', { name: 'Contrats' })).toBeVisible();
    await expect(barre.getByRole('link', { name: 'Suivi' })).toBeVisible();
    await expect(barre.getByRole('link', { name: 'Droit' })).toBeVisible();

    // Le tiroir « Plus » donne accès aux autres pages.
    await barre.getByRole('button', { name: 'Plus' }).click();
    const tiroir = page.getByRole('dialog', { name: 'Autres pages' });
    await expect(tiroir).toBeVisible();
    await expect(tiroir.getByRole('link', { name: 'Réexamen' })).toBeVisible();

    await tiroir.getByRole('link', { name: 'Réexamen' }).click();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Réexamen');
    await expect(tiroir).toBeHidden();
  });

  test('le tableau dense laisse la place aux cartes', async ({ page }) => {
    await attendreApp(page, '/contrats');

    // La grille reste présente pour le bureau, mais elle est masquée.
    await expect(page.locator('table').first()).toBeHidden();
    await expect(page.getByTestId('contrats-cartes')).toBeVisible();

    // Le suivi mensuel, lui, a treize colonnes : elles deviennent des cartes.
    await attendreApp(page, '/suivi-mensuel');
    await expect(page.locator('table').first()).toBeHidden();
    await expect(page.getByTestId('suivi-cartes')).toBeVisible();
  });
});