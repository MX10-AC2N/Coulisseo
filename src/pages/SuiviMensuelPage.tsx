import React, { useState } from 'react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSimulation } from '../hooks/useSimulation';
import { BarChart3, ChevronDown, Table2 } from 'lucide-react';
import { Card, Kpi, Notice, PageHeader, Aide, eur, nb } from '../components/ui';
import TableauDefilant from '../components/TableauDefilant';
import { COEF_NON_INDEMNISABLE, DIVISEUR_JOUR, SEUIL_JOURS_TRAVAIL, cleMois, plafondCumul, type MoisSuivi } from '../lib/calculs';

const MOIS_COURT = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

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

const SuiviMensuelPage: React.FC = () => {
  const { data } = useIntermittence();
  const sim = useSimulation();
  const [aide, setAide] = useState(false);
  const { mois, totaux } = sim.suivi;
  const annexe = data.annexe;
  const courant = cleMois(new Date());
  const max = Math.max(1, ...mois.map((m) => m.net + m.areVersee));

  const cell = (v: number, dec = 0) => (v > 0 ? nb(v, dec) : <span className="text-ink-faint">–</span>);

  return (
    <div className="space-y-6">
      <PageHeader title="Suivi mensuel" accent="mois par mois" description="Ce que vous touchez mois par mois : salaires, jours non indemnisables, franchises et ARE." />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi variant="dark" label="Total net sur le droit" value={eur(totaux.totalNet, 0)} sub="salaires + ARE versée" />
        <Kpi variant="lime" label="ARE versée" value={eur(totaux.areVersee, 0)} sub={`${totaux.joursIndemnises} jours indemnisés`} />
        <Kpi label="Salaires nets" value={eur(totaux.net, 0)} sub={`${nb(totaux.heures, 0)} h travaillées`} />
        <Kpi aide="franchiseCP" label="Délai et franchises" value={`${totaux.delaiAttente + totaux.franchiseCP + totaux.franchiseSal} j`} sub={`délai ${totaux.delaiAttente} · CP ${totaux.franchiseCP} · salaires ${totaux.franchiseSal}`} tone="amber" />
      </div>

      <Card title="Revenus nets par mois" icon={<BarChart3 className="h-4 w-4" />}>
        <div className="flex h-44 items-end gap-1 sm:gap-2.5">
          {mois.map((m) => {
            const hSal = (m.net / max) * 100;
            const hAre = (m.areVersee / max) * 100;
            return (
              <div key={m.cle} className="group flex min-w-0 flex-1 flex-col items-center gap-1" title={`${m.label} — salaires ${eur(m.net, 0)} + ARE ${eur(m.areVersee, 0)}`}>
                <div className="num hidden text-[10px] text-ink-muted group-hover:block">{nb(m.totalNet, 0)}</div>
                <div className="flex h-36 w-full flex-col justify-end overflow-hidden rounded-md bg-surface-muted">
                  <div className="w-full bg-lime-400" style={{ height: `${hAre}%` }} />
                  <div className="w-full bg-brand-600" style={{ height: `${hSal}%` }} />
                </div>
                <div className={`w-full truncate text-center text-[10px] ${m.cle === courant ? 'font-semibold text-brand-300' : 'text-ink-faint'}`}>{MOIS_COURT[m.mois - 1]}</div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex gap-4 text-xs text-ink-muted">
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-lime-400" /> ARE versée
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" /> Salaires nets
          </span>
        </div>
      </Card>

      <Card
        title="Détail"
        icon={<Table2 className="h-4 w-4" />}
        bodyClassName=""
        action={
          <button onClick={() => setAide(!aide)} className="btn-ghost py-1 text-xs">
            Comment c'est calculé <ChevronDown className={`h-3.5 w-3.5 transition ${aide ? 'rotate-180' : ''}`} />
          </button>
        }
      >
        {aide && (
          <ol className="list-inside list-decimal space-y-1 border-b border-line-soft bg-surface-muted px-5 py-4 text-xs text-ink-muted">
            <li>
              Jours de travail = heures / {DIVISEUR_JOUR[annexe]}, quelle que soit la durée réelle des journées. À partir de {SEUIL_JOURS_TRAVAIL[annexe]} jours : pas
              d'ARE ce mois-là.
            </li>
            <li>Jours non indemnisables = ⌊jours de travail × {COEF_NON_INDEMNISABLE[annexe]}⌋, retirés des jours du mois compris dans le droit.</li>
            <li>
              <b>Marge</b> = heures encore possibles avant qu'un jour de plus devienne non indemnisable (un palier tous les{' '}
              {nb(DIVISEUR_JOUR[annexe] / COEF_NON_INDEMNISABLE[annexe], 2)} h).
            </li>
            <li>Puis dans l'ordre : délai d'attente, franchise congés payés, franchise salaires (le forfait non appliqué est reporté).</li>
            <li>
              ARE = jours indemnisés × {eur(sim.ajBrute)}. Salaires + ARE bruts limités à 118 % du plafond de la Sécu ({eur(plafondCumul(new Date().getFullYear()), 0)} en{' '}
              {new Date().getFullYear()}).
            </li>
            <li>
              Versé = ARE × {nb(sim.ratioNetAJ * 100, 1)} % (retenues sociales) − {nb(parseFloat(data.tauxPrelevement) || 0, 2)} % d'impôt. Salaires nets ≈{' '}
              {100 - (parseFloat(data.tauxCotisationsSalaire) || 0)} % du brut.
            </li>
          </ol>
        )}
        <div className="hidden lg:block">
        <TableauDefilant>
          <table className="num w-full min-w-[980px] text-sm">
            <thead className="text-xs font-medium text-ink-faint">
              <tr>
                <th className="px-3 py-2.5 text-left">Mois</th>
                <th className="px-2 py-2.5 text-right">Heures</th>
                <th className="px-2 py-2.5 text-right">Brut</th>
                <th className="px-2 py-2.5 text-right" title={`Heures / ${DIVISEUR_JOUR[annexe]}`}>J. trav.</th>
                <th className="px-2 py-2.5 text-right">
                  <span className="inline-flex items-center gap-1">JNI <Aide terme="jni" /></span>
                </th>
                <th className="px-2 py-2.5 text-right">
                  <span className="inline-flex items-center gap-1">Marge <Aide terme="marge" /></span>
                </th>
                <th className="px-2 py-2.5 text-right">
                  <span className="inline-flex items-center gap-1">Délai <Aide terme="delai" /></span>
                </th>
                <th className="px-2 py-2.5 text-right">
                  <span className="inline-flex items-center gap-1">CP <Aide terme="franchiseCP" /></span>
                </th>
                <th className="px-2 py-2.5 text-right">
                  <span className="inline-flex items-center gap-1">Sal. <Aide terme="franchiseSal" /></span>
                </th>
                <th className="px-2 py-2.5 text-right">J. payés</th>
                <th className="px-2 py-2.5 text-right">
                  <span className="inline-flex items-center gap-1">ARE brute <Aide terme="plafondCumul" /></span>
                </th>
                <th className="px-2 py-2.5 text-right">ARE versée</th>
                <th className="px-3 py-2.5 text-right">Total net</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line-soft">
              {mois.map((m) => {
                const horsDroit = m.joursHorsDroit === m.joursDansMois;
                return (
                  <tr key={m.cle} className={`${horsDroit ? 'text-ink-faint' : ''} ${m.cle === courant ? 'bg-lime-400/10' : 'hover:bg-surface-muted'}`}>
                    <td className="px-3 py-2 text-left">
                      <span className="font-medium">{m.label}</span>
                      <span className="ml-1.5 text-xs text-ink-faint">
                        {m.joursHorsDroit > 0 && !horsDroit ? `${m.joursDansMois - m.joursHorsDroit}/${m.joursDansMois} j` : `${m.joursDansMois} j`}
                        {m.joursArret > 0 && <span className="ml-1 text-amber-400">· {m.joursArret} j arrêt</span>}
                        {m.cle === sim.dateAnniversaire.slice(0, 7) && (
                          <span className="ml-1.5 inline-flex rounded-full bg-lime-400 px-2 py-0.5 text-[10px] font-semibold text-ink" title="Date anniversaire : évitez un contrat spectacle en cours ce jour-là">
                            anniversaire le {Number(sim.dateAnniversaire.slice(8, 10))}
                          </span>
                        )}
                      </span>
                    </td>
                    <td className="px-2 py-2 text-right">{cell(m.heures, 1)}</td>
                    <td className="px-2 py-2 text-right">{cell(m.brut, 0)}</td>
                    <td className="px-2 py-2 text-right">{cell(m.joursTravail, 1)}</td>
                    <td className="px-2 py-2 text-right">
                      {m.seuilAtteint ? <span className="rounded bg-rose-400/12 px-1.5 text-xs font-medium text-rose-400">seuil</span> : cell(m.joursNonIndemnisables)}
                    </td>
                    <td className={`px-2 py-2 text-right text-xs ${!horsDroit && m.margeHeures < 2 ? 'font-semibold text-amber-400' : 'text-ink-muted'}`}>
                      {horsDroit || m.seuilAtteint ? '' : `${nb(m.margeHeures, 1)} h`}
                    </td>
                    <td className="px-2 py-2 text-right text-amber-400">{cell(m.delaiAttente)}</td>
                    <td className="px-2 py-2 text-right text-amber-400">{cell(m.franchiseCP)}</td>
                    <td className="px-2 py-2 text-right text-amber-400">{cell(m.franchiseSal)}</td>
                    <td className="px-2 py-2 text-right font-medium">{cell(m.joursIndemnises)}</td>
                    <td className="px-2 py-2 text-right">
                      {cell(m.areBrute, 0)}
                      {m.plafondApplique && (
                        <span className="ml-1 text-amber-400" title="Plafond de cumul salaires + ARE atteint">
                          *
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right text-brand-300">{cell(m.areVersee, 0)}</td>
                    <td className="px-3 py-2 text-right font-semibold">{m.totalNet > 0 ? eur(m.totalNet, 0) : <span className="text-ink-faint">–</span>}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="border-t border-line-strong font-semibold">
              <tr>
                <td className="px-3 py-2.5 text-left">Total</td>
                <td className="px-2 py-2.5 text-right">{nb(totaux.heures, 0)}</td>
                <td className="px-2 py-2.5 text-right">{nb(totaux.brut, 0)}</td>
                <td className="px-2 py-2.5 text-right">{nb(totaux.joursTravail, 1)}</td>
                <td colSpan={2}></td>
                <td className="px-2 py-2.5 text-right">{totaux.delaiAttente}</td>
                <td className="px-2 py-2.5 text-right">{totaux.franchiseCP}</td>
                <td className="px-2 py-2.5 text-right">{totaux.franchiseSal}</td>
                <td className="px-2 py-2.5 text-right">{totaux.joursIndemnises}</td>
                <td className="px-2 py-2.5 text-right">{nb(totaux.areBrute, 0)}</td>
                <td className="px-2 py-2.5 text-right">{nb(totaux.areVersee, 0)}</td>
                <td className="px-3 py-2.5 text-right">{eur(totaux.totalNet, 0)}</td>
              </tr>
            </tfoot>
          </table>
        </TableauDefilant>
        </div>

        {/* Cartes : la version telephone du detail mois par mois. */}
        <ul className="space-y-4 px-1 lg:hidden" data-testid="suivi-cartes">
          {mois.map((m) => (
            <CarteMois
              key={m.cle}
              m={m}
              courant={m.cle === courant}
              anniversaire={m.cle === sim.dateAnniversaire.slice(0, 7)}
              jourAnniversaire={Number(sim.dateAnniversaire.slice(8, 10))}
            />
          ))}
        </ul>
      </Card>

      {(mois.some((m) => m.plafondApplique) || sim.suivi.franchiseCPRestante > 0 || sim.suivi.franchiseSalRestante > 0) && (
        <Notice tone="warn">
          {mois.some((m) => m.plafondApplique) && <p>* Plafond de cumul salaires + ARE atteint : l'ARE du mois est réduite.</p>}
          {(sim.suivi.franchiseCPRestante > 0 || sim.suivi.franchiseSalRestante > 0) && (
            <p>
              Franchises non consommées à la date anniversaire ({sim.suivi.franchiseCPRestante} j CP, {sim.suivi.franchiseSalRestante} j salaires) : un trop-perçu
              équivalent vous serait réclamé.
            </p>
          )}
        </Notice>
      )}
    </div>
  );
};

export default SuiviMensuelPage;
