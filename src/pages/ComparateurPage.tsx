import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { GitCompareArrows } from 'lucide-react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSimulation } from '../hooks/useSimulation';
import { Badge, Card, Notice, PageHeader } from '../components/ui';
import { comparerScenarios, type HypotheseEtiquette, type ScenarioCompare } from '../lib/comparaison';
import type { Hypothese } from '../lib/reexamen';
import { eur, nb } from '../components/ui';
import { formatDateFR } from '../lib/calculs';

const vide = (): Hypothese => ({
  id: 'h',
  nom: '',
  date: new Date().toISOString().slice(0, 10),
  dateFin: '',
  employeur: '',
  type: 'Heures',
  nombre: 0,
  brut: 0,
});

/** Formulaire d'une hypothèse (un contrat envisagé). */
const Formulaire: React.FC<{
  cle: 'A' | 'B';
  valeur: Hypothese;
  onChange: (h: Hypothese) => void;
}> = ({ cle, valeur, onChange }) => (
  <div className="grid gap-3 sm:grid-cols-2">
    <label className="block text-sm">
      <span className="mb-1 block text-ink-muted">Nom de l’hypothèse {cle}</span>
      <input
        value={valeur.nom}
        onChange={(e) => onChange({ ...valeur, nom: e.target.value })}
        placeholder="CDD de mars"
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
      />
    </label>
    <label className="block text-sm">
      <span className="mb-1 block text-ink-muted">Employeur</span>
      <input
        value={valeur.employeur}
        onChange={(e) => onChange({ ...valeur, employeur: e.target.value })}
        placeholder="Théâtre ABC"
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
      />
    </label>
    <label className="block text-sm">
      <span className="mb-1 block text-ink-muted">Début</span>
      <input
        type="date"
        value={valeur.date}
        onChange={(e) => onChange({ ...valeur, date: e.target.value })}
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
      />
    </label>
    <label className="block text-sm">
      <span className="mb-1 block text-ink-muted">Fin</span>
      <input
        type="date"
        value={valeur.dateFin}
        onChange={(e) => onChange({ ...valeur, dateFin: e.target.value })}
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
      />
    </label>
    <label className="block text-sm">
      <span className="mb-1 block text-ink-muted">Type</span>
      <select
        value={valeur.type}
        onChange={(e) => onChange({ ...valeur, type: e.target.value as Hypothese['type'] })}
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
      >
        <option value="Heures">Heures</option>
        <option value="Cachet">Cachets</option>
      </select>
    </label>
    <div className="grid grid-cols-2 gap-3">
      <label className="block text-sm">
        <span className="mb-1 block text-ink-muted">Volume</span>
        <input
          type="number"
          min={0}
          value={valeur.nombre}
          onChange={(e) => onChange({ ...valeur, nombre: Number(e.target.value) })}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
        />
      </label>
      <label className="block text-sm">
        <span className="mb-1 block text-ink-muted">Brut (€)</span>
        <input
          type="number"
          min={0}
          value={valeur.brut}
          onChange={(e) => onChange({ ...valeur, brut: Number(e.target.value) })}
          className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
        />
      </label>
    </div>
  </div>
);

/** Courbe : l'AJ projetée mois par mois pour chaque scénario. */
const Courbes: React.FC<{ scenarios: ScenarioCompare[] }> = ({ scenarios }) => {
  const largeur = 560;
  const hauteur = 180;
  const marge = { g: 34, d: 28, h: 14, b: 26 };
  const moisMax = Math.max(...scenarios.flatMap((s) => s.courbe.map((p) => p.aj)), 1);
  const n = Math.max(...scenarios.map((s) => s.courbe.length), 1);
  const x = (i: number) => marge.g + (i / Math.max(1, n - 1)) * (largeur - marge.g - marge.d);
  const y = (v: number) => hauteur - marge.b - (v / moisMax) * (hauteur - marge.h - marge.b);
  const couleurs = ['#7fc7ba', '#d2ec9c', '#f0b429', '#a78bfa'];

  return (
    <svg viewBox={`0 0 ${largeur} ${hauteur}`} className="w-full" role="img" aria-label="Évolution de l'allocation journalière par scénario">
      <line x1={marge.g} y1={hauteur - marge.b} x2={largeur - marge.d} y2={hauteur - marge.b} stroke="rgba(157,178,175,.25)" />
      <text x={4} y={marge.h + 8} fontSize="10" fill="#7f9a96">
        {eur(moisMax)}
      </text>
      <text x={4} y={hauteur - marge.b} fontSize="10" fill="#7f9a96">
        0 €
      </text>
      {scenarios.map((s, i) => {
        const couleur = couleurs[i % couleurs.length];
        const d = s.courbe.map((p, j) => `${j === 0 ? 'M' : 'L'}${x(j).toFixed(1)},${y(p.aj).toFixed(1)}`).join(' ');
        return (
          <g key={s.cle}>
            <path d={d} fill="none" stroke={couleur} strokeWidth={2} strokeLinecap="round" />
            {s.courbe.map((p, j) => (
              <circle key={p.cle} cx={x(j)} cy={y(p.aj)} r={2} fill={couleur} />
            ))}
          </g>
        );
      })}
      {scenarios[0]?.courbe.map((p, j) =>
        j % 3 === 0 ? (
          <text key={p.cle} x={x(j)} y={hauteur - 8} fontSize="9" fill="#7f9a96" textAnchor="middle">
            {p.label}
          </text>
        ) : null
      )}
    </svg>
  );
};

