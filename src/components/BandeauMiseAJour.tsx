import React, { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';

/**
 * Bandeau « une nouvelle version est disponible ».
 *
 * Le service worker attend d'être activé : on ne recharge jamais la page
 * tout seul, pour ne pas perdre une saisie en cours. L'utilisateur valide.
 */
const BandeauMiseAJour: React.FC = () => {
  const [aReloader, setAReloader] = useState(false);

  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;

    const controllerchange = () => window.location.reload();
    navigator.serviceWorker.addEventListener('controllerchange', controllerchange);

    const surMiseAJour = (reg: ServiceWorkerRegistration) => {
      // Un worker est en attente : une version plus récente est prête.
      if (reg.waiting && navigator.serviceWorker.controller) {
        setAReloader(true);
        return;
      }
      reg.addEventListener('updatefound', () => {
        const nouveau = reg.installing;
        if (!nouveau) return;
        nouveau.addEventListener('statechange', () => {
          if (nouveau.state === 'installed' && navigator.serviceWorker.controller) {
            setAReloader(true);
          }
        });
      });
    };

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg) surMiseAJour(reg);
    });

    // Recherche périodique d'une mise à jour (toutes les 30 minutes).
    const interval = window.setInterval(() => {
      navigator.serviceWorker.getRegistration().then((reg) => reg?.update());
    }, 30 * 60 * 1000);

    return () => {
      navigator.serviceWorker.removeEventListener('controllerchange', controllerchange);
      window.clearInterval(interval);
    };
  }, []);

  if (!aReloader) return null;

  const recharger = () => {
    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg?.waiting) {
        reg.waiting.postMessage({ type: 'SKIP_WAITING' });
        // Filet de sécurité : si le message ne suffit pas, on recharge quand même.
        window.setTimeout(() => window.location.reload(), 1200);
      } else {
        window.location.reload();
      }
    });
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 border-t border-lime-300/25 bg-brand-900/95 px-4 py-3 text-sm text-ink shadow-card backdrop-blur-xl"
    >
      <span>Une nouvelle version de Coulisseo est prête.</span>
      <button type="button" onClick={recharger} className="btn-lime px-3 py-1.5 text-xs">
        <RefreshCw className="h-3.5 w-3.5" />
        Recharger
      </button>
    </div>
  );
};

export default BandeauMiseAJour;
