import React from 'react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSimulation } from '../hooks/useSimulation';
import { CalendarDays, FileCheck, Scissors, Receipt } from 'lucide-react';
import { Card, Field, Segmented, InputSuffix, PageHeader, Badge, eur, nb } from '../components/ui';
import { AJ_MIN, calculAJ, formatDateFR, repartitionFranchiseSalaires } from '../lib/calculs';
import { confusionNet, netAttenduPourBrut, praIncomplet } from '../lib/notification';
import DetailCalcul from '../components/DetailCalcul';
import ImportNotificationCard from '../components/ImportNotificationCard';

const MonAJPage: React.FC = () => {
  const { data, updateField } = useIntermittence();
  const sim = useSimulation();
  const { affiliation: aff, ajCalculee } = sim;
  // Base de la franchise CP : les jours de l'AEM quand ils sont saisis,
  // sinon les jours déduits des heures (guide p. 13).
  const affFranchise = sim.affOuverture ?? aff;
  const joursFranchiseCPaEstimes = affFranchise.joursTravailAEM <= 0;
  const joursFranchiseCP = joursFranchiseCPaEstimes ? affFranchise.joursTravail : affFranchise.joursTravailAEM;

  // L'AJ du droit en cours, recalculée sur les contrats qui l'ont ouvert :
  // c'est la référence pour dire si le montant saisi est le net ou le brut.
  const affOuverture = sim.affOuverture;
  const detailAJ = affOuverture && affOuverture.eligible ? calculAJ(data.annexe, affOuverture.sr, affOuverture.nht) : null;
  const ajOuverture = detailAJ ? detailAJ.aj : 0;
  // Le net que France Travail annonce sur la notification, recalculé sur la
  // période qui a ouvert le droit : sert à reconnaître le montant saisi.
  const netAttendu = affOuverture
    ? netAttenduPourBrut(data.annexe, affOuverture.sr, affOuverture.nht, (parseFloat(data.tauxCSG) || 6.2) / 100)
    : 0;
  // L'AJ à laquelle la notification doit se comparer : celle du droit en cours
  // quand elle est ouverte, sinon celle du droit en préparation.
  const ajComparee = affOuverture && affOuverture.eligible ? ajOuverture : ajCalculee.aj;
  const montantSaisi = parseFloat(String(data.ajBruteNotifiee).replace(',', '.')) || 0;
  const netSaisi = confusionNet(montantSaisi, ajOuverture, netAttendu);
  // La franchise CP se mesure sur la période qui a ouvert le droit : si
  // aucun contrat de cette période n'est saisi, elle est sous-estimée.
  const praManquante = praIncomplet(data.contrats, affOuverture?.periode ?? null);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Mon droit"
        accent="et mes paramètres"
        description="Paramètres de votre situation. L'AJ, les franchises et le suivi mensuel se calculent à partir de vos contrats."
      />

      <ImportNotificationCard />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Situation" icon={<CalendarDays className="h-4 w-4" />} bodyClassName="p-5 space-y-5">
          <Field label="Annexe">
            <Segmented
              value={data.annexe}
              onChange={(v) => updateField('annexe', v)}
              options={[
                { value: 'A8', label: 'Technicien (annexe 8)' },
                { value: 'A10', label: 'Artiste (annexe 10)' },
              ]}
            />
          </Field>

          <Field label="Contrats dans les deux annexes ?" hint="Oui : vous choisissez l'annexe de chaque contrat, et le droit s'ouvre dans l'annexe où vous avez le plus d'heures.">
            <Segmented value={data.multiAnnexe} onChange={(v) => updateField('multiAnnexe', v)} options={[{ value: true, label: 'Oui' }, { value: false, label: 'Non' }]} />
          </Field>
          {data.multiAnnexe && (
            <div className="rounded-3xl bg-surface-muted p-4 text-sm">
              <p className="num text-ink-muted">
                Annexe 8 : <b>{nb(aff.heuresParAnnexe.A8)} h</b> · Annexe 10 : <b>{nb(aff.heuresParAnnexe.A10)} h</b>
              </p>
              {aff.annexeMajoritaire !== data.annexe ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <span className="text-amber-400">Votre droit devrait s'ouvrir en annexe {aff.annexeMajoritaire === 'A8' ? '8' : '10'}.</span>
                  <button type="button" className="btn-lime py-1.5" onClick={() => updateField('annexe', aff.annexeMajoritaire)}>
                    Passer en annexe {aff.annexeMajoritaire === 'A8' ? '8' : '10'}
                  </button>
                </div>
              ) : (
                <p className="mt-1 text-brand-300">L'annexe choisie est bien l'annexe majoritaire.</p>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Indemnisable à partir du" aide="dateAnniversaire" hint="Début du droit en cours.">
              <input type="date" value={data.dateIndem} onChange={(e) => updateField('dateIndem', e.target.value)} className="input" />
            </Field>
            <Field label="Fin du contrat ayant ouvert le droit" hint="Les heures jusqu'à cette date ont servi à ouvrir le droit : elles ne comptent plus pour le suivant.">
              <input type="date" value={data.dateFinContrat} onChange={(e) => updateField('dateFinContrat', e.target.value)} className="input" />
            </Field>
          </div>

          <Field
            aide="pra"
            label="Figer la fin de la période de référence"
            hint={
              <>
                Facultatif. Par défaut, les 507 h sont cherchées sur les 12 mois précédant votre dernier contrat — actuellement du{' '}
                {formatDateFR(aff.periode.debut)} au {formatDateFR(aff.periode.fin)}.
              </>
            }
          >
            <input type="date" value={data.dateFinPRA} onChange={(e) => updateField('dateFinPRA', e.target.value)} className="input sm:max-w-[50%]" />
          </Field>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-3 border-t border-line-soft pt-4">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-ink-muted">Délai d'attente (7 j)</span>
              <Segmented value={data.delaiAttente} onChange={(v) => updateField('delaiAttente', v)} options={[{ value: true, label: 'Oui' }, { value: false, label: 'Non' }]} />
            </div>
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-ink-muted">50 ans ou plus</span>
              <Segmented value={data.plus50ans} onChange={(v) => updateField('plus50ans', v)} options={[{ value: true, label: 'Oui' }, { value: false, label: 'Non' }]} />
            </div>
          </div>
          <p className="-mt-2 text-xs text-ink-muted">À 50 ans et plus, 120 h d'enseignement comptent pour les 507 h (70 h sinon).</p>
        </Card>

        <Card title="Droit notifié par France Travail" icon={<FileCheck className="h-4 w-4" />} bodyClassName="p-5 space-y-5">
          <Field
            aide="aj"
            label="AJ brute de votre notification"
            hint={
              netSaisi ? (
                <span className="text-amber-200">
                  Vous avez saisi le montant <b>net</b> de la notification ({eur(montantSaisi)}). L'application attend le montant{' '}
                  <b>brut</b> : {eur(ajOuverture)}.{' '}
                  <button
                    type="button"
                    className="font-semibold text-lime-300 underline underline-offset-2"
                    onClick={() => updateField('ajBruteNotifiee', ajOuverture.toFixed(2))}
                  >
                    Corriger
                  </button>
                </span>
              ) : sim.sourceAJ === 'notifiee' ? (
                <>
                  Utilisée pour le suivi mensuel. Recalculée sur{' '}
                  {affOuverture?.eligible ? 'les contrats qui ont ouvert votre droit' : 'vos contrats actuels'} :{' '}
                  <b>{eur(ajComparee)}</b> ({ajComparee - sim.ajBrute >= 0 ? '+' : ''}
                  {eur(ajComparee - sim.ajBrute)}).
                </>
              ) : ajOuverture > 0 ? (
                <>
                  Facultatif. Votre notification indique l'allocation <b>nette</b> ({eur(netAttendu)}) : laissez vide, l'application
                  calcule le brut ({eur(ajOuverture)}) à partir de vos contrats.
                </>
              ) : (
                'Facultatif. Vide = AJ calculée sur vos contrats.'
              )
            }
          >
            <InputSuffix suffix="€ / jour">
              <input
                type="number"
                step="0.01"
                min="0"
                value={data.ajBruteNotifiee}
                onChange={(e) => updateField('ajBruteNotifiee', e.target.value)}
                className="input pr-20"
                placeholder={aff.eligible ? ajCalculee.aj.toFixed(2) : ''}
              />
            </InputSuffix>
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Prélèvement à la source">
              <InputSuffix suffix="%">
                <input type="number" min="0" max="100" step="0.1" value={data.tauxPrelevement} onChange={(e) => updateField('tauxPrelevement', e.target.value)} className="input pr-8" />
              </InputSuffix>
            </Field>
            <Field label="Cotisations sur salaires" hint="Estimation du net (≈ 22 %).">
              <InputSuffix suffix="%">
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.5"
                  value={data.tauxCotisationsSalaire}
                  onChange={(e) => updateField('tauxCotisationsSalaire', e.target.value)}
                  className="input pr-8"
                />
              </InputSuffix>
            </Field>
          </div>

          <Field label="CSG sur l'ARE">
            <Segmented
              value={data.tauxCSG}
              onChange={(v) => updateField('tauxCSG', v)}
              options={[
                { value: '6.2', label: 'Taux plein 6,2 %' },
                { value: '3.8', label: 'Taux réduit 3,8 %' },
              ]}
            />
          </Field>
        </Card>

        <Card
          title="Franchises"
          aide="franchiseCP"
          icon={<Scissors className="h-4 w-4" />}
          action={
            <Segmented
              value={data.franchisesAuto}
              onChange={(v) => updateField('franchisesAuto', v)}
              options={[
                { value: true, label: 'Calculées' },
                { value: false, label: 'Notification' },
              ]}
            />
          }
          bodyClassName="p-5"
        >
          {data.franchisesAuto && sim.affOuverture && sim.affOuverture.heuresAffiliation === 0 && (
            <p className="mb-4 rounded-2xl bg-amber-400/12 p-3 text-xs text-amber-200">
              Les contrats qui ont ouvert votre droit (avant le {formatDateFR(sim.affOuverture.periode.fin)}) ne sont pas saisis : les franchises ne peuvent pas être
              calculées. Saisissez ces contrats, ou passez en « Notification » et recopiez les franchises de votre courrier France Travail.
            </p>
          )}
          {praManquante && affOuverture && (
            <p className="mb-4 rounded-2xl bg-amber-400/12 p-3 text-xs leading-relaxed text-amber-200">
              <b>Période d'ouverture incomplète.</b> Vous n'avez saisi aucun contrat avant le{' '}
              {formatDateFR(affOuverture.periode.debut)}. La franchise congés payés se calcule sur les jours travaillés de la
              période du {formatDateFR(affOuverture.periode.debut)} au {formatDateFR(affOuverture.periode.fin)} — celle qui a
              ouvert votre droit. Sans ces contrats, la franchise est sous-estimée, et le mois affiche plus de jours d'ARE que
              France Travail n'en verse. Saisissez-les, ou passez les franchises en « Notification ».
            </p>
          )}
          {data.franchisesAuto ? (
            <div className="space-y-4 text-sm">
              <div>
                <dl className="flex items-center justify-between">
                  <dt className="font-medium text-ink-muted">Congés payés</dt>
                  <dd>
                    <Badge tone="amber">
                      {sim.franchiseCPAuto.total} j · {sim.franchiseCPAuto.forfaitMensuel} j/mois
                    </Badge>
                  </dd>
                </dl>
                <p className="mt-1 text-xs text-ink-muted">
                  ⌊{nb(joursFranchiseCP, 1)} jours travaillés{sim.affOuverture ? ' (période qui a ouvert le droit)' : ''} × 2,5 / 24⌋, 30 j max ; 2 j/mois jusqu'à 24 j, 3 j au-delà.
                </p>
                {joursFranchiseCPaEstimes ? (
                  <p className="mt-1 text-xs text-amber-200">
                    Estimé à partir des heures. Le guide retient les « jours de travail effectifs indiqués sur
                    l’AEM » : saisissez-les sur vos contrats (colonne « Jours (AEM) ») pour un calcul exact.
                  </p>
                ) : (
                  <p className="mt-1 text-xs text-ink-faint">
                    D’après les jours de travail effectifs saisis sur vos AEM.
                  </p>
                )}
              </div>
              <div>
                <dl className="flex items-center justify-between">
                  <dt className="font-medium text-ink-muted">Salaires</dt>
                  <dd>
                    <Badge tone={sim.franchiseSalAuto.total > 0 ? 'amber' : 'neutral'}>
                      {sim.franchiseSalAuto.total} j{sim.franchiseSalAuto.total > 0 && ` · ${repartitionFranchiseSalaires(sim.franchiseSalAuto).join(' + ')}`}
                    </Badge>
                  </dd>
                </dl>
                <p className="mt-1 text-xs text-ink-muted">
                  ⌊(salaires / SMIC mensuel) × (SJM / 3 SMIC journaliers)⌋ − 27, sur 8 mois. SJM {eur(sim.sjm)}, SMIC {eur(sim.smic.horaire)}/h au{' '}
                  {formatDateFR(aff.periode.fin)}.
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Franchise CP (total)">
                <InputSuffix suffix="j">
                  <input type="number" min="0" value={data.franchiseConges} onChange={(e) => updateField('franchiseConges', e.target.value)} className="input" />
                </InputSuffix>
              </Field>
              <Field label="par mois">
                <InputSuffix suffix="j">
                  <input type="number" min="0" value={data.joursConges} onChange={(e) => updateField('joursConges', e.target.value)} className="input" placeholder="2 ou 3" />
                </InputSuffix>
              </Field>
              <Field label="Franchise salaires (total)">
                <InputSuffix suffix="j">
                  <input type="number" min="0" value={data.franchiseSalaires} onChange={(e) => updateField('franchiseSalaires', e.target.value)} className="input" />
                </InputSuffix>
              </Field>
              <Field label="par mois">
                <InputSuffix suffix="j">
                  <input type="number" min="0" value={data.joursSalaires} onChange={(e) => updateField('joursSalaires', e.target.value)} className="input" placeholder="total / 8" />
                </InputSuffix>
              </Field>
            </div>
          )}
        </Card>

        <Card title="De l'AJ brute à ce qui est versé" aide="ajNette" icon={<Receipt className="h-4 w-4" />}>
          {detailAJ && affOuverture && (
            <DetailCalcul
              titre="Comment l'AJ brute est calculée"
              terme="abc"
              className="mb-4"
              etapes={[
                {
                  libelle: "Part A — Salaires",
                  valeur: eur(detailAJ.A),
                  detail: "Part des salaires de référence, dans la limite du seuil de SR.",
                },
                {
                  libelle: "Part B — Heures",
                  valeur: eur(detailAJ.B),
                  detail: "Part des heures retenues, dans la limite du seuil de 507 h.",
                },
                {
                  libelle: "Part C — Part fixe",
                  valeur: eur(detailAJ.C),
                  detail: data.annexe === "A8" ? "Part fixe de l'annexe 8." : "Part fixe de l'annexe 10.",
                },
                {
                  libelle: "Plancher et plafond",
                  valeur: eur(detailAJ.plancher) + " / " + eur(detailAJ.plafond),
                  detail: "Valeurs extrêmes : l'AJ ne peut pas descendre plus bas, ni monter plus haut.",
                },
                {
                  libelle: "AJ brute du droit en cours",
                  valeur: eur(detailAJ.aj),
                  detail: detailAJ.plancherApplique
                    ? "Le plancher s'applique."
                    : detailAJ.plafondApplique
                      ? "Le plafond s'applique."
                      : "Calculée sur les " + nb(affOuverture.nht, 0) + " h et " + eur(affOuverture.sr, 0) + " de la période d'ouverture.",
                },
              ]}
            />
          )}
          {sim.ajBrute > 0 ? (
            <table className="num w-full text-sm">
              <tbody className="divide-y divide-line-soft">
                <tr>
                  <td className="py-2 text-ink-muted">AJ brute {sim.sourceAJ === 'notifiee' ? '(notifiée)' : '(calculée)'}</td>
                  <td className="py-2 text-right font-medium">{eur(sim.ajBrute)}</td>
                </tr>
                <tr>
                  <td className="py-2 text-ink-muted">− retraite complémentaire (0,93 % du SJM)</td>
                  <td className="py-2 text-right text-rose-400">{sim.retenues.retraiteComplementaire > 0 ? `− ${eur(sim.retenues.retraiteComplementaire)}` : '—'}</td>
                </tr>
                <tr>
                  <td className="py-2 text-ink-muted">− CSG / CRDS {sim.ajBrute <= 60 && '(pas en dessous de 60 €)'}</td>
                  <td className="py-2 text-right text-rose-400">{sim.retenues.csgCrds > 0 ? `− ${eur(sim.retenues.csgCrds)}` : '—'}</td>
                </tr>
                <tr>
                  <td className="py-2 font-medium text-ink-muted">AJ nette</td>
                  <td className="py-2 text-right font-medium">{eur(sim.retenues.net)}</td>
                </tr>
                <tr>
                  <td className="py-2 text-ink-muted">− impôt à la source ({nb(parseFloat(data.tauxPrelevement) || 0, 2)} %)</td>
                  <td className="py-2 text-right text-rose-400">− {eur(sim.retenues.net * ((parseFloat(data.tauxPrelevement) || 0) / 100))}</td>
                </tr>
                <tr>
                  <td className="py-2 font-semibold text-ink">Versé par jour indemnisé</td>
                  <td className="py-2 text-right text-lg font-semibold text-brand-300">
                    {eur(sim.retenues.net * (1 - (parseFloat(data.tauxPrelevement) || 0) / 100))}
                  </td>
                </tr>
              </tbody>
            </table>
          ) : (
            <p className="text-sm text-ink-muted">Aucune AJ : seuil des 507 h non atteint et pas d'AJ notifiée.</p>
          )}
          <p className="mt-3 text-xs text-ink-faint">Aucune retenue jusqu'à {eur(AJ_MIN)} brut ; CSG et CRDS au-delà de 60 €.</p>
        </Card>
      </div>
    </div>
  );
};

export default MonAJPage;
