import { Minus, Plus } from 'lucide-react';
import { IconButton } from './ui';

/** Party size stepper bounded by `min`..`max` (e.g. the chosen dining area). */
export function GuestsStepper({
  value,
  min,
  max,
  onChange,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (guests: number) => void;
}) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  return (
    <div className="flex items-center justify-between gap-2 rounded border border-line bg-surface px-2 py-1.5">
      <IconButton small tone="linen" aria-label="Une personne de moins" disabled={value <= min} onClick={() => onChange(clamp(value - 1))} className="disabled:opacity-40">
        <Minus size={14} />
      </IconButton>
      <span className="text-sm font-bold text-ink" aria-live="polite">
        {value} pers.
      </span>
      <IconButton small tone="linen" aria-label="Une personne de plus" disabled={value >= max} onClick={() => onChange(clamp(value + 1))} className="disabled:opacity-40">
        <Plus size={14} />
      </IconButton>
    </div>
  );
}
