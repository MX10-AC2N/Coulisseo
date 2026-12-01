import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, CornerDownLeft, Search } from 'lucide-react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSituation } from '../hooks/useSituation';
import { actionsEnAttente, joursAvant } from '../lib/actions';
import { formatDateFR } from '../lib/calculs';
import { eur } from './ui';

/**
 * Palette de recherche (⌘K / Ctrl+K).
 *
 * Deux familles de résultats :
 *  - la navigation vers les écrans ;
 *  - des réponses calculées à partir de la situation réelle (« combien je
 *    touche ce mois », « quand mon droit se termine »…), qui.navigate() vers la page concernée.
 */
interface Entree {
  id: string;
  titre: string;
  detail?: string;
  /** Mots-clés de recherche (sans accents, en minuscules). */
  mots: string;
  /** Page vers laquelle aller. */
  vers?: string;
  /** Réponse calculée, affichée avant la navigation. */
  reponse?: () => string;
}

const sansAccents = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

export const CommandPalette: React.FC = () => {
  const [ouvert, setOuvert] = useState(false);
  const [requete, setRequete] = useState('');
  const [index, setIndex] = useState(0);
  const [resultat, setResultat] = useState<{ titre: string; texte: string; vers?: string } | null>(null);
  const { data } = useIntermittence();
  const { aujourdHui, sim } = useSituation();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);

  // Ouverture au clavier, partout.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOuvert((v) => !v);
        setRequete('');
        setIndex(0);
        setResultat(null);
      }
      if (e.key === 'Escape') setOuvert(false);
    };
    const surAppel = () => {
      setOuvert(true);
      setRequete('');
      setIndex(0);
      setResultat(null);
    };
    window.addEventListener('keydown', onKey);
    // Ouverture depuis un bouton de l'interface (aucun contexte à partager).
    window.addEventListener('coulisseo:recherche', surAppel);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('coulisseo:recherche', surAppel);
    };
  }, []);

  useEffect(() => {
    if (ouvert) setTimeout(() => inputRef.current?.focus(), 30);
  }, [ouvert]);

  const entrees = useMemo<Entree[]>(() => {
    const aff = sim.affiliation;
    const attente = actionsEnAttente(data.actions);
    const enRetard = attente.filter((a) => {
      const j = joursAvant(a, aujourdHui);
      return j !== null && j < 0;
    });

    return [
      {
        id: 'aj',
        titre: 'Combien je touche par jour',
        detail: 'Allocation journalière brute et nette',
        mots: 'combien touche par jour allocation aj salaire net',
        reponse: () =>
          `Allocation brute ${eur(sim.ajBrute)} · nette ${eur(sim.retenues.net)} (source : ${sim.sourceAJ === 'notifiee' ? 'votre notification' : 'calcul'})`,
      },
      {
        id: 'heures',
        titre: 'Combien d’heures pour le prochain droit',
        detail: 'Écart avec le seuil des 507 h',
        mots: 'heures 507 combien manque seuil affiliation',
        reponse: () =>
          aff.eligible
            ? `Les 507 h sont réunies : ${sim.heuresApres} h au compteur.`
            : `Il manque ${Math.round(aff.heuresManquantes)} h pour ouvrir le droit suivant.`,
      },
      {
        id: 'fin-droit',
        titre: 'Quand mon droit se termine',
        detail: 'Date anniversaire et examen des nouveaux droits',
        mots: 'quand finit expire fin droit anniversaire examen',
        reponse: () =>
          `Le droit court jusqu'au ${formatDateFR(sim.dateAnniversaire)} ; examen des nouveaux droits le ${formatDateFR(sim.examen.dateExamen)}.`,
      },
      {
        id: 'actions',
        titre: 'Mes actions à faire',
        detail: `${attente.length} en attente${enRetard.length ? `, ${enRetard.length} en retard` : ''}`,
        mots: 'actions taches todo a faire urgent',
        reponse: () =>
          attente.length === 0
            ? 'Rien à faire pour le moment.'
            : attente
                .slice(0, 4)
                .map((a) => `• ${a.titre} (${libelle(a.date)})`)
                .join('\n'),
        vers: '/actions',
      },
      {
        id: 'fiscalite',
        titre: 'Que dois-je déclarer',
        detail: 'Frais réels ou abattement, montants ARE, CESU',
        mots: 'declarer declaration fiscalite impots frais cesu are',
        vers: '/fiscalite',
      },
      {
        id: 'reexamen',
        titre: 'Anticiper mon réexamen',
        detail: 'Projection sur 24 mois et scénarios',
        mots: 'anticiper anticipation reexamen projection scenario contrat',
        vers: '/reexamen',
      },
      {
        id: 'dossier',
        titre: 'Préparer mon dossier',
        detail: 'La fiche A4 à imprimer',
        mots: 'dossier imprimer pdf fiche a4 deposer',
        vers: '/dossier',
      },
      {
        id: 'contrats',
        titre: 'Saisir un contrat',
        detail: 'Dates, volume d’heures, salaire brut',
        mots: 'contrat saisir ajouter heures salaire cachet',
        vers: '/contrats',
      },
      {
        id: 'echeances',
        titre: 'Mes échéances',
        detail: 'Actualisation, anniversaire, congés spectacles',
        mots: 'echeances calendrier agenda ics dates',
        vers: '/echeances',
      },
      {
        id: 'tableau',
        titre: 'Tableau de bord',
        detail: 'État du droit et revenus',
        mots: 'tableau bord accueil situation revenus',
        vers: '/',
      },
      {
        id: 'suivi',
        titre: 'Suivi mensuel',
        detail: 'Jours travaillés et ARE versée mois par mois',
        mots: 'suivi mensuel mois are versee jours',
        vers: '/suivi-mensuel',
      },
    ];
  }, [data.actions, sim, aujourdHui]);

  const resultats = useMemo(() => {
    const q = sansAccents(requete.trim());
    if (!q) return entrees.slice(0, 8);
    return entrees.filter((e) => sansAccents(`${e.titre} ${e.detail ?? ''} ${e.mots}`).includes(q));
  }, [requete, entrees]);

  useEffect(() => {
    setIndex(0);
  }, [requete]);

  if (!ouvert) return null;

  const executer = (e: Entree) => {
    if (e.reponse) {
      setResultat({ titre: e.titre, texte: e.reponse(), vers: e.vers });
      return;
    }
    setOuvert(false);
    setResultat(null);
    if (e.vers) navigate(e.vers);
  };

  const surTouche = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setIndex((i) => Math.min(resultats.length - 1, i + 1));
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    }
    if (e.key === 'Enter') {
      e.preventDefault();
      const cible = resultats[index];
      if (cible) executer(cible);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm"
      onClick={() => setOuvert(false)}
      role="dialog"
      aria-modal="true"
      aria-label="Recherche"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface-strong shadow-float"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-line-soft px-4 py-3">
          <Search className="h-4 w-4 text-ink-faint" />
          <input
            ref={inputRef}
            value={requete}
            onChange={(e) => setRequete(e.target.value)}
            onKeyDown={surTouche}
            placeholder="Je cherche… (combien je touche, quand mon droit expire, mes tâches…)"
            className="flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-ink-faint"
            aria-label="Rechercher"
          />
          <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-ink-faint">Échap</kbd>
        </div>

        {resultat && (
          <div className="border-b border-line-soft bg-surface-inset/60 px-4 py-3">
            <div className="text-xs font-semibold uppercase tracking-wide text-lime-300">{resultat.titre}</div>
            <p className="mt-1 whitespace-pre-line text-sm leading-relaxed text-ink">{resultat.texte}</p>
            {resultat.vers && (
              <button
                type="button"
                onClick={() => {
                  navigate(resultat.vers as string);
                  setOuvert(false);
                  setResultat(null);
                }}
                className="mt-2 text-xs text-brand-300 underline underline-offset-2"
              >
                Aller à la page concernée
              </button>
            )}
          </div>
        )}

        {resultats.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-ink-faint">Aucun résultat.</p>
        ) : (
          <ul className="max-h-[50vh] overflow-y-auto py-2">
            {resultats.map((r, i) => (
              <li key={r.id}>
                <button
                  type="button"
                  onMouseEnter={() => setIndex(i)}
                  onClick={() => executer(r)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                    i === index ? 'bg-surface-inset text-ink' : 'text-ink-muted hover:bg-surface-soft'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-ink">{r.titre}</div>
                    {r.detail && <div className="truncate text-xs text-ink-faint">{r.detail}</div>}
                  </div>
                  {i === index && <CornerDownLeft className="h-3.5 w-3.5 text-ink-faint" />}
                  {r.vers && !r.reponse && <ArrowRight className="h-3.5 w-3.5 text-ink-faint" />}
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="border-t border-line-soft px-4 py-2 text-[11px] text-ink-faint">
          ↑ ↓ pour naviguer · Entrée pour ouvrir · ⌘K pour refermer
        </div>
      </div>
    </div>
  );
};

const libelle = (date?: string): string => (date ? formatDateFR(date) : 'sans date');