const ComparateurPage: React.FC = () => {
  const { data } = useIntermittence();
  const sim = useSimulation();
  const navigate = useNavigate();
  const [a, setA] = useState<Hypothese>(vide);
  const [b, setB] = useState<Hypothese>(vide);

  const aff = sim.affiliation;

  const scenarios = useMemo(() => {
    // La bibliothèque écarte les hypothèses vides : on les transmet telles quelles.
    const hyps: HypotheseEtiquette[] = [
      { cle: 'A', hypothese: { ...a, id: 'A' } },
      { cle: 'B', hypothese: { ...b, id: 'B' } },
    ];
    return comparerScenarios(data.contrats, hyps, {
      annexe: data.annexe,
      heuresApres: sim.heuresApres,
      plus50ans: data.plus50ans,
      dateAnniversaire: sim.dateAnniversaire,
      mois: 18,
      reference: {
        aj: sim.ajBrute,
        nht: aff.nht,
        sr: aff.sr,
        eligible: aff.eligible,
        dateExamen: sim.examen.dateExamen,
        dateAnniversaire: sim.dateAnniversaire,
      },
    });
  }, [a, b, data.contrats, data.annexe, data.plus50ans, sim, aff]);

  // Aucune hypothèse exploitable : la colonne de référence seule n'a rien à montrer.
  const vide2 = scenarios.every((s) => s.cle === 'reference');

  return (
    <div className="space-y-6">
      <PageHeader
        title="Comparateur"
        accent="de scénarios"
        description="Deux contrats envisagés, comparés côte à côte — et leur cumul. Tout est recalculé par le moteur, rien n’est enregistré."
      />

      <Notice tone="info" title="Comment lire ce tableau">
        Toutes les colonnes affichent l’AJ du <b>prochain</b> droit (celui qui s’ouvre au réexamen), pas
        celui que vous touchez aujourd’hui. « Écart par jour » et « Gain sur 12 mois » sont donc mesurés
        par rapport à la colonne « Aujourd’hui » : 0 € pour elle, et pour les autres l’apport de ce
        contrat. Le gain suppose un AJ constant pendant un an.
      </Notice>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Hypothèse A" icon={<GitCompareArrows className="h-4 w-4" />}>
          <Formulaire cle="A" valeur={a} onChange={setA} />
        </Card>
        <Card title="Hypothèse B" icon={<GitCompareArrows className="h-4 w-4" />}>
          <Formulaire cle="B" valeur={b} onChange={setB} />
        </Card>
      </div>

      {vide2 ? (
        <Card title="Comparaison" icon={<GitCompareArrows className="h-4 w-4" />}>
          <p className="text-sm text-ink-muted">
            Renseignez au moins un volume dans l’hypothèse A ou B : la comparaison s’affichera ici.
          </p>
        </Card>
      ) : (
        <>
          <Card title="Comparaison" icon={<GitCompareArrows className="h-4 w-4" />}>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead>
                  <tr className="border-b border-line-soft text-left text-xs uppercase tracking-wide text-ink-faint">
                    <th className="py-2 pr-3 font-medium">Critère</th>
                    {scenarios.map((s) => (
                      <th key={s.cle} className="py-2 pr-3 font-medium">
                        {s.libelle}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line-soft">
                  <tr>
                    <td className="py-2 pr-3 text-ink-muted">AJ au réexamen</td>
                    {scenarios.map((s) => (
                      <td key={s.cle} className="py-2 pr-3 font-semibold text-ink">
                        {eur(s.aj)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-ink-muted">Écart par jour</td>
                    {scenarios.map((s) => (
                      <td key={s.cle} className={`py-2 pr-3 ${s.deltaAj > 0 ? 'text-lime-300' : s.deltaAj < 0 ? 'text-red-300' : 'text-ink-faint'}`}>
                        {s.deltaAj > 0 ? '+' : ''}
                        {eur(s.deltaAj)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-ink-muted">Gain sur 12 mois</td>
                    {scenarios.map((s) => (
                      <td key={s.cle} className={`py-2 pr-3 ${s.gain12Mois > 0 ? 'text-lime-300' : s.gain12Mois < 0 ? 'text-red-300' : 'text-ink-faint'}`}>
                        {s.gain12Mois > 0 ? '+' : ''}
                        {eur(s.gain12Mois)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-ink-muted">507 h</td>
                    {scenarios.map((s) => (
                      <td key={s.cle} className="py-2 pr-3">
                        {s.eligible ? (
                          <Badge tone="lime">atteintes</Badge>
                        ) : (
                          <Badge tone="red">manquent {nb(s.heuresManquantes)} h</Badge>
                        )}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-ink-muted">Anniversaire</td>
                    {scenarios.map((s) => (
                      <td key={s.cle} className="py-2 pr-3 text-ink-muted">
                        {formatDateFR(s.dateAnniversaire)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-2 pr-3 text-ink-muted">Examen</td>
                    {scenarios.map((s) => (
                      <td key={s.cle} className="py-2 pr-3 text-ink-muted">
                        {formatDateFR(s.dateExamen)}
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </Card>

          <Card title="L’AJ dans les 18 prochains mois" icon={<GitCompareArrows className="h-4 w-4" />}>
            <Courbes scenarios={scenarios} />
            <div className="mt-3 flex flex-wrap gap-4 text-xs text-ink-faint">
              {scenarios.map((s, i) => (
                <span key={s.cle} className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: ['#7fc7ba', '#d2ec9c', '#f0b429', '#a78bfa'][i % 4] }} />
                  {s.libelle}
                </span>
              ))}
            </div>
          </Card>

          <div className="flex justify-end">
            <button type="button" className="btn-ghost" onClick={() => navigate('/reexamen')}>
              Voir le détail du réexamen
            </button>
          </div>
        </>
      )}
    </div>
  );
};

export default ComparateurPage;
