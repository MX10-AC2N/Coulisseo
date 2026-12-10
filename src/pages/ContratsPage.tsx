import React from 'react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSimulation } from '../hooks/useSimulation';
import { Plus, Trash2, AlertTriangle, Info, Copy } from 'lucide-react';
import { Card, Kpi, Notice, Badge, PageHeader, Aide, eur, nb } from '../components/ui';
import { TYPES, GROUPES } from '../lib/typesContrat';
import ExamenAnniversaire from '../components/ExamenAnniversaire';
import ImportActiviteCard from '../components/ImportActiviteCard';
import {
  heuresContrat,
  estSpectacle,
  PLAFOND_HEURES_MOIS,
  PLAFOND_ENSEIGNEMENT,
  PLAFOND_ENSEIGNEMENT_50_ANS,
  formatDateFR,
  type TypeContrat,
  type Annexe,
  type Contrat,
} from '../lib/calculs';

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/**
 * Un contrat en carte : la version mobile de la ligne de tableau.
 *
 * La grille compte neuf colonnes et dépasse largement la largeur d'un
 * téléphone : sur petit écran, les champs sont empilés, chacun avec son
 * étiquette, pour que rien ne soit hors de portée du doigt.
 */
/**
 * Duplique un contrat : meme employeur, meme volume, meme brut, memes dates.
 *
 * Un contrat se reproduit souvent (une saison, une serie de dates) : dupliquer
 * evite de ressaisir six champs, il ne reste qu'a ajuster les dates.
 */
const dupliquerContrat = (c: Contrat, ajouter: (liste: Partial<Contrat>[]) => void) => {
  ajouter([
    {
      date: c.date,
      dateFin: c.dateFin,
      employeur: c.employeur,
      type: c.type,
      nombre: c.nombre,
      brut: c.brut,
      annexe: c.annexe,
      joursTravaille: c.joursTravaille,
    },
  ]);
};

