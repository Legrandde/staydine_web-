import { CalendarClock, History } from 'lucide-react';
import { useEffect, useState } from 'react';
import { api, toApiId } from '../../api/client';
import { changeBooking, fetchChangeOptions } from '../../api/bookingChanges';
import { Alert, Button, Field, Input, Modal, Select } from '../../components/ui';
import { addDaysISO, formatFCFA, todayISO } from '../../lib/utils';
import { AVAILABILITY_ENDPOINTS } from '../../shared/apiContract';
import type { ApiRestaurantSlots, ReservationChangeEntry, ReservationChangeOptions } from '../../shared/apiContract';
import type { Reservation } from '../../types';
import { BookingNotesFields } from './BookingNotes';

const FIELD_LABELS: Record<string, string> = {
  check_in_date: 'Arrivée',
  check_out_date: 'Départ',
  guests: 'Voyageurs',
  reservation_date: 'Date',
  reservation_time: 'Heure',
  number_of_people: 'Couverts',
  table: 'Table',
  arrival_time: 'Heure d’arrivée',
  special_requests: 'Demandes',
  amount_total: 'Total',
};

const nightsOf = (res: Reservation) => Math.max(1, parseInt(res.timeOrNights, 10) || 1);

/**
 * "Modifier la réservation" (Booking.com style): dates / time / party while the cancellation is
 * still free, special requests and arrival time until arrival. GuestHub checks availability and
 * recomputes the amounts; its refusal (422) is shown as is.
 */
export function ChangeBookingModal({
  reservation,
  onClose,
  onChanged,
}: {
  reservation: Reservation;
  onClose: () => void;
  onChanged: () => void;
}) {
  const hotel = reservation.kind === 'hotel';
  const [options, setOptions] = useState<ReservationChangeOptions | null>(null);
  const [loadError, setLoadError] = useState('');
  const [date, setDate] = useState(reservation.dateLabel);
  const [nights, setNights] = useState(nightsOf(reservation));
  const [time, setTime] = useState(hotel ? '' : reservation.timeOrNights);
  const [guests, setGuests] = useState(reservation.guests);
  const [arrivalTime, setArrivalTime] = useState(reservation.arrivalTime ?? '');
  const [requests, setRequests] = useState(reservation.specialRequests ?? '');
  const [times, setTimes] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let alive = true;
    fetchChangeOptions(reservation.code)
      .then((o) => alive && setOptions(o))
      .catch((err: unknown) => alive && setLoadError(err instanceof Error ? err.message : 'Chargement impossible.'));
    return () => {
      alive = false;
    };
  }, [reservation.code]);

  // Times served that day for this party (the booking's own slot is shown as taken by itself: the server decides).
  const restaurantId = hotel ? null : toApiId(reservation.venueId);
  useEffect(() => {
    if (!restaurantId) return;
    let alive = true;
    api
      .get<ApiRestaurantSlots>(AVAILABILITY_ENDPOINTS.restaurantSlots(restaurantId), { params: { date, guests } })
      .then((r) => alive && setTimes(r.data.slots.map((s) => s.time)))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [restaurantId, date, guests]);

  const schedule = options?.can_change_schedule ?? false;
  const notes = options?.can_change_notes ?? false;

  const submit = async () => {
    setSaving(true);
    setError('');
    try {
      const notesPart = { special_requests: requests.trim() || null };
      const payload = hotel
        ? {
            ...notesPart,
            arrival_time: arrivalTime || null,
            ...(schedule ? { check_in_date: date, check_out_date: addDaysISO(date, nights), guests } : {}),
          }
        : { ...notesPart, ...(schedule ? { reservation_date: date, reservation_time: time, number_of_people: guests } : {}) };
      await changeBooking(reservation.code, payload);
      onChanged();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Modification impossible.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Modifier la réservation" subtitle={`${reservation.venueName} · ${reservation.code}`} onClose={onClose} className="max-w-[520px]">
      {loadError ? <Alert tone="danger">{loadError}</Alert> : null}
      {!options && !loadError ? <p className="text-sm text-ink-secondary">Chargement…</p> : null}

      {options ? (
        <>
          <p className="mb-3.5 flex items-start gap-2 rounded bg-linen px-3 py-2.5 text-xs text-ink-secondary">
            <CalendarClock size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>{options.reason ?? options.cancellation.policy}</span>
          </p>

          {schedule ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <Field label={hotel ? 'Arrivée' : 'Date'}>
                <Input type="date" min={todayISO()} value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
              </Field>
              {hotel ? (
                <Field label="Nuits">
                  <Input type="number" min={1} max={30} value={nights} onChange={(e) => setNights(Math.max(1, Number(e.target.value)))} />
                </Field>
              ) : (
                <Field label="Heure">
                  <Select value={time} onChange={(e) => setTime(e.target.value)}>
                    {(times.includes(time) ? times : [time, ...times]).map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </Select>
                </Field>
              )}
              <Field label={hotel ? 'Voyageurs' : 'Couverts'}>
                <Input type="number" min={1} max={hotel ? 20 : 30} value={guests} onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))} />
              </Field>
            </div>
          ) : null}

          {notes ? (
            <BookingNotesFields
              requests={requests}
              onRequestsChange={setRequests}
              {...(hotel ? { arrivalTime, onArrivalTimeChange: setArrivalTime } : {})}
            />
          ) : null}

          {error ? <Alert tone="danger">{error}</Alert> : null}

          <div className="mt-2 flex justify-end gap-2">
            <Button variant="linen" onClick={onClose}>
              Fermer
            </Button>
            {notes ? (
              <Button onClick={submit} disabled={saving}>
                {saving ? 'Enregistrement…' : 'Enregistrer'}
              </Button>
            ) : null}
          </div>

          <ChangeHistory entries={options.history} />
        </>
      ) : null}
    </Modal>
  );
}

function ChangeHistory({ entries }: { entries: ReservationChangeEntry[] }) {
  if (!entries.length) return null;
  const show = (field: string, v: string | number | null) =>
    v === null || v === '' ? '—' : field === 'amount_total' ? formatFCFA(Number(v)) : String(v);

  return (
    <div className="mt-5 border-t border-line pt-4">
      <h3 className="mb-2 flex items-center gap-1.5 text-sm font-bold text-ink">
        <History size={15} /> Modifications
      </h3>
      <ul className="flex flex-col gap-2 text-xs text-ink-secondary">
        {entries.map((e) => (
          <li key={e.id}>
            <span className="font-semibold text-ink">
              {e.created_at ? new Date(e.created_at).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : ''}
            </span>{' '}
            {Object.entries(e.changes)
              .map(([field, c]) => `${FIELD_LABELS[field] ?? field} : ${show(field, c.from)} → ${show(field, c.to)}`)
              .join(' · ')}
          </li>
        ))}
      </ul>
    </div>
  );
}
