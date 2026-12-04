import React, { Suspense, lazy } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { IntermittenceProvider } from './context/IntermittenceContext';
import { useSimulation } from './hooks/useSimulation';

const SynthesePage = lazy(() => import('./pages/SynthesePage'));
const MonAJPage = lazy(() => import('./pages/MonAJPage'));
const ContratsPage = lazy(() => import('./pages/ContratsPage'));
const SuiviMensuelPage = lazy(() => import('./pages/SuiviMensuelPage'));
const TableauDeBordPage = lazy(() => import('./pages/TableauDeBordPage'));
const ExportExcelPage = lazy(() => import('./pages/ExportExcelPage'));
const HistoriquePage = lazy(() => import('./pages/HistoriquePage'));
const MesDroitsPage = lazy(() => import('./pages/MesDroitsPage'));
const ActualisationPage = lazy(() => import('./pages/ActualisationPage'));
const EcheancesPage = lazy(() => import('./pages/EcheancesPage'));
const ReexamenPage = lazy(() => import('./pages/ReexamenPage'));
const FiscalitePage = lazy(() => import('./pages/FiscalitePage'));
const DossierPage = lazy(() => import('./pages/DossierPage'));
const ActionsPage = lazy(() => import('./pages/ActionsPage'));
const ComparateurPage = lazy(() => import('./pages/ComparateurPage'));

import Navigation from './components/Navigation';
import BarreMobile from './components/BarreMobile';
import ImportExportBar from './components/ImportExportBar';
import { Badge, eur, nb } from './components/ui';
import { Marque } from './components/Logo';
import { CommandPalette } from './components/CommandPalette';
import { NotificationManager } from './components/NotificationManager';
import { BoutonRecherche } from './components/BoutonRecherche';
import BandeauMiseAJour from './components/BandeauMiseAJour';
import BoutonInstaller from './components/BoutonInstaller';
import { SEUIL_HEURES, formatDateFR, parseDate, toISODate } from './lib/calculs';

/** Nombre de jours entre aujourd'hui et une date (positif = à venir). */
function joursRestants(iso: string): number {
  const cible = parseDate(iso).getTime();
  if (!Number.isFinite(cible)) return 0;
  const aujourdhui = parseDate(toISODate(new Date())).getTime();
  return Math.round((cible - aujourdhui) / 86400000);
}

