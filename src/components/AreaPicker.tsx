import { Check, Crown, DoorClosed, Users } from 'lucide-react';
import { cx, formatFCFA } from '../lib/utils';
import type { DiningArea, DiningAreaKind } from '../types';
import { Badge } from './ui';

/** "jusqu’à 12 pers. · dès 4 pers. · + 10 000 FCFA" */
function areaFacts(area: DiningArea): string {
  return [
    `jusqu’à ${area.maxCapacity} pers.`,
    area.minGuests ? `dès ${area.minGuests} pers.` : null,
    area.supplement ? `+ ${formatFCFA(area.supplement)}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

/** Dining area selector (main room, VIP room, private room): one tile per area. */
export function AreaPicker({
  areas,
  value,
  onChange,
}: {
  areas: DiningArea[];
  value: DiningAreaKind;
  onChange: (area: DiningAreaKind) => void;
}) {
  return (
    <div role="radiogroup" aria-label="Espace" className="flex flex-col gap-2">
      {areas.map((a) => {
        const selected = a.area === value;
        return (
          <button
            key={a.area}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(a.area)}
            className={cx(
              'flex items-start justify-between gap-3 rounded border bg-surface p-3 text-left transition-colors',
              selected ? 'border-espresso bg-linen/60 ring-1 ring-espresso' : 'border-line hover:border-line-strong'
            )}
          >
            <span className="min-w-0">
              <span className="block text-sm font-bold text-ink">{a.label}</span>
              <span className="mt-0.5 block text-xs text-ink-secondary">{areaFacts(a)}</span>
              {a.description ? <span className="mt-1 block text-xs text-ink-muted">{a.description}</span> : null}
            </span>
            {selected ? <Check size={16} className="mt-0.5 shrink-0 text-espresso" /> : null}
          </button>
        );
      })}
    </div>
  );
}

/** "Salles disponibles": VIP and private rooms, so guests know before booking. */
export function AreasInfo({ areas }: { areas: DiningArea[] }) {
  const extra = areas.filter((a) => a.area !== 'main');
  if (!extra.length) return null;
  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap gap-2">
        {extra.map((a) => (
          <Badge key={a.area} tone="subtle">
            {a.area === 'vip' ? <Crown size={13} /> : <DoorClosed size={13} />}
            {a.label}
            <span className="inline-flex items-center gap-1 font-medium">
              · <Users size={12} /> {a.maxCapacity}
            </span>
          </Badge>
        ))}
      </div>
      <p className="text-sm text-ink-secondary">
        Choisissez l’espace au moment de réserver
        {extra.some((a) => a.supplement) ? ', le supplément éventuel est réglé sur place.' : '.'}
      </p>
    </div>
  );
}
