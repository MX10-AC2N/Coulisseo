import React, { useRef, useState } from 'react';
import { FileUp, ClipboardPaste, Wand2 } from 'lucide-react';
import { useIntermittence } from '../context/IntermittenceContext';
import { analyserNotification, champsARemplir, type RapportNotification } from '../lib/importNotification';
import { extraireTextePdf } from '../lib/pdf';
import { Badge, Card, Notice } from '../components/ui';
import { formatDateFR } from '../lib/calculs';

/** Extrait de courrier (anonymisé) pour découvrir la fonction sans PDF. */
const EXEMPLE = `Référence à rappeler

ANNECY, le 15 novembre 2026

Objet : Ouverture de droit à l'allocation d'Aide au Retour à l'Emploi

Le montant de votre allocation journalière nette est de 53,26 euros avant application éventuelle du
prélèvement à la source de l'impôt sur le revenu.
Vous êtes indemnisable à partir du 04 octobre 2026.
Vos droits sont ouverts sur la base de la fin de votre contrat de travail du 02 octobre 2026 ayant
permis l'ouverture de vos droits jusqu'à votre date anniversaire, soit le : 02 octobre 2027 inclus.

Votre allocation a été calculée sur la base d'un salaire de référence de 11179,22 euros et d'un
nombre d'heures travaillées de 710.

9 jours de franchise congés payés calculés à partir des 93 jours travaillés dans la période du
04 octobre 2025 au 02 octobre 2026. Cette franchise sera appliquée à raison de 2 jours par mois.`;

/** Une date ISO s'affiche en français ; le reste est laisse tel quel. */
const afficher = (valeur: string): string =>
  /^\d{4}-\d{2}-\d{2}$/.test(valeur) ? formatDateFR(valeur) : valeur;

/**
 * Importer sa notification d'admission (ou de réadmission) ARE.
 *
 * Le courrier de France Travail dit tout de votre droit : l'allocation
 * journalière, la date à partir de laquelle vous êtes indemnisable, la date
 * anniversaire, le salaire de référence, les heures et les franchises. On le
 * lit **sur le poste de l'utilisateur** : le PDF n'est jamais envoyé.
 *
 * Rien n'est écrit sans validation : l'import montre ce qu'il a compris, et
 * les valeurs lues remplacent alors les valeurs actuelles.
 */
