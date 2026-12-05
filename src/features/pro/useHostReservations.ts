import { useCallback, useEffect, useState } from 'react';
import { extractError } from '../../api/client';
import { fetchHostReservations, hostReservationAction, type HostReservationFilters } from '../../api/spaces';
import type { HostReservation, HostReservationAction } from '../../shared/apiContract';

export type ReservationTab = 'upcoming' | 'today' | 'past' | 'all';

function isoDay(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return d.toISOString().slice(0, 10);
}

/** Server filters behind each tab (the API decides what each host may see). */
export function filtersFor(tab: ReservationTab): HostReservationFilters {
  switch (tab) {
    case 'today':
      return { from: isoDay(), to: isoDay() };
    case 'upcoming':
      return { from: isoDay() };
    case 'past':
      return { to: isoDay(-1) };
    default:
      return {};
  }
}

/** Bookings received by the host's venues, with confirm / cancel / no-show actions. */
export function useHostReservations() {
  const [tab, setTab] = useState<ReservationTab>('upcoming');
  const [items, setItems] = useState<HostReservation[] | null>(null);
  const [error, setError] = useState('');
  const [busyCode, setBusyCode] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');

  const load = useCallback(async (current: ReservationTab) => {
    setError('');
    setItems(null);
    try {
      setItems(await fetchHostReservations(filtersFor(current)));
    } catch (err) {
      setError(extractError(err, 'Impossible de charger les réservations.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load(tab));
  }, [load, tab]);

  /** Returns true when the server accepted the action. */
  const act = async (code: string, action: HostReservationAction, reason?: string): Promise<boolean> => {
    setBusyCode(code);
    setActionError('');
    try {
      const updated = await hostReservationAction(code, action, reason);
      setItems((prev) => prev?.map((r) => (r.booking_code === code ? updated : r)) ?? prev);
      return true;
    } catch (err) {
      setActionError(extractError(err, 'Action impossible.'));
      return false;
    } finally {
      setBusyCode(null);
    }
  };

  return { tab, setTab, items, error, retry: () => load(tab), busyCode, actionError, dismissActionError: () => setActionError(''), act };
}
