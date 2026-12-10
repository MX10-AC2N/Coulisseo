import { expect, test } from '@playwright/test';
import { attendreApp, repartirDeZero } from './aide';

/**
 * Saisie : contrats, import d'une période d'activité, comparateur.
 *
 * Ce sont les trois chemins par lesquels l'utilisateur entre ses données :
 * ils doivent rester fiables, y compris sur le build de production.
 */

const RELEVE = [
  '01/03/2026 - 15/03/2026 | Chez Théâtre ABC | 35 heures | 12 jours travaillés | brut 1 250,00 €',
  '10/04/2026 - 20/04/2026 | Chez Production XYZ | 3 cachets | 600 €',
].join('\n');

test.describe('saisie', () => {
  test('un contrat saisi entre dans le décompte des heures', async ({ page }) => {
    await repartirDeZero(page);
    await page.getByRole('link', { name: 'Contrats', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Contrats');
    // La reinitialisation a bien vide la table : la ligne ajoutee est la premiere.
    await expect(page.locator('table tbody tr:has(input)')).toHaveCount(0);

    // On ne compte que les lignes de contrat : chaque mois du tableau
    // commence par une ligne d'en-tête, sans champ modifiable.
    const lignes = page.locator('table tbody tr:has(input)');
    const avant = await lignes.count();

    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    await expect(lignes).toHaveCount(avant + 1);

    // La nouvelle ligne est modifiable. On cible la grille : les cartes
    // (version mobile) portent les mêmes champs, mais sont masquées ici.
    // Le contrat est mis en « heures » : 120 h de volume donnent 120 h
    // retenues, là où 120 cachets en donneraient 1 440.
    const ligne = page.locator('table tbody tr:has(input)').first();
    await ligne.locator('select').first().selectOption('Heures');
    // Trois champs numériques par ligne : le volume, les jours de l'AEM,
    // puis le brut. Le premier est donc le volume.
    const volume = ligne.locator('input[type="number"]').first();
    await volume.fill('120');
    await expect(volume).toHaveValue('120');
    await expect(ligne.getByText('120 h')).toBeVisible();
  });

  test('l’import d’une période d’activité ajoute les contrats relus', async ({ page }) => {
    await repartirDeZero(page);
    await page.getByRole('link', { name: 'Contrats', exact: true }).click();

    await page.getByLabel(/Texte de la période/i).fill(RELEVE);
    await page.getByRole('button', { name: /Analyser le texte/ }).click();

    // Le tableau propose deux lignes, toutes cochées.
    const tableau = page.locator('table').last();
    await expect(tableau.locator('tbody tr')).toHaveCount(2);
    await expect(tableau.getByText('Théâtre ABC')).toBeVisible();
    await expect(tableau.getByText('Production XYZ')).toBeVisible();

    await page.getByRole('button', { name: /Ajouter à mes contrats/ }).click();
    await expect(page.getByText(/2 contrats ajoutés/)).toBeVisible();

    // Les contrats sont bien dans la liste des contrats.
    await expect(page.locator('table input[value="Théâtre ABC"]')).toHaveCount(1);
    await expect(page.locator('table input[value="Production XYZ"]')).toHaveCount(1);

    // Les jours de travail effectifs lus dans le relevé sont conservés :
    // ils sont la base de la franchise congés payés.
    const jours = page.locator('table input[aria-label="Jours de l’AEM du contrat Théâtre ABC"]');
    await expect(jours).toHaveValue('12');
  });

  test('l’import ne devine pas : une ligne illisible est signalée', async ({ page }) => {
    await repartirDeZero(page);
    await page.getByRole('link', { name: 'Contrats', exact: true }).click();

    await page.getByLabel(/Texte de la période/i).fill('ligne sans date ni volume');
    await page.getByRole('button', { name: /Analyser le texte/ }).click();

    await expect(page.getByText(/non comprise/)).toBeVisible();
  });

  test('le comparateur oppose les hypothèses et annule l’écart de référence', async ({ page }) => {
    await attendreApp(page, '/comparateur');

    const volumes = page.locator('input[type="number"]');
    await volumes.nth(0).fill('120');
    await volumes.nth(1).fill('3600');
    await volumes.nth(2).fill('3');
    await volumes.nth(3).fill('600');

    const tableau = page.locator('table').first();
    await expect(tableau).toBeVisible();

    // Quatre colonnes : Aujourd'hui, A, B, A+B.
    await expect(tableau.locator('thead th')).toHaveCount(5);

    const lignes = tableau.locator('tbody tr');
    // La ligne « Écart par jour » : 0 € pour la référence, positif pour A.
    const ecart = lignes.nth(1);
    await expect(ecart.locator('td').nth(1)).toHaveText('0,00\u00a0€');
    await expect(ecart.locator('td').nth(2)).toContainText('+');
  });

  test('les jours de l’AEM changent la franchise congés payés', async ({ page }) => {
    await repartirDeZero(page);
    await page.getByRole('link', { name: 'Contrats', exact: true }).click();
    await expect(page.locator('table tbody tr:has(input)')).toHaveCount(0);

    // Une journée courte : 60 h, mais 20 jours de travail réels.
    await page.getByRole('button', { name: 'Ajouter', exact: true }).click();
    const ligne = page.locator('table tbody tr:has(input)').first();
    await ligne.locator('select').first().selectOption('Heures');
    await ligne.locator('input[type="number"]').first().fill('60');
    const joursAEM = ligne.locator('input[aria-label^="Jours de l’AEM"]');
    await joursAEM.fill('20');

    // La franchise CP est affichée sur la page « Mon droit ».
    await page.getByRole('link', { name: 'Mon droit', exact: true }).click();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Mon droit');

    // Sans les jours de l'AEM, la franchise serait nulle : 60 h ÷ 8 = 7,5 jours.
    // Avec 20 jours réels, elle vaut ⌊20 × 2,5 / 24⌋ = 2 jours.
    await expect(page.getByText(/⌊20 jours travaillés/)).toBeVisible();
    await expect(page.getByText('D’après les jours de travail effectifs saisis sur vos AEM.')).toBeVisible();
  });

  test('les employeurs déjà saisis sont proposés, et le clavier est adapté', async ({ page }) => {
    await attendreApp(page, '/contrats');

    // La liste des employeurs connus alimente les champs de saisie.
    const liste = page.locator('#coulisseo-employeurs option');
    await expect(liste.first()).toHaveAttribute('value', /.+/);
    const champ = page.locator('table input[aria-label="Employeur du contrat"]').first();
    await expect(champ).toHaveAttribute('list', 'coulisseo-employeurs');

    // Sur téléphone, le pavé numérique doit être proposé.
    const volume = page.locator('table input[aria-label^="Nombre"]').first();
    await expect(volume).toHaveAttribute('inputmode', 'decimal');
  });

  test('un contrat se duplique en un clic', async ({ page }) => {
    await attendreApp(page, '/contrats');

    const lignes = page.locator('table tbody tr:has(input)');
    const avant = await lignes.count();
    const employeur = await page.locator('table input[aria-label="Employeur du contrat"]').first().inputValue();

    await page.getByRole('button', { name: /^Dupliquer le contrat/ }).first().click();
    await expect(lignes).toHaveCount(avant + 1);

    // La copie reprend les valeurs : il ne reste qu’à ajuster les dates.
    await expect(page.locator('table input[aria-label="Employeur du contrat"]').nth(1)).toHaveValue(employeur);
  });

  test('le comparateur n’affiche rien tant qu’aucune hypothèse n’est remplie', async ({ page }) => {
    await attendreApp(page, '/comparateur');
    await expect(page.getByText(/Renseignez au moins un volume/)).toBeVisible();
  });
});
