import { useEffect, useRef } from 'react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSituation } from '../hooks/useSituation';
import { actionsEnAttente, joursAvant } from '../lib/actions';

/**
 * Rappels navigateur.
 *
 * Contrainte assumée : sans serveur, l'application ne peut pas écrire en
 * arrière-plan. Les notifications sont donc déclenchées **pendant que
 * l'onglet est ouvert** (vérification toutes les 15 minutes et au retour sur
 * l'onglet). Pour un rappel qui fonctionne application fermée, l'export
 * calendrier (page Échéances) reste la solution — il porte un rappel de la
 * veille.
 *
 * Chaque action ne déclenche qu'une seule notification par jour : la clé de
 * dédoublonnage est conservée en mémoire (le sessionStorage survit au
 * rechargement de la page).
 */
const CLE = 'coulisseo:rappels';

interface Journal {
  jour: string;
  vues: string[];
}

const lireJournal = (): Journal => {
  try {
    const brut = sessionStorage.getItem(CLE);
    if (!brut) return { jour: '', vues: [] };
    const j = JSON.parse(brut) as Journal;
    return { jour: j.jour ?? '', vues: Array.isArray(j.vues) ? j.vues : [] };
  } catch {
    return { jour: '', vues: [] };
  }
};

const ecrireJournal = (j: Journal) => {
  try {
    sessionStorage.setItem(CLE, JSON.stringify(j));
  } catch {
    /* sessionStorage indisponible : les rappels réapparaîtront, sans conséquence */
  }
};

export const NotificationManager: React.FC = () => {
  const { data } = useIntermittence();
  const { aujourdHui } = useSituation();
  const enCours = useRef(false);

  useEffect(() => {
    if (!data.notifications.active) return;
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;

    const verifier = () => {
      if (enCours.current) return;
      enCours.current = true;
      try {
        const journal = lireJournal();
        const memeJour = journal.jour === aujourdHui;
        const vues = memeJour ? journal.vues : [];

        const candidates = actionsEnAttente(data.actions).filter((a) => {
          const j = joursAvant(a, aujourdHui);
          return j !== null && j <= data.notifications.joursAvant && !vues.includes(a.id);
        });

        for (const a of candidates.slice(0, 3)) {
          const j = joursAvant(a, aujourdHui);
          try {
            new Notification('Coulisseo — action à faire', {
              body: `${a.titre}${j !== null && j >= 0 ? ` (dans ${j} jour${j > 1 ? 's' : ''})` : ' (échéance dépassée)'}`,
              tag: `coulisseo-${a.id}`,
              icon: 'icon-192.png',
            });
          } catch {
            /* certaines plateformes refusent les notifications hors gesto utilisateur */
          }
          vues.push(a.id);
        }

        if (candidates.length > 0) ecrireJournal({ jour: aujourdHui, vues });
      } finally {
        enCours.current = false;
      }
    };

    verifier();
    const minuteur = window.setInterval(verifier, 15 * 60 * 1000);
    const surRetour = () => {
      if (document.visibilityState === 'visible') verifier();
    };
    document.addEventListener('visibilitychange', surRetour);
    return () => {
      window.clearInterval(minuteur);
      document.removeEventListener('visibilitychange', surRetour);
    };
  }, [data.actions, data.notifications.active, data.notifications.joursAvant, aujourdHui]);

  return null;
};
