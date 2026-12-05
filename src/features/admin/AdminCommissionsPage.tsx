import { useCallback, useEffect, useState } from 'react';
import { extractError } from '../../api/client';
import { fetchCommissionStatement, setVenueCommission } from '../../api/spaces';
import { Alert, Button, Field, Input } from '../../components/ui';
import { formatFCFA, todayISO } from '../../lib/utils';
import type { CommissionStatement } from '../../shared/apiContract';

const monthStart = () => `${todayISO().slice(0, 8)}01`;

function RateEditor({ type, id, rate, custom, onSaved }: { type: 'hotels'; id: number; rate: number; custom: boolean; onSaved: () => void }) {
  const [value, setValue] = useState(String(rate));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const save = async (next: number | null) => {
    setBusy(true);
    setError('');
    try {
      await setVenueCommission(type, id, next);
      onSaved();
    } catch (err) {
      setError(extractError(err, 'Taux refusé.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Input type="number" min={0} max={50} step={0.5} value={value} onChange={(e) => setValue(e.target.value)} className="w-24" aria-label="Taux de commission (%)" />
      <Button size="xs" variant="secondary" disabled={busy || Number(value) === rate} onClick={() => void save(Number(value))}>
        Appliquer
      </Button>
      {custom ? (
        <Button size="xs" variant="ghost" disabled={busy} onClick={() => void save(null)}>
          Taux par défaut
        </Button>
      ) : null}
      {error ? <span className="text-xs text-danger">{error}</span> : null}
    </div>
  );
}

/** Admin › commissions: statement per venue for a period and per-venue rates. */
export function AdminCommissionsPage() {
  const [from, setFrom] = useState(monthStart());
  const [to, setTo] = useState(todayISO());
  const [data, setData] = useState<CommissionStatement | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await fetchCommissionStatement(from, to));
    } catch (err) {
      setError(extractError(err, 'Relevé indisponible.'));
    }
  }, [from, to]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <div className="w-44"><Field label="Du"><Input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field></div>
        <div className="w-44"><Field label="Au"><Input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field></div>
      </div>
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {!data ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            {[
              ['Encaissé', data.totals.collected],
              ['Commission Staydine', data.totals.commission],
              ['À reverser aux établissements', data.totals.payout],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-line bg-surface p-4">
                <p className="text-xs font-semibold text-ink-secondary">{label}</p>
                <p className="mt-1 text-2xl font-extrabold text-ink">{formatFCFA(Number(value))}</p>
              </div>
            ))}
          </div>
          <p className="text-xs text-ink-muted">
            Taux par défaut : {data.default_rate} %. Le taux est figé sur chaque paiement au moment de l’encaissement.
          </p>
          <div className="overflow-x-auto rounded-xl border border-line bg-surface">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-linen text-xs text-ink-secondary">
                <tr>
                  <th className="px-3 py-2">Établissement</th>
                  <th className="px-3 py-2 text-right">Paiements</th>
                  <th className="px-3 py-2 text-right">Encaissé</th>
                  <th className="px-3 py-2 text-right">Commission</th>
                  <th className="px-3 py-2 text-right">À reverser</th>
                  <th className="px-3 py-2">Taux (%)</th>
                </tr>
              </thead>
              <tbody>
                {data.venues.length === 0 ? (
                  <tr><td colSpan={6} className="px-3 py-6 text-center text-ink-secondary">Aucun paiement sur la période.</td></tr>
                ) : (
                  data.venues.map((row, i) => (
                    <tr key={row.venue?.id ?? `none-${i}`} className="border-t border-line">
                      <td className="px-3 py-2 text-ink">{row.venue?.name ?? 'Établissement inconnu'}</td>
                      <td className="px-3 py-2 text-right text-ink">{row.payments}</td>
                      <td className="px-3 py-2 text-right text-ink">{formatFCFA(row.collected)}</td>
                      <td className="px-3 py-2 text-right text-ink">{formatFCFA(row.commission)}</td>
                      <td className="px-3 py-2 text-right text-ink">{formatFCFA(row.payout)}</td>
                      <td className="px-3 py-2">
                        {row.venue ? (
                          <RateEditor type="hotels" id={row.venue.id} rate={row.venue.commission_rate} custom={row.venue.custom_rate} onSaved={() => void load()} />
                        ) : null}
                      </td>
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
