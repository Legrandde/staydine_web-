import { BedDouble, Clock, UtensilsCrossed, X } from 'lucide-react';
import type { RecentSearch } from '../shared/apiContract';

/** Last searches of the account, under the hero search bar: one click runs it again. */
export function RecentSearches({
  items,
  onPick,
  onRemove,
  onClear,
}: {
  items: RecentSearch[];
  onPick: (s: RecentSearch) => void;
  onRemove?: (id: number) => void;
  onClear?: () => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 text-left" aria-label="Recherches récentes">
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-white/90">
        <Clock size={13} /> Récemment
      </span>
      {items.slice(0, 6).map((s) => (
        <span key={s.id} className="inline-flex items-center overflow-hidden rounded-full bg-surface/90 text-xs font-semibold text-ink">
          <button type="button" className="inline-flex items-center gap-1 py-1.5 pl-3 pr-1.5 hover:bg-linen" onClick={() => onPick(s)}>
            {s.type === 'restaurant' ? <UtensilsCrossed size={12} /> : <BedDouble size={12} />}
            {s.query}
          </button>
          {onRemove ? (
            <button
              type="button"
              className="py-1.5 pl-1 pr-2.5 text-ink-secondary hover:text-ink"
              aria-label={`Retirer ${s.query}`}
              onClick={() => onRemove(s.id)}
            >
              <X size={12} />
            </button>
          ) : null}
        </span>
      ))}
      {onClear ? (
        <button type="button" className="text-xs font-semibold text-white/90 underline-offset-2 hover:underline" onClick={onClear}>
          Effacer
        </button>
      ) : null}
    </div>
  );
}
