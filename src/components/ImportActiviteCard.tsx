import React, { useState } from 'react';
import { ClipboardPaste, Plus, Wand2 } from 'lucide-react';
import { useIntermittence } from '../context/IntermittenceContext';
import { analyserActivite, type LigneImportee } from '../lib/importActivite';
import { Badge, Card, Notice } from '../components/ui';
import { formatDateFR } from '../lib/calculs';

const EXEMPLE = `01/03/2026 - 15/03/2026 | Chez Théâtre ABC | 35 heures | 12 jours travaillés | brut 1 250,00 €
10/04/2026 - 20/04/2026 | Chez Production XYZ | 3 cachets | 600 €`;

/**
 * Coller une période d'activité (relevé France Travail, attestation employeur,
 * récapitulatif de paie) et la transformer en contrats.
 *
 * L'analyse se fait **dans le navigateur** : aucun texte n'est envoyé nulle
 * part. Rien n'est enregistré sans validation.
 */
const ImportActiviteCard: React.FC = () => {
  const { addContrats } = useIntermittence();
  const [texte, setTexte] = useState('');
  const [lignes, setLignes] = useState<LigneImportee[]>([]);
  const [avertissements, setAvertissements] = useState<string[]>([]);
  const [ignores, setIgnores] = useState<string[]>([]);
  const [choisies, setChoisies] = useState<string[]>([]);
  const [importe, setImporte] = useState(0);

  const analyser = (contenu: string) => {
    const r = analyserActivite(contenu);
    setLignes(r.lignes);
    setAvertissements(r.avertissements);
    setIgnores(r.ignores);
    setChoisies(r.lignes.map((_, i) => String(i)));
    setImporte(0);
  };

  const cle = (i: number) => String(i);

  const ajouterLignes = () => {
    const aAjouter = lignes.filter((_, i) => choisies.includes(cle(i)));
    addContrats(
      aAjouter.map((l) => ({
        date: l.date,
        dateFin: l.dateFin,
        employeur: l.employeur,
        type: l.type,
        nombre: l.nombre,
        brut: l.brut,
        joursTravaille: l.joursTravaille,
      }))
    );
    setImporte(aAjouter.length);
  };

  return (
    <Card title="Coller une période d’activité" icon={<ClipboardPaste className="h-4 w-4" />}>
      <p className="mb-3 text-sm text-ink-muted">
        Collez le texte d’un relevé de périodes d’activité, d’une attestation employeur ou d’un
        récapitulatif de paie : les contrats sont proposés, vous les relisez avant de les ajouter.
        Les jours de travail effectifs de l’AEM sont lus eux aussi : ils servent à la franchise congés payés.
      </p>

      <textarea
        value={texte}
        onChange={(e) => setTexte(e.target.value)}
        rows={5}
        placeholder={EXEMPLE}
        className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
        aria-label="Texte de la période d'activité"
      />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="button" className="btn-ghost" onClick={() => analyser(texte)} disabled={!texte.trim()}>
          <Wand2 className="h-4 w-4" />
          Analyser le texte
        </button>
        <button type="button" className="btn-primary" onClick={() => analyser(EXEMPLE)}>
          Voir un exemple
        </button>
      </div>

      {avertissements.length > 0 && (
        <div className="mt-3 space-y-2">
          {avertissements.map((a) => (
            <Notice key={a} tone="warn">
              {a}
            </Notice>
          ))}
        </div>
      )}

      {lignes.length > 0 && (
        <div className="mt-4">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-sm">
              <thead>
                <tr className="border-b border-line-soft text-left text-xs uppercase tracking-wide text-ink-faint">
                  <th className="py-2 pr-3 font-medium">Début</th>
                  <th className="py-2 pr-3 font-medium">Employeur</th>
                  <th className="py-2 pr-3 font-medium">Type</th>
                  <th className="py-2 pr-3 font-medium">Volume</th>
                  <th className="py-2 pr-3 font-medium">J. (AEM)</th>
                  <th className="py-2 pr-3 font-medium">Brut</th>
                  <th className="py-2 pr-3 font-medium">Lecture</th>
                  <th className="py-2 font-medium">Ajouter</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line-soft">
                {lignes.map((l, i) => (
                  <tr key={cle(i)}>
                    <td className="py-2 pr-3 text-ink-muted">{formatDateFR(l.date)}</td>
                    <td className="py-2 pr-3 text-ink">{l.employeur}</td>
                    <td className="py-2 pr-3 text-ink-muted">{l.type}</td>
                    <td className="py-2 pr-3 text-ink-muted">{l.nombre}</td>
                    <td className="py-2 pr-3 text-ink-muted">{l.joursTravaille ?? '—'}</td>
                    <td className="py-2 pr-3 text-ink-muted">{l.brut} €</td>
                    <td className="py-2 pr-3">
                      {l.note ? (
                        <Badge tone="amber" title={l.note}>
                          à relire
                        </Badge>
                      ) : (
                        <Badge tone="lime">complète</Badge>
                      )}
                    </td>
                    <td className="py-2">
                      <input
                        type="checkbox"
                        checked={choisies.includes(cle(i))}
                        onChange={(e) =>
                          setChoisies((c) =>
                            e.target.checked ? [...c, cle(i)] : c.filter((x) => x !== cle(i))
                          )
                        }
                        aria-label={`Ajouter le contrat du ${l.date}`}
                        className="h-4 w-4 rounded border-line bg-canvas accent-lime-400"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <p className="text-xs text-ink-faint">
              {choisies.length} contrat{choisies.length > 1 ? 's' : ''} sélectionné
              {choisies.length > 1 ? 's' : ''}
            </p>
            <button type="button" className="btn-primary" onClick={ajouterLignes} disabled={choisies.length === 0}>
              <Plus className="h-4 w-4" />
              Ajouter à mes contrats
            </button>
          </div>

          {/* La région live est toujours présente : le message est annoncé dès qu'il change. */}
          <p className="mt-2 text-xs text-lime-300" role="status" aria-live="polite">
            {importe > 0 && (
              <>
                {importe} contrat{importe > 1 ? 's' : ''} ajouté{importe > 1 ? 's' : ''}. Vérifiez les
                dates dans la liste ci-dessus.
              </>
            )}
          </p>
        </div>
      )}

      {ignores.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-ink-faint">
            {ignores.length} ligne{ignores.length > 1 ? 's' : ''} non comprise{ignores.length > 1 ? 's' : ''}
          </summary>
          <ul className="mt-2 space-y-1 text-xs text-ink-faint">
            {ignores.map((i, k) => (
              <li key={k} className="truncate">
                {i}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  );
};

export default ImportActiviteCard;
