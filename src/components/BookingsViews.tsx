import { Calendar, Clock, MapPin, QrCode, Users, UtensilsCrossed, XCircle } from 'lucide-react';
import { useState } from 'react';
import { formatFCFA } from '../lib/utils';
import { passValidity } from '../lib/paymentPolicy';
import type { Reservation } from '../types';
import { PaymentActions, PaymentBadge } from './PaymentStatus';
import { Alert, Button, Chip, SectionHeader } from './ui';
import {
  BookingAmountLines,
  BookingStateBadge,
  BookingStateNotice,
  PassValidityNotice,
  PaymentDue,
} from '../features/booking/BookingStatus';

type BookingFilter = 'all' | 'upcoming' | 'completed' | 'cancelled';

export function BookingsView({
  reservations,
  syncing,
  cancelError,
  onDismissCancelError,
  onCancel,
  onChange,
  onShowPass,
  paymentBusyId,
  onPay,
  onRefreshPayment,
}: {
  reservations: Reservation[];
  syncing?: boolean;
  cancelError?: string;
  onDismissCancelError?: () => void;
  onCancel: (id: string) => void;
  /** "Modifier": dates / party / requests (GuestHub decides what may change). */
  onChange?: (res: Reservation) => void;
  onShowPass: (res: Reservation) => void;
  paymentBusyId: string | null;
  onPay: (res: Reservation) => void;
  onRefreshPayment: (res: Reservation) => void;
}) {
  const [filter, setFilter] = useState<BookingFilter>('all');

  const counts = {
    all: reservations.length,
    upcoming: reservations.filter((r) => r.status === 'upcoming').length,
    completed: reservations.filter((r) => r.status === 'completed').length,
    cancelled: reservations.filter((r) => r.status === 'cancelled').length,
  };

  const visible =
    filter === 'all' ? reservations : reservations.filter((r) => r.status === filter);

  return (
    <section className="mt-8">
      <SectionHeader
        level={1}
        title="Mes réservations"
        sub={syncing ? 'Synchronisation avec votre compte...' : 'Retrouvez vos séjours, tables et Pass QR'}
        action={
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: 'all', label: `Toutes (${counts.all})` },
                { id: 'upcoming', label: `À venir (${counts.upcoming})` },
                { id: 'completed', label: `Validées (${counts.completed})` },
                { id: 'cancelled', label: `Annulées (${counts.cancelled})` },
              ] as const
            ).map((tab) => (
              <Chip key={tab.id} active={filter === tab.id} onClick={() => setFilter(tab.id)}>
                {tab.label}
              </Chip>
            ))}
          </div>
        }
      />

      {cancelError ? (
        <Alert tone="danger" className="mb-4 justify-between">
          <span className="flex items-center gap-2">
            <XCircle size={15} className="shrink-0" /> {cancelError}
          </span>
          {onDismissCancelError ? (
            <Button variant="ghost" onClick={onDismissCancelError}>
              Fermer
            </Button>
          ) : null}
        </Alert>
      ) : null}

      {visible.length === 0 ? (
        <div className="rounded border border-line bg-canvas p-10 text-center text-sm text-ink-secondary">
          Aucune réservation dans cette catégorie.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {visible.map((item) => (
            <article
              key={item.id}
              className="overflow-hidden rounded border border-line bg-surface transition-colors hover:border-line-strong"
            >
              <div className="flex flex-col lg:flex-row">
                {/* Venue Photo */}
                <div className="relative h-[180px] shrink-0 bg-canvas lg:h-auto lg:w-[230px]">
                  <img
                    src={item.venueImage}
                    alt={item.venueName}
                    className="size-full object-cover"
                  />
                  <span className="absolute top-3 left-3 rounded bg-espresso/90 px-2.5 py-1 text-[11px] font-bold text-white">
                    {item.kind === 'hotel' ? 'Hôtel' : 'Restaurant'}
                  </span>
                </div>

                {/* Middle Info */}
                <div className="flex flex-1 flex-col justify-between gap-3 p-5">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold tracking-[-0.015em] text-ink">
                        {item.venueName}
                      </h2>
                      <BookingStateBadge reservation={item} />
                      <PaymentBadge reservation={item} />
                    </div>

                    <div className="mt-1 flex items-center gap-1.5 text-xs text-ink-secondary">
                      <MapPin size={13} /> {item.venueCity}
                    </div>

                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-xs font-medium text-ink">
                      <span className="inline-flex items-center gap-1.5">
                        <Calendar size={14} className="text-ink-muted" /> {item.dateLabel}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock size={14} className="text-ink-muted" /> {item.timeOrNights}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Users size={14} className="text-ink-muted" /> {item.guests} pers.
                      </span>
                      {item.roomName || item.tableName || item.areaLabel ? (
                        <span className="inline-flex items-center gap-1.5 text-ink-secondary">
                          <UtensilsCrossed size={13} className="text-ink-muted" />
                          {item.roomName || [item.areaLabel, item.tableName].filter(Boolean).join(' · ')}
                        </span>
                      ) : null}
                    </div>

                    {item.preOrderItems?.length ? (
                      <div className="mt-3 rounded bg-canvas px-3 py-2 text-xs text-ink-secondary">
                        <strong className="text-ink">Menu inclus :</strong>{' '}
                        {item.preOrderItems.map((p) => `${p.quantity} × ${p.name}`).join(', ')}
                      </div>
                    ) : null}
                  </div>

                  <BookingStateNotice reservation={item} />
                  {item.state !== 'availability_checked' ? <PassValidityNotice reservation={item} /> : null}
                  <PaymentDue reservation={item}>
                    <PaymentActions
                      reservation={item}
                      busy={paymentBusyId === item.id}
                      onPay={onPay}
                      onRefresh={onRefreshPayment}
                    />
                  </PaymentDue>
                </div>

                {/* Right Ticket Stub */}
                <div className="flex flex-row items-center justify-between gap-4 border-t border-dashed border-line-strong bg-canvas/60 p-5 lg:w-[230px] lg:flex-col lg:items-end lg:border-t-0 lg:border-l">
                  <div className="lg:text-right">
                    <div className="text-[11px] font-semibold text-ink-muted uppercase">Référence</div>
                    <div className="font-mono text-sm font-extrabold tracking-wider text-ink">
                      {item.code}
                    </div>
                    <div className="mt-1.5 text-base font-extrabold text-ink">
                      {item.amounts?.total || item.totalPrice
                        ? formatFCFA(item.amounts?.total || item.totalPrice || 0)
                        : 'Sur place'}
                    </div>
                    <BookingAmountLines reservation={item} className="mt-1 flex flex-col gap-0.5 text-xs text-ink-secondary lg:items-end" />
                  </div>

                  {item.status === 'upcoming' ? (
                    <div className="flex flex-wrap items-center gap-2 lg:w-full lg:flex-col">
                      <Button variant="secondary" block onClick={() => onShowPass(item)}>
                        <QrCode size={15} /> {passValidity(item) === 'valid' ? 'Voir le Pass QR' : 'Pass QR (pas encore valable)'}
                      </Button>
                      {onChange && item.serverId ? (
                        <Button variant="linen" block onClick={() => onChange(item)}>
                          Modifier
                        </Button>
                      ) : null}
                      <Button variant="danger" block onClick={() => onCancel(item.id)}>
                        Annuler
                      </Button>
                    </div>
                  ) : null}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
