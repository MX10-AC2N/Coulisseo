import React, { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';

/**
 * Dialogue de confirmation.
 *
 * Remplace la fenêtre native du navigateur (`window.confirm`) : elle est
 * bloquante, ne suit pas le thème, et n'est pas annoncée par les lecteurs
 * d'écran. Ici, le dialogue est annoncé (`role="dialog"`, `aria-modal`),
 * le focus y est enfermé, Échap annule, et le focus revient sur le bouton
 * qui a ouvert la boîte.
 */
export const DialogueConfirmation: React.FC<{
  titre: string;
  message: React.ReactNode;
  /** Texte du bouton qui confirme l'action. */
  libelleConfirmer?: string;
  onConfirmer: () => void;
  onAnnuler: () => void;
}> = ({ titre, message, libelleConfirmer = 'Confirmer', onConfirmer, onAnnuler }) => {
  const ref = useRef<HTMLDivElement>(null);
  const titreId = useId();
  // les gestionnaires sont stables : le focus ne doit pas revenir au début
  // à chaque rendu du parent.
  const annuler = useRef(onAnnuler);
  const confirmer = useRef(onConfirmer);
  annuler.current = onAnnuler;
  confirmer.current = onConfirmer;

  useEffect(() => {
    const precedent = document.activeElement as HTMLElement | null;
    const elements = () =>
      Array.from(
        ref.current?.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])') ?? []
      ).filter((el) => !el.hasAttribute('disabled'));

    // le focus entre sur le premier bouton (Annuler : action sans risque)
    elements()[0]?.focus();

    const auClavier = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        annuler.current();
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
      precedent?.focus?.();
    };
  }, []);

  return createPortal(
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/70 p-4" onClick={() => annuler.current()}>
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titreId}
        className="w-full max-w-md rounded-4xl border border-line-soft bg-surface-strong p-6 shadow-card-lg"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id={titreId} className="text-lg font-semibold text-ink">
          {titre}
        </h2>
        <div className="mt-2 text-sm leading-relaxed text-ink-muted">{message}</div>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => annuler.current()}>
            Annuler
          </button>
          <button type="button" className="btn-primary" onClick={() => confirmer.current()}>
            {libelleConfirmer}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DialogueConfirmation;
