import React from 'react';
import { MoveHorizontal } from 'lucide-react';

/**
 * Tableau large sur téléphone.
 *
 * Certains tableaux restent trop larges (historique, detail des droits) : les
 * transformer en cartes pour chacun serait long et pesant. On les laisse
 * défiler, mais on le dit, et on montre où le contenu continue : sans cela,
 * l'utilisateur croit que le tableau s'arrète.
 */
const TableauDefilant: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={className}>
    <p className="mb-1.5 flex items-center gap-1.5 text-[11px] text-ink-faint lg:hidden">
      <MoveHorizontal className="h-3.5 w-3.5" />
      Faites glisser le tableau pour voir toutes les colonnes
    </p>
    <div className="relative">
      <div className="overflow-x-auto">{children}</div>
      {/* Ombre de bord : signale qu'il reste des colonnes à droite. */}
      <div className="pointer-events-none absolute inset-y-0 right-0 w-6 bg-gradient-to-l from-canvas/80 to-transparent lg:hidden" aria-hidden="true" />
    </div>
  </div>
);

export default TableauDefilant;
