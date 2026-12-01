import { useEffect, useMemo } from 'react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSimulation } from './useSimulation';
import { toISODate } from '../lib/calculs';
import { echeances, type Echeance } from '../lib/echeances';
import { recommandations, type Recommandation } from '../lib/reexamen';
import { actionDepuisSource, sourcesAutomatiques, type ActionItem } from '../lib/actions';

/**
 * Situation courante : recommandations du réexamen, échéances à venir et
 * actions automatiques correspondantes.
 *
 * Les actions générées sont réinjectées dans les données à chaque changement
 * de situation : elles apparaissent, disparaissent, mais ne se dupliquent
 * jamais et ne sont jamais modifiées si vous les avez traitées.
 */
export function useSituation() {
  const { data, syncActions } = useIntermittence();
  const sim = useSimulation();
  const aff = sim.affiliation;

  const aujourdHui = toISODate(new Date());

  const reco: Recommandation[] = useMemo(
    () =>
      recommandations(data.contrats, {
        annexe: data.annexe,
        heuresApres: sim.heuresApres,
        plus50ans: data.plus50ans,
        ajBase: sim.ajBrute,
        dateAnniversaire: sim.dateAnniversaire,
        dateIndem: sim.dateIndem,
        eligible: aff.eligible,
        heuresManquantes: aff.heuresManquantes,
        mois: 18,
      }),
    [data.contrats, data.annexe, data.plus50ans, sim, aff]
  );

  const ech: Echeance[] = useMemo(
    () =>
      echeances({
        aujourdHui,
        dateAnniversaire: sim.dateAnniversaire,
        rattrapagePossible: false,
      }),
    [aujourdHui, sim.dateAnniversaire]
  );

  const generees: ActionItem[] = useMemo(
    () => sourcesAutomatiques(reco, ech, aujourdHui).map((s) => actionDepuisSource(s, aujourdHui)),
    [reco, ech, aujourdHui]
  );

  useEffect(() => {
    syncActions(generees);
  }, [generees, syncActions]);

  return { aujourdHui, reco, echeances: ech, generees, sim };
}