const ImportNotificationCard: React.FC = () => {
  const { data, updateField } = useIntermittence();
  const [texte, setTexte] = useState('');
  const [rapport, setRapport] = useState<RapportNotification | null>(null);
  const [erreur, setErreur] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [applique, setApplique] = useState<string[]>([]);
  const fichierRef = useRef<HTMLInputElement>(null);

  const analyser = (contenu: string) => {
    setErreur('');
    setApplique([]);
    if (!contenu.trim()) {
      setRapport(null);
      return;
    }
    const taux = parseFloat(data.tauxCSG) || 6.2;
    setRapport(analyserNotification(contenu, data.annexe, taux));
  };

  const surFichier = async (fichier: File) => {
    setOccupe(true);
    setErreur('');
    try {
      const lu = await extraireTextePdf(fichier);
      setTexte(lu.texte);
      analyser(lu.texte);
    } catch (e) {
      setRapport(null);
      setErreur(e instanceof Error ? e.message : "Le PDF n'a pas pu être lu.");
    } finally {
      setOccupe(false);
    }
  };

  const champs = rapport ? champsARemplir(rapport, data) : [];

  const appliquer = () => {
    const ecrire = updateField as unknown as (f: string, v: string | boolean) => void;
    champs.forEach((c) => {
      const booleen = c.cle === 'franchisesAuto' || c.cle === 'delaiAttente';
      ecrire(c.cle, booleen ? c.apres === 'oui' : c.apres);
    });
    setApplique(champs.map((c) => c.libelle));
  };

  return (
    <Card title="Importer ma notification France Travail" icon={<FileUp className="h-4 w-4" />}>
      <p className="mb-3 text-sm text-ink-muted">
        Déposez le PDF de votre courrier d'admission (ou de réadmission) : l'application lit
        l'allocation journalière, les dates de votre droit et vos franchises. Le PDF est lu sur votre
        poste — il n'est jamais envoyé nulle part.
      </p>

      <div className="flex flex-wrap items-center gap-3">
        <label className="btn-primary cursor-pointer">
          <FileUp className="h-4 w-4" />
          {occupe ? 'Lecture du PDF…' : 'Déposer le PDF du courrier'}
          <input
            ref={fichierRef}
            type="file"
            accept="application/pdf,.pdf"
            className="hidden"
            data-testid="input-notification"
            onChange={(e) => {
              const fichier = e.target.files?.[0];
              if (fichier) void surFichier(fichier);
              e.target.value = '';
            }}
          />
        </label>
        <span className="text-xs text-ink-faint">
          PDF uniquement : un courrier scanné n'a pas de texte, collez-le plus bas.
        </span>
      </div>

      {erreur && (
        <div className="mt-3">
          <Notice tone="error">{erreur}</Notice>
        </div>
      )}

      <details className="mt-4">
        <summary className="cursor-pointer text-xs text-ink-muted">Ou coller le texte du courrier</summary>
        <textarea
          value={texte}
          onChange={(e) => setTexte(e.target.value)}
          rows={5}
          placeholder={EXEMPLE}
          className="mt-2 w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
          aria-label="Texte de la notification"
          data-testid="texte-notification"
        />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button type="button" className="btn-ghost" onClick={() => analyser(texte)} disabled={!texte.trim()}>
            <Wand2 className="h-4 w-4" />
            Analyser le texte
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              setTexte(EXEMPLE);
              analyser(EXEMPLE);
            }}
          >
            <ClipboardPaste className="h-4 w-4" />
            Voir un exemple
          </button>
        </div>
      </details>

      {rapport && (
        <div className="mt-4 space-y-4">
          {rapport.avertissements.map((a) => (
            <Notice key={a} tone="warn">
              {a}
            </Notice>
          ))}

          {rapport.champs.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">
                Ce que dit le courrier
              </p>
              <ul className="mt-2 space-y-2">
                {rapport.champs.map((c) => (
                  <li key={c.cle} className="rounded-2xl border border-line-soft bg-surface-soft px-3 py-2">
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="text-sm text-ink-muted">{c.libelle}</span>
                      <span className="num shrink-0 text-sm font-medium text-ink">{afficher(c.valeur ?? '')}</span>
                    </div>
                    {c.source && (
                      <p className="mt-1 text-xs italic leading-relaxed text-ink-faint">« {c.source} »</p>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {rapport.manquants.length > 0 && (
            <p className="text-xs text-ink-faint">
              Le courrier ne dit pas : {rapport.manquants.join(', ')}. Ces paramètres ne sont pas modifiés.
            </p>
          )}

          {champs.length > 0 && (
            <div>
              <p className="text-xs font-medium uppercase tracking-wide text-ink-faint">
                Ce que l'application va écrire
              </p>
              <ul className="mt-2 space-y-1.5">
                {champs.map((c) => (
                  <li
                    key={c.cle}
                    className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-sm"
                  >
                    <span className="text-ink-muted">{c.libelle}</span>
                    <span className="num text-ink">
                      <span className="text-ink-faint line-through">{afficher(c.avant)}</span>{' '}
                      <span aria-hidden="true">→</span> <b>{afficher(c.apres)}</b>
                    </span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className="btn-primary mt-3"
                onClick={appliquer}
                data-testid="appliquer-notification"
              >
                Remplir mon droit
              </button>
            </div>
          )}

          {rapport.debutPeriodeOuverture && rapport.finPeriodeOuverture && (
            <Notice>
              Les contrats de la période du {formatDateFR(rapport.debutPeriodeOuverture)} au{' '}
              {formatDateFR(rapport.finPeriodeOuverture)} ont ouvert ce droit : saisissez-les pour que le
              calcul automatique de la franchise soit complet.
            </Notice>
          )}

          <p className="text-xs text-lime-300" role="status" aria-live="polite">
            {applique.length > 0 && (
              <>
                {applique.length} paramètre{applique.length > 1 ? 's' : ''} du droit{' '}
                {applique.length > 1 ? 'ont été remplacés' : 'a été remplacé'}. Vérifiez l'annexe et le
                taux de CSG dans les paramètres ci-dessous.
              </>
            )}
          </p>
        </div>
      )}

      {rapport && rapport.readmission && (
        <p className="mt-3 text-xs text-ink-faint">
          <Badge tone="brand">Réadmission</Badge> Le courrier concerne une réadmission, pas une première
          ouverture de droit.
        </p>
      )}
    </Card>
  );
};

export default ImportNotificationCard;
