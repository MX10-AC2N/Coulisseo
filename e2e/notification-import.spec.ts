import { expect, test } from '@playwright/test';
import { attendreApp } from './aide';

/**
 * Import de la notification d'admission.
 *
 * Le courrier de France Travail est un PDF : l'utilisateur le depose, et
 * l'application en lit le texte sur son poste. Les montants lus doivent
 * retrouver ceux de la notification, et les parametres du droit s'ecrivent
 * apres validation.
 */

const FIXTURE = 'e2e/fixtures/notification.pdf';

test.describe('import de la notification', () => {
  test('le PDF du courrier remplit le droit', async ({ page }) => {
    await attendreApp(page, '/mon-aj');

    await page.getByTestId('input-notification').setInputFiles(FIXTURE);

    // le courrier est lu, et ses montants sont compris
    await expect(page.getByText('AJ nette annoncée')).toBeVisible();
    await expect(page.getByText('53,26 €')).toBeVisible();
    await expect(page.getByText('Salaire de référence')).toBeVisible();
    await expect(page.getByText('11179,22 €')).toBeVisible();

    // l'application montre ce qu'elle va ecrire, avant d'ecrire
    await expect(page.getByText("Ce que l'application va écrire")).toBeVisible();
    await page.getByTestId('appliquer-notification').click();
    await expect(page.getByRole('status')).toContainText('du droit');

    // les dates du droit sont reprises du courrier
    await expect(page.getByLabel(/Indemnisable à partir du/)).toHaveValue('2026-10-04');
    await expect(page.getByLabel(/Fin du contrat ayant ouvert le droit/)).toHaveValue('2026-10-02');

    // l AJ brute est le montant brut du courrier (le courrier annonce le net)
    await expect(page.getByRole('spinbutton', { name: /AJ brute de votre notification/ })).toHaveValue('54.43');

    // les franchises passent en mode notification, avec les valeurs du courrier
    await expect(page.getByLabel(/Franchise CP \(total\)/)).toHaveValue('9');
    await expect(page.getByLabel(/^par mois$/).first()).toHaveValue('2');
  });

  test('le texte colle est lu aussi', async ({ page }) => {
    await attendreApp(page, '/mon-aj');

    await page.getByText('Ou coller le texte du courrier').click();
    await page.getByRole('button', { name: 'Voir un exemple' }).click();

    await expect(page.getByText('AJ nette annoncée')).toBeVisible();
    await expect(page.getByTestId('appliquer-notification')).toBeVisible();
  });

  test('un PDF illisible est signale', async ({ page }) => {
    await attendreApp(page, '/mon-aj');

    await page.getByTestId('input-notification').setInputFiles({
      name: 'pas-un-pdf.txt',
      mimeType: 'application/pdf',
      buffer: Buffer.from("ceci n'est pas un PDF"),
    });

    await expect(page.getByText(/n'a pas pu être lu/)).toBeVisible();
  });
});
