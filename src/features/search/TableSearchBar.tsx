import { CalendarClock, X } from 'lucide-react';
import { todayISO } from '../../lib/utils';
import { DEFAULT_TABLE_SEARCH, SEARCH_TIMES, type TableSearch } from './tableSearch';

const field = 'h-[38px] rounded border border-line bg-surface px-2.5 text-sm font-medium text-ink outline-none';

/**
 * Date, time and party of a restaurant search. When set, the list only keeps restaurants that
 * still have a table for these criteria (checked by GuestHub).
 */
export function TableSearchBar({
  value,
  onChange,
  hiddenCount,
  showHidden,
  onToggleHidden,
}: {
  value: TableSearch | null;
  onChange: (next: TableSearch | null) => void;
  /** Restaurants full or closed for these criteria. */
  hiddenCount: number;
  showHidden: boolean;
  onToggleHidden: () => void;
}) {
  if (!value) {
    return (
      <button
        type="button"
        className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-espresso underline-offset-2 hover:underline"
        onClick={() => onChange(DEFAULT_TABLE_SEARCH())}
      >
        <CalendarClock size={16} /> Voir seulement les restaurants avec une table libre à une heure précise
      </button>
    );
  }

  const set = (patch: Partial<TableSearch>) => onChange({ ...value, ...patch });

  return (
    <div className="mt-3 flex flex-wrap items-center gap-2 rounded border border-line bg-canvas p-2.5 text-sm">
      <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
        <CalendarClock size={16} /> Table libre
      </span>
      <input
        type="date"
        aria-label="Date"
        className={field}
        min={todayISO()}
        value={value.date}
        onChange={(e) => e.target.value && set({ date: e.target.value })}
      />
      <select aria-label="Heure" className={field} value={value.time} onChange={(e) => set({ time: e.target.value })}>
        {(SEARCH_TIMES.includes(value.time) ? SEARCH_TIMES : [value.time, ...SEARCH_TIMES]).map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <select
        aria-label="Nombre de personnes"
        className={field}
        value={value.guests}
        onChange={(e) => set({ guests: Number(e.target.value) })}
      >
        {[1, 2, 3, 4, 5, 6, 8, 10, 12].map((n) => (
          <option key={n} value={n}>
            {n} pers.
          </option>
        ))}
      </select>
      <button
        type="button"
        className="inline-flex items-center gap-1 rounded px-2 py-1.5 text-ink-secondary hover:bg-linen"
        onClick={() => onChange(null)}
      >
        <X size={15} /> Retirer
      </button>
      {hiddenCount > 0 ? (
        <button type="button" className="ml-auto font-semibold text-espresso hover:underline" onClick={onToggleHidden}>
          {showHidden
            ? 'Masquer les restaurants complets'
            : `${hiddenCount} restaurant${hiddenCount > 1 ? 's' : ''} complet${hiddenCount > 1 ? 's' : ''} ou fermé${hiddenCount > 1 ? 's' : ''} à ${value.time} masqué${hiddenCount > 1 ? 's' : ''} · Afficher`}
        </button>
      ) : null}
    </div>
  );
}
