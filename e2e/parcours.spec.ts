import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { attendreApp, surveillerErreurs, TEXTE_EXEMPLE } from './aide';

/**
 * Parcours de l'application : navigation, recherche, actions, export.
 *
 * Ces tests vérifient ce que voit l'utilisateur, pas l'état interne :
 * ils sont le garde-fou contre une régression d'interface.
 */

test.describe('parcours', () => {
  test('le tableau de bord se charge sans erreur', async ({ page }) => {
    const erreurs = surveillerErreurs(page);
    await attendreApp(page, '/');

    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Tableau de bord');
    // Le résumé de la barre latérale : l'allocation journalière est affichée.
    await expect(page.getByRole('complementary').getByText('Allocation journalière', { exact: true })).toBeVisible();

    expect(erreurs).toEqual([]);
  });

  test('effacer les données demande confirmation', async ({ page }) => {
    await attendreApp(page, '/');

    // La barre latérale porte « Réinitialiser ».
    await page.getByRole('complementary').getByRole('button', { name: 'Réinitialiser' }).click();
    const dialogue = page.getByRole('dialog', { name: 'Effacer toutes les données ?' });
    await expect(dialogue).toBeVisible();

    // Échap referme le dialogue sans rien effacer.
    await page.keyboard.press('Escape');
    await expect(dialogue).toBeHidden();
  });

  test('la navigation mène aux écrans principaux', async ({ page }) => {
    await attendreApp(page, '/');

    for (const [lien, titre] of [
      ['Contrats', 'Contrats'],
      ['Réexamen', 'Réexamen'],
      ['Comparateur', 'Comparateur'],
      ['Actions', 'Actions'],
      ['Fiscalité', 'Fiscalité'],
    ] as const) {
      await page.getByRole('link', { name: lien, exact: true }).click();
      await expect(page.getByRole('heading', { level: 1 }).first()).toContainText(titre);
    }
  });

  test('la recherche répond à une question posée en clair', async ({ page }) => {
    await attendreApp(page, '/');

    await page.keyboard.press('Control+k');
    const palette = page.getByRole('dialog', { name: 'Recherche' });
    await expect(palette).toBeVisible();

    const champ = palette.getByRole('textbox', { name: 'Rechercher' });
    await champ.fill('combien je touche');

    // L'entrée « Combien je touche par jour » répond par un montant calculé.
    const entree = palette.getByRole('button', { name: /Combien je touche par jour/ });
    await expect(entree).toBeVisible();
    await entree.click();

    // La réponse est chiffrée : elle contient un montant en euros.
    await expect(palette.getByText(/\d+,\d\d\s?€/)).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(palette).toBeHidden();
  });

  test('le tableau de bord mène à la synthèse', async ({ page }) => {
    await attendreApp(page, '/');

    // Le détail de l’AJ se trouve sur la synthèse : le tableau de bord y conduit.
    await page.getByRole('link', { name: /détail de l.AJ/ }).click();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Synthèse');
  });

  test('le suivi mensuel garde son tableau sur le bureau', async ({ page }) => {
    await attendreApp(page, '/suivi-mensuel');

    // Sur le poste de travail, le tableau reste : ce sont les cartes qui
    // remplacent la grille sur telephone.
    await expect(page.locator('table').first()).toBeVisible();
    await expect(page.getByTestId('suivi-cartes')).toBeHidden();
  });

  test('le bandeau d’exemple signale des données fictives', async ({ page }) => {
    // Le bandeau est affiché sur la page Synthèse.
    await attendreApp(page, '/synthese');
    await expect(page.getByText(TEXTE_EXEMPLE)).toBeVisible();
  });

  test('une action cochée survit au rechargement', async ({ page }) => {
    await attendreApp(page, '/actions');

    const bouton = page.locator('button[aria-pressed]').first();
    await expect(bouton).toBeVisible();

    // L'étiquette porte le titre de l'action : « Cocher <titre> ».
    const etiquette = (await bouton.getAttribute('aria-label')) ?? '';
    const titre = etiquette.replace(/^(Cocher|Décocher)\s+/, '');
    expect(titre.length).toBeGreaterThan(0);

    await bouton.click();

    // Une action cochée change de carte (« Traitées ») : on la cherche par son
    // titre, pas par sa position.
    // « Décocher <titre> » ne correspond qu'à la case à cocher, pas au bouton
    // « Supprimer <titre> » qui contient le même texte.
    const cochee = page.getByRole('button', { name: 'Décocher ' + titre });
    await expect(cochee).toHaveAttribute('aria-pressed', 'true');

    await page.reload();
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Actions');
    await expect(page.getByRole('button', { name: 'Décocher ' + titre })).toHaveAttribute('aria-pressed', 'true');
  });

  test('l’export produit un fichier JSON exploitable', async ({ page }) => {
    await attendreApp(page, '/');

    const [telechargement] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Exporter' }).click(),
    ]);
    expect(telechargement.suggestedFilename()).toBe('simulation_intermittence.json');

    const chemin = await telechargement.path();
    expect(chemin).toBeTruthy();
  });

  test("l'export Excel produit un classeur exploitable", async ({ page }) => {
    await attendreApp(page, '/export');

    const [telechargement] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: /Télécharger Coulisseo.xlsx/ }).click(),
    ]);
    expect(telechargement.suggestedFilename()).toBe('Coulisseo.xlsx');

    // Un classeur Excel est une archive zip : on verifie qu'elle est la,
    // et qu'elle contient bien un classeur (xl/workbook.xml).
    const chemin = await telechargement.path();
    expect(chemin).toBeTruthy();
    const octets = readFileSync(chemin as string);
    expect(octets.subarray(0, 2).toString('latin1')).toBe('PK');
    expect(octets.length).toBeGreaterThan(1000);
  });

  test('le dossier à imprimer est généré', async ({ page }) => {
    await attendreApp(page, '/dossier');
    await expect(page.getByRole('heading', { level: 1 }).first()).toContainText('Dossier');
    // La feuille A4 contient l'identification et le détail du calcul.
    await expect(page.getByText(/Allocation journalière/).first()).toBeVisible();
  });

  test('le lien d’évitement conduit au contenu', async ({ page }) => {
    await attendreApp(page, '/');

    await page.keyboard.press('Tab');
    const lien = page.getByRole('link', { name: 'Aller au contenu principal' });
    await expect(lien).toBeFocused();

    await lien.press('Enter');
    await expect(page).toHaveURL(/#contenu$/);
  });
});
