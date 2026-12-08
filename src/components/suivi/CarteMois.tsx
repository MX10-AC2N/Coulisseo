import React from 'react';
import { eur, nb } from '../ui';
import type { MoisSuivi } from '../../lib/calculs';

/**
 * Version telephone du detail mois par mois.
 *
 * Le tableau a treize colonnes reste pour le poste de travail ; sur telephone,
 * chaque mois devient une carte : les chiffres qui comptent (jours payes, ARE
 * versee, total net) en tete, le reste en dessous.
 */
const CarteMois: React.FC<{
  m: MoisSuivi;
  /** Mois en cours : la carte est mise en avant. */
  courant: boolean;
  /** Mois de la date anniversaire. */
  anniversaire: boolean;
  jourAnniversaire: number;
}> = ({ m, courant, anniversaire, jourAnniversaire }) => {
  const horsDroit = m.joursHorsDroit === m.joursDansMois;
  const cell = (v: number, dec = 0) => (v > 0 ? nb(v, dec) : <span className="text-ink-faint">–</span>);
  const detail = (libelle: string, valeur: React.ReactNode) => (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-ink-faint">{libelle}</dt>
      <dd className="num mt-0.5 text-sm font-medium text-ink">{valeur}</dd>
    </div>
  );

  return (
    <li className={`rounded-2xl border p-4 ${courant ? 'border-lime-400/40 bg-lime-400/5' : 'border-line-soft bg-surface-soft'}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold capitalize text-ink">{m.label}</p>
          <p className="mt-0.5 text-xs text-ink-faint">
            {m.joursHorsDroit > 0 && !horsDroit ? `${m.joursDansMois - m.joursHorsDroit}/${m.joursDansMois} j` : `${m.joursDansMois} j`}
            {m.joursArret > 0 && <span className="ml-1 text-amber-400">· {m.joursArret} j arrêt</span>}
          </p>
          {anniversaire && (
            <span className="mt-1.5 inline-flex rounded-full bg-lime-400 px-2 py-0.5 text-[10px] font-semibold text-ink">
              anniversaire le {jourAnniversaire}
            </span>
          )}
        </div>
        <p className="num text-right">
          <span className="block text-sm font-semibold text-brand-300">{m.totalNet > 0 ? eur(m.totalNet, 0) : '–'}</span>
          <span className="block text-[11px] text-ink-faint">net du mois</span>
        </p>
      </div>

      <div className="mt-3 flex items-baseline justify-between gap-3 border-t border-line-soft pt-3">
        <p className="num text-sm">
          <span className="font-semibold text-ink">{cell(m.joursIndemnises)}</span>
          <span className="ml-1 text-xs text-ink-faint">jours payés</span>
        </p>
        <p className="num text-sm">
          <span className="font-semibold text-brand-300">{eur(m.areVersee, 0)}</span>
          <span className="ml-1 text-xs text-ink-faint">ARE versée</span>
        </p>
      </div>

      <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 border-t border-line-soft pt-3">
        {detail('Heures', <>{cell(m.heures, 1)} h</>)}
        {detail('Brut', eur(m.brut, 0))}
        {detail('J. trav.', cell(m.joursTravail, 1))}
        {detail(
          'J. non indemnisables',
          m.seuilAtteint ? (
            <span className="rounded bg-rose-400/12 px-1.5 text-xs font-medium text-rose-400">seuil</span>
          ) : (
            cell(m.joursNonIndemnisables)
          )
        )}
        {detail(
          'Marge',
          horsDroit || m.seuilAtteint ? (
            <span className="text-ink-faint">–</span>
          ) : (
            <span className={m.margeHeures < 2 ? 'font-semibold text-amber-400' : ''}>{nb(m.margeHeures, 1)} h</span>
          )
        )}
        {detail(
          'Délai',
          m.delaiAttente > 0 ? <span className="text-amber-400">{m.delaiAttente} j</span> : <span className="text-ink-faint">–</span>
        )}
        {detail(
          'Franchises',
          m.franchiseCP + m.franchiseSal > 0 ? (
            <span className="text-amber-400">
              {m.franchiseCP > 0 && `CP ${m.franchiseCP}`}
              {m.franchiseCP > 0 && m.franchiseSal > 0 && ' · '}
              {m.franchiseSal > 0 && `Sal. ${m.franchiseSal}`}
            </span>
          ) : (
            <span className="text-ink-faint">–</span>
          )
        )}
        {detail(
          'ARE brute',
          <>
            {cell(m.areBrute, 0)}
            {m.plafondApplique && (
              <span className="ml-1 text-amber-400" title="Plafond de cumul salaires + ARE atteint">
                *
              </span>
            )}
          </>
        )}
      </dl>
    </li>
  );
};

export default CarteMois;
