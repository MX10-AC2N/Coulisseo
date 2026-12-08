import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { Aide } from './ui';
import type { TermeGlossaire } from '../lib/glossaire';

/**
 * Detail d'un calcul, replie par defaut.
 *
 * Un intermittent verifie ses montants sur son courrier France Travail : un
 * resultat s'affiche, mais sa decomposition rassure. Ce composant montre les
 * etapes du calcul, sans noyer la page sous le detail.
 */
export interface EtapeCalcul {
  /** Intitule de l'etape. */
  libelle: string;
  /** Valeur affichee a droite : montant, nombre, etat. */
  valeur?: React.ReactNode;
  /** Explication : regle appliquee, reference au guide. */
  detail?: React.ReactNode;
}

export const DetailCalcul: React.FC<{
  /** Intitule du bloc. */
  titre: string;
  /** Les etapes, dans l'ordre du calcul. */
  etapes: EtapeCalcul[];
  /** Terme du glossaire a rappeler. */
  terme?: TermeGlossaire;
  /** Ouvert des le depart. */
  ouvert?: boolean;
  className?: string;
}> = ({ titre, etapes, terme, ouvert = false, className = '' }) => {
  const [deploye, setDeploye] = useState(ouvert);
  const classe = 'rounded-2xl border border-line-soft bg-surface-soft ' + className;

  return (
    <div className={classe}>
      {/* Le bouton d'aide du glossaire est a cote du boutonplier, pas dedans :
          un bouton dans un bouton est un HTML invalide, et le nom accessible
          du pli prenait le mot « Explication ». */}
      <div className="flex items-center gap-1 px-4 py-3">
        <button
          type="button"
          onClick={() => setDeploye((d) => !d)}
          aria-expanded={deploye}
          className="flex flex-1 items-center gap-2 text-left"
        >
          <span className="text-sm font-medium text-ink-muted">{titre}</span>
          <ChevronDown
            className={'ml-auto h-4 w-4 shrink-0 text-ink-faint transition ' + (deploye ? 'rotate-180' : '')}
            aria-hidden="true"
          />
        </button>
        {terme && <Aide terme={terme} />}
      </div>
      {deploye && (
        <dl className="divide-y divide-line-soft border-t border-line-soft px-4 py-1 text-sm">
          {etapes.map((e, i) => (
            <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2.5">
              <dt className="text-ink-muted">
                {e.libelle}
                {e.detail && <span className="mt-0.5 block text-xs leading-relaxed text-ink-faint">{e.detail}</span>}
              </dt>
              {e.valeur !== undefined && <dd className="num shrink-0 text-right font-medium text-ink">{e.valeur}</dd>}
            </div>
          ))}
        </dl>
      )}
    </div>
  );
};

export default DetailCalcul;