const CarteContrat: React.FC<{
  c: Contrat;
  t: (typeof TYPES)[TypeContrat];
  heures: number;
  compte: boolean;
  inPRA: boolean;
  multiAnnexe: boolean;
}> = ({ c, t, heures, compte, inPRA, multiAnnexe }) => {
  const { updateContrat, removeContrat, addContrats } = useIntermittence();
  const dupliquer = (contrat: Contrat) => dupliquerContrat(contrat, addContrats);
  const etiquette = 'block text-[11px] font-medium uppercase tracking-wide text-ink-faint';

  return (
    <li
      data-testid="contrat-carte"
      className={`rounded-2xl border border-line-soft bg-surface-soft p-3 ${compte && !inPRA ? 'opacity-70' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{c.employeur || 'Nouveau contrat'}</p>
          <p className="mt-0.5 text-xs text-ink-faint">
            {formatDateFR(c.date)}
            {c.dateFin ? ` → ${formatDateFR(c.dateFin)}` : ''}
          </p>
        </div>
        <span
          className={`num inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            !compte ? 'bg-surface-strong text-ink-faint line-through' : inPRA ? 'bg-lime-400/15 text-ink' : 'bg-surface-strong text-ink-muted'
          }`}
          title={!compte ? 'Ne compte pas pour les 507 h' : inPRA ? 'Compte pour les 507 h du prochain droit' : 'Hors période de référence'}
        >
          {nb(heures, 1)} h
        </span>
        <button
          type="button"
          onClick={() => dupliquer(c)}
          aria-label={`Dupliquer le contrat ${c.employeur || ''}`}
          title="Dupliquer ce contrat"
          className="btn-icon rounded-full p-1.5 text-ink-faint transition hover:bg-lime-400/12 hover:text-lime-200"
        >
          <Copy className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => removeContrat(c.id)}
          aria-label={`Supprimer le contrat ${c.employeur || ''}`}
          className="btn-icon rounded-full p-1.5 text-ink-faint transition hover:bg-rose-400/12 hover:text-rose-400"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        <label className={etiquette}>
          Du
          <input
            type="date"
            value={c.date}
            onChange={(e) => updateContrat(c.id, 'date', e.target.value)}
            className="input-sm mt-1"
          />
        </label>
        <label className={etiquette}>
          Au
          <input
            type="date"
            value={c.dateFin ?? ''}
            min={c.date}
            onChange={(e) => updateContrat(c.id, 'dateFin', e.target.value || undefined)}
            className="input-sm mt-1"
          />
        </label>
        <label className={`${etiquette} col-span-2`}>
          Employeur
          <input
            type="text"
            value={c.employeur}
            onChange={(e) => updateContrat(c.id, 'employeur', e.target.value)}
            className="input-sm mt-1"
            list="coulisseo-employeurs"
            autoComplete="off"
            placeholder={c.type === 'Arret' ? 'Motif (facultatif)' : c.type === 'Formation' ? 'Organisme' : 'Employeur'}
          />
        </label>
        <label className={etiquette}>
          Type
          <select
            value={c.type}
            onChange={(e) => updateContrat(c.id, 'type', e.target.value as TypeContrat)}
            className="input-sm mt-1"
            title={t.aide}
            aria-label="Type de contrat"
          >
            {GROUPES.map((gr) => (
              <optgroup key={gr} label={gr}>
                {(Object.keys(TYPES) as TypeContrat[])
                  .filter((k) => TYPES[k].groupe === gr)
                  .map((k) => (
                    <option key={k} value={k}>
                      {TYPES[k].court}
                    </option>
                  ))}
              </optgroup>
            ))}
          </select>
        </label>
        {multiAnnexe && (
          <label className={etiquette}>
            Annexe
            {estSpectacle(c) ? (
              <select
                value={c.annexe ?? 'A8'}
                onChange={(e) => updateContrat(c.id, 'annexe', e.target.value as Annexe)}
                className="input-sm mt-1"
              >
                <option value="A8">A8</option>
                <option value="A10">A10</option>
              </select>
            ) : (
              <span className="mt-1 block text-sm text-ink-faint">—</span>
            )}
          </label>
        )}
        <label className={etiquette}>
          {t.aNombre ? `Nombre (${t.unite})` : 'Volume'}
          {t.aNombre ? (
            <input
              type="number"
              inputMode="decimal"
              value={c.nombre}
              min="0"
              step={c.type === 'Cachet' || c.type === 'Arret' ? 1 : 0.5}
              onChange={(e) => updateContrat(c.id, 'nombre', Math.max(0, parseFloat(e.target.value) || 0))}
              className="input-sm mt-1 text-right"
            />
          ) : (
            <span className="mt-1 block text-sm text-ink-faint">calculé</span>
          )}
        </label>
        <label className={etiquette}>
          Jours (AEM)
          <input
            type="number"
            inputMode="decimal"
            min={0}
            value={c.joursTravaille ?? ''}
            placeholder="—"
            onChange={(e) =>
              updateContrat(c.id, 'joursTravaille', e.target.value === '' ? undefined : Math.max(0, parseFloat(e.target.value) || 0))
            }
            className="input-sm mt-1 text-right"
            aria-label={`Jours de l’AEM du contrat ${c.employeur || ''}`}
          />
        </label>
        <label className={etiquette}>
          Brut (€)
          {t.aBrut ? (
            <input
              type="number"
              inputMode="decimal"
              value={c.brut}
              min="0"
              step="0.01"
              onChange={(e) => updateContrat(c.id, 'brut', Math.max(0, parseFloat(e.target.value) || 0))}
              className="input-sm mt-1 text-right"
            />
          ) : (
            <span className="mt-1 block text-sm text-ink-faint">—</span>
          )}
        </label>
      </div>

      {t.aBrut && heures > 0 && (
        <p className="num mt-2 text-right text-[11px] text-ink-faint">{nb(c.brut / heures, 1)} €/h</p>
      )}
    </li>
  );
};

const ContratsPage: React.FC = () => {
  const { data, updateContrat, addContrat, removeContrat, addContrats } = useIntermittence();
  const dupliquer = (contrat: Contrat) => dupliquerContrat(contrat, addContrats);
  const sim = useSimulation();
  const { affiliation: aff } = sim;
  const dansPRA = new Set(aff.contrats.map((c) => c.id));
  const contrats = [...data.contrats].sort((a, b) => b.date.localeCompare(a.date));
  const margeParMois = new Map(sim.suivi.mois.map((m) => [m.cle, m]));
  const plafondEns = data.plus50ans ? PLAFOND_ENSEIGNEMENT_50_ANS : PLAFOND_ENSEIGNEMENT;
  const nbCols = data.multiAnnexe ? 10 : 9;
  // Employeurs deja saisis : ils sont proposes dans les champs (gain de saisie).
  const employeursConnus = [...new Set(data.contrats.map((c) => c.employeur).filter(Boolean))].sort();

  const groupes: { cle: string; items: typeof contrats }[] = [];
  for (const c of contrats) {
    const cle = c.date.slice(0, 7);
    const g = groupes[groupes.length - 1];
    if (g && g.cle === cle) g.items.push(c);
    else groupes.push({ cle, items: [c] });
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Contrats"
        accent="et heures"
        description={
          <>
            Spectacle, autres activités et périodes assimilées. Les 507 h sont recherchées du <b>{formatDateFR(aff.periode.debut)}</b> au{' '}
            <b>{formatDateFR(aff.periode.fin)}</b>.
          </>
        }
        actions={
          <button onClick={addContrat} className="btn-primary">
            <Plus className="h-4 w-4" /> Ajouter
          </button>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi
          variant="dark"
          aide="h507"
          label={sim.heuresApres ? 'Heures pour le prochain droit' : 'Heures pour les 507 h'}
          value={`${nb(aff.heuresAffiliation, 1)} h`}
          sub={`${sim.heuresApres ? `depuis le ${formatDateFR(aff.periode.debut)} · ` : ''}${aff.eligible ? 'seuil atteint' : `il manque ${nb(aff.heuresManquantes, 1)} h`}`}
        />
        <Kpi aide="nht" label="Heures pour l'AJ" value={`${nb(aff.nht, 1)} h`} sub={aff.heuresArret > 0 ? `dont ${nb(aff.heuresArret)} h d'arrêt` : 'spectacle'} />
        <Kpi
          aide="sr"
          label="Salaire de référence"
          value={eur(aff.sr, 0)}
          sub={aff.sr !== aff.srBrut ? `aménagé (arrêt) · ${eur(aff.srBrut, 0)} réels` : 'bruts spectacle'}
        />
        <Kpi
          aide="enseignement"
          label="Cours et formation"
          value={`${nb(aff.heuresEnseignementRetenues + aff.heuresFormationRetenues, 1)} h`}
          sub={`cours ${nb(aff.heuresEnseignement, 1)} h (max ${plafondEns}) · formation ${nb(aff.heuresFormation, 1)} h`}
        />
      </div>

      <ExamenAnniversaire compact />

      {aff.moisPlafonnes.length > 0 && (
        <Notice tone="warn" icon={<AlertTriangle className="h-4 w-4" />}>
          Plafond mensuel appliqué ({PLAFOND_HEURES_MOIS[data.annexe]} h{data.annexe === 'A8' ? ', 250 h avec plusieurs employeurs' : ' = 28 cachets'}) sur{' '}
          {aff.moisPlafonnes.join(', ')} : {nb(aff.nht - aff.heuresArret, 1)} h retenues au lieu de {nb(aff.heuresBrutes, 1)}.
        </Notice>
      )}

      <Card bodyClassName="px-2 pb-4 pt-2 sm:px-3">
        {/* Grille : à partir de lg. En dessous, les contrats sont en cartes. */}
        <div className="hidden overflow-x-auto lg:block">
          <table className={`w-full text-sm ${data.multiAnnexe ? 'min-w-[900px]' : 'min-w-[820px]'}`}>
            <thead className="whitespace-nowrap text-left text-xs font-medium text-ink-faint">
              <tr>
                <th className="px-2 py-3">Début</th>
                <th className="px-2 py-3">Fin</th>
                <th className="px-2 py-3">Employeur</th>
                <th className="px-2 py-3">Type</th>
                {data.multiAnnexe && <th className="px-2 py-3">Annexe</th>}
                <th className="px-2 py-3 text-right">Nombre</th>
                <th className="px-2 py-3">
                  <span className="inline-flex items-center gap-1">
                    Jours (AEM)
                    <Aide texte="Jours de travail effectifs indiqués sur votre AEM. C’est cette valeur qui sert à la franchise congés payés : le guide retient les jours de l’AEM, et non un nombre de jours déduit des heures." />
                  </span>
                </th>
                <th className="px-2 py-3 text-right">Brut (€)</th>
                <th className="px-2 py-3 text-right">
                  <span className="inline-flex items-center gap-1">
                    Heures
                    <Aide texte="Vert : compte pour les 507 h du prochain droit. Gris : hors période, ou déjà utilisé pour ouvrir votre droit en cours. Barré : ne compte pas pour les 507 h (hors spectacle, non salarié). En dessous, le taux horaire brut." />
                  </span>
                </th>
                <th className="w-10 px-2 py-3"></th>
              </tr>
            </thead>
            {groupes.map((g) => {
              const [annee, mois] = g.cle.split('-').map(Number);
              const m = margeParMois.get(g.cle);
              const activites = g.items.filter((c) => c.type !== 'Arret' && c.type !== 'Formation');
              const heuresMois = activites.reduce((a, c) => a + heuresContrat(c), 0);
              const brutMois = activites.reduce((a, c) => a + c.brut, 0);
              return (
                <tbody key={g.cle} className="border-t border-line-soft">
                  <tr>
                    <td colSpan={nbCols} className="px-3 pb-1.5 pt-4 text-xs text-ink-muted">
                      <span className="text-sm font-semibold capitalize text-ink">
                        {MOIS[mois - 1]} {annee}
                      </span>
                      <span className="num ml-3">
                        {nb(heuresMois, 1)} h · {eur(brutMois, 0)}
                      </span>
                      {m && m.joursHorsDroit < m.joursDansMois && (
                        <span className="ml-3">
                          {m.seuilAtteint ? (
                            <Badge tone="red">seuil de jours atteint : pas d'ARE ce mois</Badge>
                          ) : (
                            <>
                              {m.joursNonIndemnisables} j non indemnisables · <span className="text-ink-muted">encore {nb(m.margeHeures, 1)} h avant d'en perdre un de plus</span>
                            </>
                          )}
                        </span>
                      )}
                    </td>
                  </tr>
                  {g.items.map((c) => {
                    const t = TYPES[c.type];
                    const heures = heuresContrat(c);
                    const compte = c.type !== 'RegimeGeneral' && c.type !== 'NonSalarie';
                    const inPRA = compte && dansPRA.has(c.id);
                    return (
                      <tr key={c.id} className={`group hover:bg-surface-muted ${compte && !inPRA ? 'text-ink-faint' : ''}`}>
                        <td className="px-2 py-1.5">
                          <input
                            type="date"
                            value={c.date}
                            onChange={(e) => updateContrat(c.id, 'date', e.target.value)}
                            className="input-sm w-[126px] px-2"
                            aria-label={`Début du contrat ${c.employeur || ''}`}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="date"
                            value={c.dateFin ?? ''}
                            min={c.date}
                            onChange={(e) => updateContrat(c.id, 'dateFin', e.target.value || undefined)}
                            className="input-sm w-[126px] px-2"
                            title="Facultatif : répartit le contrat sur plusieurs mois"
                            aria-label={`Fin du contrat ${c.employeur || ''}`}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="text"
                            value={c.employeur}
                            onChange={(e) => updateContrat(c.id, 'employeur', e.target.value)}
                            className="input-sm w-full min-w-[120px]"
                            list="coulisseo-employeurs"
                            autoComplete="off"
                            placeholder={c.type === 'Arret' ? 'Motif (facultatif)' : c.type === 'Formation' ? 'Organisme' : 'Employeur'}
                            aria-label="Employeur du contrat"
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          <select
                            value={c.type}
                            onChange={(e) => updateContrat(c.id, 'type', e.target.value as TypeContrat)}
                            className="input-sm w-[124px]"
                            title={t.aide}
                            aria-label="Type de contrat"
                          >
                            {GROUPES.map((gr) => (
                              <optgroup key={gr} label={gr}>
                                {(Object.keys(TYPES) as TypeContrat[])
                                  .filter((k) => TYPES[k].groupe === gr)
                                  .map((k) => (
                                    <option key={k} value={k}>
                                      {TYPES[k].court}
                                    </option>
                                  ))}
                              </optgroup>
                            ))}
                          </select>
                        </td>
                        {data.multiAnnexe && (
                          <td className="px-2 py-1.5">
                            {estSpectacle(c) ? (
                              <select value={c.annexe ?? data.annexe} onChange={(e) => updateContrat(c.id, 'annexe', e.target.value as Annexe)} className="input-sm w-20">
                                <option value="A8">A8</option>
                                <option value="A10">A10</option>
                              </select>
                            ) : (
                              <span className="text-ink-faint">—</span>
                            )}
                          </td>
                        )}
                        <td className="px-2 py-1.5">
                          {t.aNombre ? (
                            <div className="flex items-center justify-end gap-1">
                              <input
                                type="number"
                                inputMode="decimal"
                                value={c.nombre}
                                onChange={(e) => updateContrat(c.id, 'nombre', Math.max(0, parseFloat(e.target.value) || 0))}
                                className="input-sm w-20 text-right"
                                min="0"
                                step={c.type === 'Cachet' || c.type === 'Arret' ? 1 : 0.5}
                                aria-label={`Nombre (${t.unite}) du contrat ${c.employeur || ''}`}
                              />
                              <span className="w-9 truncate text-[11px] text-ink-faint">{t.unite === 'cachets' ? 'cach.' : t.unite === 'jours' ? 'j' : t.unite}</span>
                            </div>
                          ) : (
                            <span className="block pr-11 text-right text-xs text-ink-faint" title={t.aide}>
                              auto
                            </span>
                          )}
                        </td>
                        <td className="px-2 py-1.5">
                          <input
                            type="number"
                            inputMode="decimal"
                            min={0}
                            value={c.joursTravaille ?? ''}
                            placeholder="—"
                            onChange={(e) =>
                              updateContrat(c.id, 'joursTravaille', e.target.value === '' ? undefined : Math.max(0, parseFloat(e.target.value) || 0))
                            }
                            className="input-sm w-16 text-right"
                            aria-label={`Jours de l’AEM du contrat ${c.employeur || ''}`}
                          />
                        </td>
                        <td className="px-2 py-1.5">
                          {t.aBrut ? (
                            <input
                              type="number"
                              inputMode="decimal"
                              value={c.brut}
                              onChange={(e) => updateContrat(c.id, 'brut', Math.max(0, parseFloat(e.target.value) || 0))}
                              className="input-sm w-24 text-right"
                              min="0"
                              step="0.01"
                              aria-label={`Salaire brut du contrat ${c.employeur || ''}`}
                            />
                          ) : (
                            <span className="block pr-3 text-right text-ink-faint">—</span>
                          )}
                        </td>
                        <td className="num px-2 py-1.5 text-right" title={!compte ? 'Ne compte pas pour les 507 h' : inPRA ? 'Compte pour les 507 h du prochain droit' : sim.heuresApres && c.date <= sim.heuresApres ? 'Déjà utilisé pour ouvrir votre droit en cours' : 'Hors période de référence'}>
                          <span
                            className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                              !compte ? 'bg-surface-strong text-ink-faint line-through' : inPRA ? 'bg-lime-400/15 text-ink' : 'bg-surface-strong text-ink-muted'
                            }`}
                          >
                            {nb(heures, 1)} h
                          </span>
                          {t.aBrut && heures > 0 && <div className="mt-0.5 whitespace-nowrap text-[11px] text-ink-faint">{nb(c.brut / heures, 1)} €/h</div>}
                        </td>
                        <td className="px-2 py-1.5">
                          <div className="flex items-center justify-end gap-0.5">
                            <button
                              onClick={() => dupliquer(c)}
                              className="rounded-full p-1.5 text-ink-faint transition hover:bg-lime-400/12 hover:text-lime-200"
                              title="Dupliquer ce contrat"
                              aria-label={`Dupliquer le contrat ${c.employeur || ''}`}
                            >
                              <Copy className="h-4 w-4" />
                            </button>
                            <button
                              onClick={() => removeContrat(c.id)}
                              className="rounded-full p-1.5 text-ink-faint transition hover:bg-rose-400/12 hover:text-rose-400 group-hover:text-ink-faint"
                              title="Supprimer"
                              aria-label={`Supprimer le contrat ${c.employeur || ''}`}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              );
            })}
          </table>
        </div>
        {/* Employeurs deja saisis : proposes dans les champs de saisie. */}
        <datalist id="coulisseo-employeurs">
          {employeursConnus.map((e) => (
            <option key={e} value={e} />
          ))}
        </datalist>

        {/* Cartes : la version mobile de la grille. */}
        <ul className="space-y-4 px-1 lg:hidden" data-testid="contrats-cartes">
          {groupes.map((g) => {
            const [annee, mois] = g.cle.split('-').map(Number);
            const activites = g.items.filter((c) => c.type !== 'Arret' && c.type !== 'Formation');
            const heuresMois = activites.reduce((a, c) => a + heuresContrat(c), 0);
            const brutMois = activites.reduce((a, c) => a + c.brut, 0);
            return (
              <li key={g.cle}>
                <p className="text-sm font-semibold capitalize text-ink">
                  {MOIS[mois - 1]} {annee}
                  <span className="num ml-2 text-xs font-normal text-ink-faint">
                    {nb(heuresMois, 1)} h · {eur(brutMois, 0)}
                  </span>
                </p>
                <ul className="mt-2 space-y-2">
                  {g.items.map((c) => {
                    const t = TYPES[c.type];
                    const compte = c.type !== 'RegimeGeneral' && c.type !== 'NonSalarie';
                    return (
                      <CarteContrat
                        key={c.id}
                        c={c}
                        t={t}
                        heures={heuresContrat(c)}
                        compte={compte}
                        inPRA={compte && dansPRA.has(c.id)}
                        multiAnnexe={data.multiAnnexe}
                      />
                    );
                  })}
                </ul>
              </li>
            );
          })}
        </ul>
        {contrats.length === 0 && <p className="p-8 text-center text-sm text-ink-muted">Aucun contrat. Ajoutez votre premier contrat pour commencer.</p>}
        <div className="border-t border-line-soft px-2 pt-3">
          <button onClick={addContrat} className="btn-ghost">
            <Plus className="h-4 w-4" /> Ajouter une ligne
          </button>
        </div>
      </Card>

      <ImportActiviteCard />

      <Card title="Quel type choisir ?" icon={<Info className="h-4 w-4" />}>
        <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {(Object.keys(TYPES) as TypeContrat[]).map((k) => (
            <div key={k}>
              <dt>
                <Badge tone={TYPES[k].tone}>{TYPES[k].label}</Badge>
              </dt>
              <dd className="mt-1 text-ink-muted">{TYPES[k].aide}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-xs text-ink-muted">
          Cours : établissement agréé, {PLAFOND_ENSEIGNEMENT} h ({PLAFOND_ENSEIGNEMENT_50_ANS} h à 50 ans et plus). Arrêts : seulement hors contrat (maladie de longue
          durée, accident du travail prolongé, maternité ou adoption).
        </p>
      </Card>
    </div>
  );
};

export default ContratsPage;
