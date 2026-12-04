import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { attendreApp } from './aide';

/**
 * Accessibilité : contrôle automatique (axe-core) de tous les écrans.
 *
 * L'audit manuel a montré que les contrastes, les libellés et les zones
 * live se dégradent vite. Ce contrôle les garde : la CI échoue si une page
 * régresse en violation sérieuse ou critique.
 *
 * Les contrôles « needs review » (contraste sur fond dégradé, par exemple)
 * ne sont pas bloquants : ils sont signalés dans le journal.
 */

const TOUTES = [
  '/',
  '/actions',
  '/reexamen',
  '/comparateur',
  '/mon-aj',
  '/contrats',
  '/suivi-mensuel',
  '/synthese',
  '/historique',
  '/mes-droits',
  '/actualisation',
  '/echeances',
  '/fiscalite',
  '/dossier',
  '/export',
];

const PRINCIPALES = ['/', '/contrats', '/actions', '/mon-aj', '/dossier'];

test.describe('accessibilite', () => {
  test('aucun ecran ne presente de violation serieuse', async ({ page }, testInfo) => {
    const routes = testInfo.project.name === 'mobile' ? PRINCIPALES : TOUTES;
    const problemes: string[] = [];
    const aRevoir: string[] = [];

    for (const route of routes) {
      await attendreApp(page, route);
      const resultat = await new AxeBuilder({ page }).analyze();

      for (const v of resultat.violations) {
        if (v.impact === 'serious' || v.impact === 'critical') {
          const exemple = v.nodes[0]?.target?.join(' ') ?? '';
          problemes.push(`${route} — ${v.id} (${v.impact}) : ${v.nodes.length} noeud(s) — ${v.help} — ex. ${exemple}`);
        }
      }
      for (const v of resultat.incomplete) {
        aRevoir.push(`${route} — ${v.id} : ${v.nodes.length} noeud(s) a verifier`);
      }
    }

    if (aRevoir.length > 0) {
      console.log('A verifier (non bloquant) :\n' + aRevoir.join('\n'));
    }
    expect(problemes).toEqual([]);
  });
});
