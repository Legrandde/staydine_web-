import { useCallback, useEffect, useState } from 'react';
import { extractError } from '../../api/client';
import { downloadAdminPaymentsCsv, fetchAdminPayments, fetchAdminReservations } from '../../api/spaces';
import { Alert, Badge, Button, Field, Input, Select } from '../../components/ui';
import { formatFCFA } from '../../lib/utils';
import { RefundButton } from './RefundButton';
import type { AdminPaymentsResponse, AdminReservation, ApiReservationStatus, PaymentStatus } from '../../shared/apiContract';

const BOOKING_STATUS: Record<ApiReservationStatus, string> = {
  pending: 'En attente',
  availability_checked: 'À confirmer',
  payment_pending: 'Paiement attendu',
  confirmed: 'Confirmée',
  completed: 'Terminée',
  cancelled: 'Annulée',
  no_show: 'Non présenté',
};
const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  pending: 'En cours',
  completed: 'Payé',
  refunded: 'Remboursé',
  failed: 'Échoué',
  cancelled: 'Abandonné',
};
const day = (iso: string | null) => (iso ? new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString('fr-FR') : '—');

function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Admin › every booking (stays and tables) with filters. */
export function AdminReservationsPage() {
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<'' | 'hotel' | 'restaurant'>('');
  const [status, setStatus] = useState<'' | ApiReservationStatus>('');
  const [items, setItems] = useState<AdminReservation[] | null>(null);
  const [error, setError] = useState('');
  const query = useDebounced(q.trim());

  const load = useCallback(async () => {
    setError('');
    try {
      setItems(await fetchAdminReservations({ q: query || undefined, kind: kind || undefined, status: status || undefined }));
    } catch (err) {
      setError(extractError(err, 'Liste indisponible.'));
    }
  }, [query, kind, status]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-x-3 sm:grid-cols-[2fr_1fr_1fr]">
        <Field label="Référence ou email du client">
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="SD-HTL-… ou awa@…" />
        </Field>
        <Field label="Type">
          <Select value={kind} onChange={(e) => setKind(e.target.value as typeof kind)}>
            <option value="">Tous</option>
            <option value="hotel">Séjours</option>
            <option value="restaurant">Tables</option>
          </Select>
        </Field>
        <Field label="Statut">
          <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
            <option value="">Tous</option>
            {(Object.keys(BOOKING_STATUS) as ApiReservationStatus[]).map((s) => (
              <option key={s} value={s}>{BOOKING_STATUS[s]}</option>
            ))}
          </Select>
        </Field>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {!items ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : (
        <div className="overflow-x-auto rounded border border-line bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-linen text-xs text-ink-secondary">
              <tr>
                <th className="px-3 py-2">Référence</th>
                <th className="px-3 py-2">Établissement</th>
                <th className="px-3 py-2">Client</th>
                <th className="px-3 py-2">Date</th>
                <th className="px-3 py-2">Statut</th>
                <th className="px-3 py-2 text-right">Montant</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-ink-secondary">Aucune réservation.</td></tr>
              ) : (
                items.map((r) => (
                  <tr key={r.booking_code} className="border-t border-line">
                    <td className="px-3 py-2 font-mono text-xs text-ink">{r.booking_code}</td>
                    <td className="px-3 py-2 text-ink">{r.venue}<span className="block text-xs text-ink-muted">{r.unit}</span></td>
                    <td className="px-3 py-2 text-ink">{r.guest.name}<span className="block text-xs text-ink-muted">{r.guest.email}</span></td>
                    <td className="px-3 py-2 text-ink">{day(r.starts_at)}</td>
                    <td className="px-3 py-2"><Badge tone="outline">{BOOKING_STATUS[r.status] ?? r.status}</Badge></td>
                    <td className="px-3 py-2 text-right text-ink">
                      {r.amount !== null ? formatFCFA(r.amount) : '—'}
                      {r.payment_status ? <span className="block text-xs text-ink-muted">{PAYMENT_STATUS[r.payment_status]}</span> : null}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Admin › every payment with commission and payout, totals and CSV export. */
export function AdminPaymentsPage() {
  const [status, setStatus] = useState<'' | PaymentStatus>('completed');
  const [res, setRes] = useState<AdminPaymentsResponse | null>(null);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setRes(await fetchAdminPayments({ status: status || undefined }));
    } catch (err) {
      setError(extractError(err, 'Liste indisponible.'));
    }
  }, [status]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const exportCsv = async () => {
    setExporting(true);
    try {
      await downloadAdminPaymentsCsv({ status: status || undefined });
    } catch (err) {
      setError(extractError(err, 'Export impossible.'));
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="w-48">
          <Field label="Statut">
            <Select value={status} onChange={(e) => setStatus(e.target.value as typeof status)}>
              <option value="">Tous</option>
              {(Object.keys(PAYMENT_STATUS) as PaymentStatus[]).map((s) => (
                <option key={s} value={s}>{PAYMENT_STATUS[s]}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Button variant="outline" className="mb-3.5" disabled={exporting} onClick={() => void exportCsv()}>
          {exporting ? 'Export…' : 'Exporter en CSV'}
        </Button>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {!res ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : (
        <>
          <p className="text-sm text-ink-secondary">
            {res.totals.count} paiement(s) · encaissé net {formatFCFA(res.totals.collected)} · remboursé {formatFCFA(res.totals.refunded)} · commission {formatFCFA(res.totals.commission)} · à reverser {formatFCFA(res.totals.payout)}
          </p>
          <div className="overflow-x-auto rounded border border-line bg-surface">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-linen text-xs text-ink-secondary">
                <tr>
                  <th className="px-3 py-2">Date</th>
                  <th className="px-3 py-2">Référence</th>
                  <th className="px-3 py-2">Établissement</th>
                  <th className="px-3 py-2">Moyen</th>
                  <th className="px-3 py-2">Statut</th>
                  <th className="px-3 py-2 text-right">Montant</th>
                  <th className="px-3 py-2 text-right">Commission</th>
                  <th className="px-3 py-2 text-right">À reverser</th>
                  <th className="px-3 py-2"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {res.data.length === 0 ? (
                  <tr><td colSpan={9} className="px-3 py-6 text-center text-ink-secondary">Aucun paiement.</td></tr>
                ) : (
                  res.data.map((p) => (
                    <tr key={p.id} className="border-t border-line">
                      <td className="px-3 py-2 text-ink">{day(p.paid_at ?? p.created_at)}</td>
                      <td className="px-3 py-2 font-mono text-xs text-ink">{p.booking_code}</td>
                      <td className="px-3 py-2 text-ink">{p.venue ?? '—'}</td>
                      <td className="px-3 py-2 text-ink">{p.method}</td>
                      <td className="px-3 py-2"><Badge tone="outline">{PAYMENT_STATUS[p.status] ?? p.status}</Badge></td>
                      <td className="px-3 py-2 text-right text-ink">
                        {formatFCFA(p.amount)}
                        {p.refunded > 0 ? <span className="block text-xs text-ink-muted">remboursé {formatFCFA(p.refunded)}</span> : null}
                      </td>
                      <td className="px-3 py-2 text-right text-ink">
                        {p.commission !== null ? `${formatFCFA(p.commission)} (${p.commission_rate} %)` : '—'}
                      </td>
                      <td className="px-3 py-2 text-right text-ink">{p.payout !== null ? formatFCFA(p.payout) : '—'}</td>
                      <td className="px-3 py-2"><RefundButton payment={p} onDone={() => void load()} /></td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
