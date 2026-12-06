import { Check, Users } from 'lucide-react';
import { cx } from '../../lib/utils';
import type { TableOption } from '../../types';

/** Optional table preference: the restaurant seats the party when none is chosen (C4). */
export function TablePicker({
  tables,
  guests,
  selectedId,
  onSelect,
}: {
  tables: TableOption[];
  guests: number;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
}) {
  return (
    <>
      <p className="mt-0.5 mb-3.5 text-sm text-ink-secondary">
        Sans choix de votre part, le restaurant vous attribue une table. S’il n’est plus libre, vous serez placé à une autre table.
      </p>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {tables.map((t) => {
          const isSelected = t.id === selectedId;
          const unfit = guests > t.capacity || (t.minGuests != null && guests < t.minGuests);
          return (
            <button
              key={t.id}
              type="button"
              disabled={unfit}
              onClick={() => onSelect(isSelected ? null : t.id)}
              className={cx(
                'flex items-center justify-between gap-3 rounded p-3.5 text-left transition-colors disabled:cursor-not-allowed disabled:opacity-50',
                isSelected ? 'border-2 border-espresso bg-linen/60' : 'border border-line bg-surface hover:border-line-strong'
              )}
            >
              <span>
                <span className="block text-[15px] font-bold text-ink">{t.name}</span>
                <span className="mt-0.5 inline-flex items-center gap-1 text-xs text-ink-secondary">
                  <Users size={12} /> Jusqu’à {t.capacity} couverts
                </span>
              </span>
              {isSelected ? <Check size={16} className="text-espresso" /> : null}
            </button>
          );
        })}
      </div>
    </>
  );
}