/** Résumé toujours visible : l'essentiel de la simulation en trois lignes. */
function Resume() {
  const sim = useSimulation();
  const aff = sim.affiliation;
  const pct = Math.min(100, (aff.heuresAffiliation / SEUIL_HEURES) * 100);
  const reste = joursRestants(sim.dateAnniversaire);

  return (
    <div className="space-y-3.5 rounded-4xl border border-line-soft bg-surface-muted p-4 shadow-card backdrop-blur-xl">
      <div>
        <div className="text-[11px] uppercase tracking-[0.14em] text-ink-faint">Allocation journalière</div>
        <div className="num text-2xl font-medium tracking-tight text-gradient-lime">{sim.ajBrute > 0 ? eur(sim.ajBrute) : '—'}</div>
        {sim.ajBrute > 0 && <div className="num text-xs text-ink-muted">{eur(sim.retenues.net)} net / jour</div>}
      </div>
      <div>
        <div className="flex justify-between text-xs text-ink-muted">
          <span>Heures ({SEUIL_HEURES})</span>
          <span className="num">{nb(aff.heuresAffiliation, 0)} h</span>
        </div>
        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div
            className={`h-1.5 rounded-full transition-all duration-500 ${aff.eligible ? 'bg-lime-400' : 'bg-amber-400'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </div>
      <div className="flex items-baseline justify-between text-xs text-ink-muted">
        <span>Anniversaire</span>
        <span className="num text-ink">{formatDateFR(sim.dateAnniversaire)}</span>
      </div>
      <div className="flex items-baseline justify-between text-xs text-ink-muted">
        <span>Fin de droit</span>
        <span className={`num font-semibold ${reste > 0 ? 'text-lime-300' : 'text-rose-300'}`}>
          {reste > 0 ? `dans ${nb(reste)} j` : 'échu'}
        </span>
      </div>
    </div>
  );
}

/** Barre d'état : la situation du droit en un coup d'œil, et la prochaine action. */
function Etat() {
  const sim = useSimulation();
  const aff = sim.affiliation;
  const reste = joursRestants(sim.dateAnniversaire);
  const etat = aff.eligible ? (reste > 90 ? 'Droit actif' : 'Droit à renouveler') : 'Seuil non atteint';
  const tone = aff.eligible ? (reste > 90 ? 'lime' : 'amber') : 'red';
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <Badge tone={tone}>{etat}</Badge>
      <span className="num text-xs text-ink-muted">
        {aff.eligible ? `${nb(aff.heuresAffiliation, 0)} h sur ${SEUIL_HEURES}` : `il manque ${nb(aff.heuresManquantes, 0)} h`}
      </span>
      <span className="h-3 w-px bg-line-soft" />
      <span className="text-xs text-ink-faint">
        Prochaine échéance : <b className="text-ink-muted">{formatDateFR(sim.examen.dateExamen)}</b> (examen des droits)
      </span>
    </div>
  );
}

/** Squelette affiché pendant le chargement d'un écran (chargement paresseux). */
const Chargement: React.FC = () => (
  <div className="space-y-4" role="status" aria-live="polite">
    <div className="h-8 w-56 animate-pulse rounded-lg bg-surface-strong" />
    <div className="h-24 animate-pulse rounded-4xl bg-surface-soft" />
    <div className="h-64 animate-pulse rounded-4xl bg-surface-soft" />
    <span className="sr-only">Chargement de la page…</span>
  </div>
);

function Shell() {
  return (
    <div className="min-h-screen lg:flex">
      {/* Lien d'évitement : premier élément focusable, pour les lecteurs d'écran et la navigation au clavier */}
      <a
        href="#contenu"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-lime-400 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-brand-950"
      >
        Aller au contenu principal
      </a>
      {/* Barre latérale (bureau) */}
      <aside className="hidden w-64 flex-shrink-0 flex-col gap-6 overflow-y-auto border-r border-line-soft bg-brand-950/60 px-4 py-6 backdrop-blur-2xl lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="px-2">
          <Marque />
        </div>
        <BoutonRecherche className="w-full justify-center" />
        <Navigation />
        <div className="mt-auto space-y-3">
          <Resume />
          <ImportExportBar />
          <BoutonInstaller />
          <p className="px-3 text-[11px] text-ink-faint">Mise à jour le {formatDateFR(__DATE_MAJ__)}</p>
          <p className="px-3 text-[11px] leading-snug text-ink-faint">
            Vos données restent dans ce navigateur. Exportez-les pour les garder.
          </p>
        </div>
      </aside>

      {/* En-tête (mobile / tablette) */}
      <header className="sticky top-0 z-20 border-b border-line-soft bg-brand-950/80 px-4 pb-2 pt-3 backdrop-blur-2xl lg:hidden">
        <div className="mb-2 flex items-center justify-between gap-2">
          <Marque compact />
          <div className="flex items-center gap-2">
            <BoutonRecherche compact />
            <BoutonInstaller compact />
            <ImportExportBar compact />
          </div>
        </div>
      </header>

      <main id="contenu" tabIndex={-1} className="min-w-0 flex-1 px-4 py-6 pb-28 sm:px-6 lg:px-8 lg:py-10 lg:pb-10">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 hidden lg:block">
            <Etat />
          </div>
          <Suspense fallback={<Chargement />}>
          <Routes>
            <Route path="/" element={<TableauDeBordPage />} />
            <Route path="/actions" element={<ActionsPage />} />
            <Route path="/reexamen" element={<ReexamenPage />} />
            <Route path="/comparateur" element={<ComparateurPage />} />
            <Route path="/mon-aj" element={<MonAJPage />} />
            <Route path="/contrats" element={<ContratsPage />} />
            <Route path="/suivi-mensuel" element={<SuiviMensuelPage />} />
            <Route path="/synthese" element={<SynthesePage />} />
            <Route path="/historique" element={<HistoriquePage />} />
            <Route path="/mes-droits" element={<MesDroitsPage />} />
            <Route path="/actualisation" element={<ActualisationPage />} />
            <Route path="/echeances" element={<EcheancesPage />} />
            <Route path="/fiscalite" element={<FiscalitePage />} />
            <Route path="/dossier" element={<DossierPage />} />
            <Route path="/export" element={<ExportExcelPage />} />
          </Routes>
          </Suspense>
          <footer className="mt-12 border-t border-line-soft pt-4 text-xs text-ink-faint">
            Règles du guide « Intermittents du spectacle » de France Travail. Montants indicatifs : seule votre notification fait foi. Mise à jour le{' '}
            {formatDateFR(__DATE_MAJ__)}. Code source :{' '}
            <a href="https://github.com/MX10-AC2N/Coulisseo" target="_blank" rel="noreferrer" className="font-semibold text-brand-300 underline underline-offset-2">
              Coulisseo sur GitHub
            </a>{' '}
            — projet inspiré de{' '}
            <a href="https://github.com/mysteropodes/SImulateurIntermittece" target="_blank" rel="noreferrer" className="font-semibold text-brand-300 underline underline-offset-2">
              SImulateurIntermittece
            </a>
          </footer>
        </div>
      </main>

      {/* Navigation basse : sur téléphone, la barre latérale est hors d'atteinte. */}
      <BarreMobile />
    </div>
  );
}

function App() {
  // BASE_URL vaut '/' , '/Coulisseo/' ou './' (build à la racine d'un domaine).
  // Le routeur exige un chemin absolu : un chemin relatif se résout sur la racine du site.
  const raw = import.meta.env.BASE_URL;
  const basename = raw === './' || raw === '' || raw === '.' ? '/' : raw.replace(/\/$/, '') || '/';
  return (
    <IntermittenceProvider>
      <Router basename={basename}>
        <Shell />
        {/* Recherche globale (⌘K) et rappels navigateur */}
        <CommandPalette />
        <NotificationManager />
        <BandeauMiseAJour />
      </Router>
    </IntermittenceProvider>
  );
}

export default App;
