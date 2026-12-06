import { Minus, Plus } from 'lucide-react';
import { IconButton } from '../../components/ui';
import { cx, formatFCFA } from '../../lib/utils';
import type { MenuItem } from '../../types';

/** Dishes to pre-order with the table (attached to the QR pass, C3). */
export function PreOrderMenu({
  menu,
  cart,
  onChange,
}: {
  menu: MenuItem[];
  cart: Record<string, number>;
  onChange: (id: string, delta: number) => void;
}) {
  return (
    <>
      <p className="mt-0.5 mb-3.5 text-sm text-ink-secondary">
        {menu.length
          ? 'Sélectionnez vos plats maintenant : le serveur scannera votre QR code sur votre téléphone pour retrouver immédiatement votre table et votre commande.'
          : 'La carte de ce restaurant n’est pas encore disponible en ligne.'}
      </p>
      <div className="flex flex-col gap-3">
        {menu.map((item) => {
          const qty = cart[item.id] ?? 0;
          return (
            <div
              key={item.id}
              className={cx(
                'flex items-center justify-between gap-3.5 rounded border bg-surface p-3 transition-colors',
                qty > 0 ? 'border-espresso bg-linen/50' : 'border-line'
              )}
            >
              <img src={item.image} alt={item.name} className="size-16 shrink-0 rounded object-cover sm:size-[72px]" />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[15px] font-bold text-ink">{item.name}</span>
                  <span className="rounded bg-canvas px-1.5 py-0.5 text-[10px] font-semibold text-ink-secondary">
                    {item.category}
                  </span>
                </div>
                <div className="mt-0.5 text-[13px] text-ink-secondary">{item.description}</div>
                <div className="mt-1 text-sm font-bold text-ink">{formatFCFA(item.price)}</div>
              </div>
              <div className="flex items-center gap-2">
                {qty > 0 ? (
                  <>
                    <IconButton small tone="linen" aria-label={`Retirer ${item.name}`} onClick={() => onChange(item.id, -1)}>
                      <Minus size={14} />
                    </IconButton>
                    <span className="min-w-4 text-center text-sm font-bold">{qty}</span>
                  </>
                ) : null}
                <IconButton small tone="espresso" aria-label={`Ajouter ${item.name}`} onClick={() => onChange(item.id, 1)}>
                  <Plus size={14} />
                </IconButton>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
