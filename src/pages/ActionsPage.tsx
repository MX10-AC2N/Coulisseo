import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, Check, ListChecks, Plus, Trash2 } from 'lucide-react';
import { useIntermittence } from '../context/IntermittenceContext';
import { useSituation } from '../hooks/useSituation';
import { Badge, Card, EmptyState, Field, Notice, PageHeader } from '../components/ui';
import {
  actionsEnAttente,
  joursAvant,
  libelleEcheance,
  statsActions,
  TYPES_ACTION,
  type ActionItem,
  type TypeAction,
} from '../lib/actions';

const badgeType = (t: TypeAction): 'neutral' | 'lime' | 'brand' => {
  if (t === 'reconstitution') return 'lime';
  if (t === 'declaration' || t === 'cesu') return 'brand';
  return 'neutral';
};

/** Une ligne d'action : à cocher, à dater, à supprimer. */
const Ligne: React.FC<{ action: ActionItem; aujourdHui: string }> = ({ action, aujourdHui }) => {
  const { toggleAction, removeAction, updateAction } = useIntermittence();
  const j = joursAvant(action, aujourdHui);
  const enRetard = j !== null && j < 0 && !action.fait;

  return (
    <li
      className={`group flex items-start gap-3 rounded-xl border px-3.5 py-3 transition ${
        action.fait
          ? 'border-line-soft bg-surface-inset/40 opacity-60'
          : enRetard
            ? 'border-red-500/30 bg-red-500/5'
            : 'border-line-soft bg-surface-soft'
      }`}
    >
      <button
        type="button"
        onClick={() => toggleAction(action.id)}
        aria-pressed={action.fait}
        aria-label={action.fait ? `Décocher ${action.titre}` : `Cocher ${action.titre}`}
        className={`mt-0.5 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-md border transition ${
          action.fait ? 'border-lime-400 bg-lime-400 text-canvas' : 'border-line hover:border-lime-400'
        }`}
      >
        {action.fait && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
      </button>

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className={`text-sm font-medium ${action.fait ? 'text-ink-faint line-through' : 'text-ink'}`}>
            {action.titre}
          </span>
          <Badge tone={badgeType(action.type)}>
            {TYPES_ACTION.find((t) => t.id === action.type)?.libelle ?? action.type}
          </Badge>
          {action.source && (
            <Badge tone="neutral" title="Proposée par le calcul">
              automatique
            </Badge>
          )}
        </div>
        {action.detail && <p className="mt-1 text-xs leading-relaxed text-ink-muted">{action.detail}</p>}
        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs">
          <input
            type="date"
            value={action.date ?? ''}
            onChange={(e) => updateAction(action.id, { date: e.target.value || undefined })}
            className="rounded-md border border-line bg-canvas px-2 py-1 text-xs text-ink-muted"
            aria-label="Date cible"
          />
          <span className={enRetard ? 'font-semibold text-red-300' : 'text-ink-faint'}>
            {libelleEcheance(action, aujourdHui)}
          </span>
          {action.fait && action.faitLe && <span className="text-ink-faint">fait le {action.faitLe}</span>}
        </div>
      </div>

      <button
        type="button"
        onClick={() => removeAction(action.id)}
        aria-label={`Supprimer ${action.titre}`}
        className="rounded-md p-1.5 text-ink-faint opacity-0 transition hover:bg-surface-strong hover:text-red-300 focus:opacity-100 group-hover:opacity-100"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
};

const ActionsPage: React.FC = () => {
  const { data, addAction, setNotifications } = useIntermittence();
  const { aujourdHui } = useSituation();
  const [titre, setTitre] = useState('');
  const [type, setType] = useState<TypeAction>('autre');
  const [date, setDate] = useState('');

  const stats = useMemo(() => statsActions(data.actions, aujourdHui), [data.actions, aujourdHui]);
  const attente = useMemo(() => actionsEnAttente(data.actions), [data.actions]);
  const faites = useMemo(() => data.actions.filter((a) => a.fait), [data.actions]);

  const [permission, setPermission] = useState<string>(
    typeof Notification === 'undefined' ? 'incompatible' : Notification.permission
  );

  const activerNotifications = async (actif: boolean) => {
    if (actif && typeof Notification !== 'undefined' && Notification.permission === 'default') {
      const p = await Notification.requestPermission();
      setPermission(p);
    }
    setNotifications({ active: actif });
  };

  const ajouter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titre.trim()) return;
    addAction({ titre: titre.trim(), type, date: date || undefined });
    setTitre('');
    setDate('');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Actions"
        accent="à faire"
        description="Votre liste de tâches : ce que le calcul vous Signale, ce que vous ajoutez, et ce que vous avez déjà traité. Tout reste sur cet appareil."
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card title="À faire" icon={<ListChecks className="h-4 w-4" />}>
          <div className="text-2xl font-bold text-ink">{stats.aFaire}</div>
          <div className="text-xs text-ink-faint">
            {stats.enRetard > 0 ? `dont ${stats.enRetard} en retard` : 'rien en retard'}
          </div>
        </Card>
        <Card title="Traitées" icon={<Check className="h-4 w-4" />}>
          <div className="text-2xl font-bold text-lime-300">{stats.faites}</div>
          <div className="text-xs text-ink-faint">depuis la mise en place de la liste</div>
        </Card>
        <Card title="Rappels" icon={<Bell className="h-4 w-4" />}>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-ink-muted">
            <input
              type="checkbox"
              checked={data.notifications.active}
              onChange={(e) => activerNotifications(e.target.checked)}
              className="h-4 w-4 rounded border-line bg-canvas accent-lime-400"
            />
            Notifications du navigateur
          </label>
          {data.notifications.active && permission !== 'granted' && (
            <div className="mt-2 text-xs text-amber-300">
              {permission === 'denied'
                ? 'Autorisation refusée par le navigateur : réactivez-les dans les réglages du site.'
                : 'Autorisez les notifications dans la barre d’adresse du navigateur.'}
            </div>
          )}
          {data.notifications.active && (
            <div className="mt-2 flex items-center gap-2 text-xs text-ink-faint">
              <input
                type="number"
                min={1}
                max={90}
                value={data.notifications.joursAvant}
                onChange={(e) => setNotifications({ joursAvant: Number(e.target.value) })}
                className="w-16 rounded-md border border-line bg-canvas px-2 py-1 text-ink-muted"
                aria-label="Nombre de jours avant l'échéance"
              />
              jours avant l'échéance
            </div>
          )}
        </Card>
      </div>

      {data.notifications.active && (
        <Notice tone="info" title="Les notifications ne fonctionnent que lorsque l'application est ouverte">
          Sans serveur, l'application ne peut pas vous écrire en arrière-plan. Pour un rappel qui
          fonctionne même application fermée, exportez les échéances en calendrier (page{' '}
          <Link to="/echeances" className="underline underline-offset-2">
            Échéances
          </Link>
          ) : le fichier <code>.ics</code> contient le rappel de la veille.
        </Notice>
      )}

      <Card title="Ajouter une action" icon={<Plus className="h-4 w-4" />}>
        <form onSubmit={ajouter} className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
          <Field label="Intitulé">
            <input
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Appeler leecas, envoyer une attestation…"
              className="w-full rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink placeholder:text-ink-faint"
            />
          </Field>
          <Field label="Type">
            <select
              value={type}
              onChange={(e) => setType(e.target.value as TypeAction)}
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
            >
              {TYPES_ACTION.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.libelle}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-lg border border-line bg-canvas px-3 py-2 text-sm text-ink"
            />
          </Field>
          <div className="flex items-end">
            <button type="submit" className="btn-primary h-[38px]">
              <Plus className="h-4 w-4" />
              Ajouter
            </button>
          </div>
        </form>
      </Card>

      <Card title="À faire" icon={<ListChecks className="h-4 w-4" />}>
        {attente.length === 0 ? (
          <EmptyState icon={<Check className="h-6 w-6" />} title="Rien à faire pour l'instant">
            Le calcul ne signale aucune échéance proche. Ajoutez une action ci-dessus si vous en avez
            une en tête.
          </EmptyState>
        ) : (
          <ul className="space-y-2">
            {attente.map((a) => (
              <Ligne key={a.id} action={a} aujourdHui={aujourdHui} />
            ))}
          </ul>
        )}
      </Card>

      {faites.length > 0 && (
        <Card title="Traitées" icon={<Check className="h-4 w-4" />}>
          <ul className="space-y-2">
            {faites.map((a) => (
              <Ligne key={a.id} action={a} aujourdHui={aujourdHui} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

export default ActionsPage;
