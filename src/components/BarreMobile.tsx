import React, { useEffect, useRef, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { Home, List, Calendar, SlidersHorizontal, MoreHorizontal, X } from 'lucide-react';
import { NAV_GROUPES } from './Navigation';

/**
 * Barre de navigation basse (téléphone).
 *
 * La barre latérale n'existe pas sur un écran de 390 px : les quinze
 * entrées tenaient mal, et le pouce n'atteignait pas le haut de l'écran.
 * Ici, quatre destinations principales restent sous le pouce, et le tiroir
 * « Plus » ouvre toutes les autres pages, regroupées comme dans la barre
 * latérale.
 */

/** Les quatre destinations principales, plus le tiroir « Plus ». */
const PRINCIPALES = [
  { to: '/', label: 'Accueil', icon: Home },
  { to: '/contrats', label: 'Contrats', icon: List },
  { to: '/suivi-mensuel', label: 'Suivi', icon: Calendar },
  { to: '/mon-aj', label: 'Droit', icon: SlidersHorizontal },
];

const BarreMobile: React.FC = () => {
  const [ouvert, setOuvert] = useState(false);
  const location = useLocation();
  const refTiroir = useRef<HTMLDivElement>(null);
  const refPlus = useRef<HTMLButtonElement>(null);

  // Changer de page referme le tiroir.
  useEffect(() => {
    setOuvert(false);
  }, [location.pathname]);

  // Le tiroir est un dialogue : focus à l'entrée, piège des tabulations,
  // Échap pour refermer, focus rendu au bouton « Plus ».
  useEffect(() => {
    if (!ouvert) return;
    const elements = () => Array.from(refTiroir.current?.querySelectorAll<HTMLElement>('a[href], button:not([disabled])') ?? []);
    elements()[0]?.focus();

    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setOuvert(false);
        return;
      }
      if (e.key !== 'Tab') return;
      const liste = elements();
      if (!liste.length) return;
      const premier = liste[0];
      const dernier = liste[liste.length - 1];
      if (e.shiftKey && document.activeElement === premier) {
        e.preventDefault();
        dernier.focus();
      } else if (!e.shiftKey && document.activeElement === dernier) {
        e.preventDefault();
        premier.focus();
      }
    };

    document.addEventListener('keydown', auClavier);
    return () => {
      document.removeEventListener('keydown', auClavier);
      refPlus.current?.focus();
    };
  }, [ouvert]);

  return (
    <>
      <nav
        data-testid="barre-mobile"
        aria-label="Navigation principale"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line-soft bg-brand-950/95 backdrop-blur-xl pb-[env(safe-area-inset-bottom)] lg:hidden"
      >
        <ul className="mx-auto flex max-w-lg items-stretch">
          {PRINCIPALES.map(({ to, label, icon: Icon }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `flex min-h-[56px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium transition ${
                    isActive ? 'text-lime-300' : 'text-brand-200/70'
                  }`
                }
              >
                <Icon className="h-5 w-5" />
                {label}
              </NavLink>
            </li>
          ))}
          <li className="flex-1">
            <button
              ref={refPlus}
              type="button"
              onClick={() => setOuvert(true)}
              aria-expanded={ouvert}
              aria-haspopup="dialog"
              className="flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[11px] font-medium text-brand-200/70"
            >
              <MoreHorizontal className="h-5 w-5" />
              Plus
            </button>
          </li>
        </ul>
      </nav>

      {ouvert && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/70 lg:hidden" onClick={() => setOuvert(false)}>
          <div
            ref={refTiroir}
            role="dialog"
            aria-modal="true"
            aria-label="Autres pages"
            className="max-h-[80vh] w-full overflow-y-auto rounded-t-4xl border-t border-line-soft bg-surface-strong p-5 pb-[calc(env(safe-area-inset-bottom)+1rem)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-semibold text-ink">Toutes les pages</p>
              <button
                type="button"
                onClick={() => setOuvert(false)}
                className="rounded-full p-2 text-ink-faint transition hover:bg-white/10"
                aria-label="Fermer la liste des pages"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-4">
              {NAV_GROUPES.map((groupe) => (
                <div key={groupe.titre}>
                  <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-ink-faint">{groupe.titre}</p>
                  <ul className="space-y-0.5">
                    {groupe.pages.map(({ to, label, icon: Icon }) => (
                      <li key={to}>
                        <NavLink
                          to={to}
                          end={to === '/'}
                          className={({ isActive }) =>
                            `flex min-h-[44px] items-center gap-3 rounded-xl px-3 text-sm font-medium transition ${
                              isActive ? 'bg-lime-400/12 text-lime-200' : 'text-ink-muted hover:bg-white/5 hover:text-ink'
                            }`
                          }
                        >
                          <Icon className="h-[18px] w-[18px]" />
                          {label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default BarreMobile;
