import React from 'react';
import { Search } from 'lucide-react';

/** Bouton qui ouvre la palette de recherche (⌘K). */
export const BoutonRecherche: React.FC<{ className?: string; compact?: boolean }> = ({ className = '', compact }) => (
  <button
    type="button"
    onClick={() => window.dispatchEvent(new CustomEvent('coulisseo:recherche'))}
    className={`btn-icon flex items-center gap-2 rounded-lg border border-line bg-surface-soft px-2.5 py-1.5 text-xs text-ink-faint transition hover:border-brand-400 hover:text-ink-muted ${className}`}
    aria-label="Rechercher ⌘K dans l’application (Ctrl+K)"
  >
    <Search className="h-3.5 w-3.5" />
    {!compact && (
      <>
        <span className="hidden sm:inline">Rechercher</span>
        <kbd className="hidden rounded border border-line px-1 py-0.5 text-[10px] lg:inline">⌘K</kbd>
      </>
    )}
  </button>
);
