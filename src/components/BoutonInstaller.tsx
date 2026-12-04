import React, { useEffect, useState } from 'react';
import { Download } from 'lucide-react';

/**
 * Bouton d'installation de l'application (PWA).
 *
 * Le navigateur n'expose l'invite d'installation que sur Chromium et
 * descendants (`beforeinstallprompt`). Sur iOS et Safari, l'ajout à l'écran
 * d'accueil se fait à la main : on l'explique dans une notice au lieu de
 * proposer un bouton qui ne ferait rien.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const estSafari = (): boolean => {
  const ua = navigator.userAgent;
  return /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
};

const estInstallee = (): boolean =>
  window.matchMedia('(display-mode: standalone)').matches ||
  (window.navigator as unknown as { standalone?: boolean }).standalone === true;

const BoutonInstaller: React.FC<{ compact?: boolean }> = ({ compact }) => {
  const [invite, setInvite] = useState<BeforeInstallPromptEvent | null>(null);
  const [manuel, setManuel] = useState(false);

  useEffect(() => {
    if (estInstallee()) return;
    const sur = (e: Event) => {
      e.preventDefault();
      setInvite(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', sur);
    return () => window.removeEventListener('beforeinstallprompt', sur);
  }, []);

  // Ni invitation disponible, ni Safari : on n'affiche rien.
  if (estInstallee()) return null;

  if (!invite && !estSafari()) return null;

  const installer = async () => {
    if (invite) {
      await invite.prompt();
      await invite.userChoice;
      setInvite(null);
      return;
    }
    setManuel(true);
  };

  const cls = compact
    ? 'btn-icon flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-brand-200 hover:bg-white/10 hover:text-white'
    : 'flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-brand-200 hover:bg-white/10 hover:text-white';

  return (
    <>
      <button type="button" onClick={installer} className={cls} title="Installer Coulisseo comme application">
        <Download className="h-4 w-4" />
        <span className={compact ? 'sr-only sm:not-sr-only' : ''}>Installer l’application</span>
      </button>
      {manuel && (
        <div
          role="dialog"
          aria-label="Installer l'application"
          className="rounded-xl border border-line-soft bg-surface-strong p-3 text-xs text-ink-muted"
        >
          <p className="font-semibold text-ink">Ajouter à l’écran d’accueil</p>
          <ol className="mt-1.5 list-decimal space-y-0.5 pl-4">
            <li>Touchez le bouton Partager (iOS).</li>
            <li>Choisissez « Sur l’écran d’accueil ».</li>
            <li>Confirmez avec « Ajouter ».</li>
          </ol>
          <button type="button" className="mt-2 text-ink-faint underline underline-offset-2" onClick={() => setManuel(false)}>
            Fermer
          </button>
        </div>
      )}
    </>
  );
};

export default BoutonInstaller;
