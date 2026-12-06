import { useCallback, useEffect, useState } from 'react';
import { extractError } from '../../../api/client';
import { fetchHostDashboard } from '../../../api/spaces';
import { Alert, Button } from '../../../components/ui';
import { addDaysISO, cx, formatFCFA, todayISO } from '../../../lib/utils';
import type { HostDashboard } from '../../../shared/apiContract';
import { DailyBarChart } from './DailyBarChart';

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

function Tile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded border border-line bg-surface p-4">
      <p className="text-xs font-semibold text-ink-secondary">{label}</p>
      <p className="mt-1 text-2xl font-extrabold tracking-[-0.02em] text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-xs text-ink-muted">{hint}</p> : null}
    </div>
  );
}

const pct = (n: number) => `${n.toLocaleString('fr-FR', { maximumFractionDigits: 1 })} %`;
const dayLabel = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/** /pro — booking statistics and revenue of the host's venues. */
export function ProDashboardPage() {
  const [range, setRange] = useState<Range>(30);
  const [data, setData] = useState<HostDashboard | null>(null);
  const [error, setError] = useState('');
  const [showTable, setShowTable] = useState(false);

  const load = useCallback(async (days: Range) => {
    setError('');
    setData(null);
    try {
      setData(await fetchHostDashboard(addDaysISO(todayISO(), -(days - 1)), todayISO()));
    } catch (err) {
      setError(extractError(err, 'Tableau de bord indisponible.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load(range));
  }, [load, range]);

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-ink-secondary">
          {data ? `Du ${dayLabel(data.period.from)} au ${dayLabel(addDaysISO(data.period.to, -1))}` : 'Période'}
        </p>
        <div className="flex gap-1" role="tablist" aria-label="Période">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="tab"
              aria-selected={range === r}
              onClick={() => setRange(r)}
              className={cx('rounded px-3 py-1.5 text-sm font-semibold', range === r ? 'bg-espresso text-white' : 'bg-linen text-ink-secondary hover:text-ink')}
            >
              {r} jours
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <Alert tone="danger" className="justify-between">
          <span>{error}</span>
          <Button variant="ghost" onClick={() => void load(range)}>
            Réessayer
          </Button>
        </Alert>
      ) : !data ? (
        <p className="text-sm text-ink-secondary">Chargement des statistiques…</p>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Tile label="Chiffre d’affaires encaissé" value={formatFCFA(data.revenue.collected)} hint="Paiements validés" />
            <Tile label="Net à recevoir" value={formatFCFA(data.revenue.net)} hint={`Commission Staydine ${formatFCFA(data.revenue.commission)}`} />
            <Tile label="Chiffre d’affaires attendu" value={formatFCFA(data.revenue.expected)} hint="Séjours non annulés" />
            <Tile label="Taux d’occupation" value={pct(data.occupancy.rate)} hint={`${data.occupancy.room_nights} nuitées · ${data.venues.rooms} chambres`} />
            <Tile label="Réservations" value={String(data.bookings.total)} hint={`${data.bookings.stays} séjours · ${data.bookings.tables} tables`} />
            <Tile label="Taux d’annulation" value={pct(data.bookings.cancellation_rate)} hint={`${data.bookings.by_status.no_show} non présentés`} />
            <Tile label="Couverts" value={String(data.covers)} hint="Tables honorées" />
            <Tile label="Arrivées aujourd’hui" value={String(data.today.arrivals)} hint={`${data.today.departures} départs`} />
            <Tile
              label="En attente de confirmation"
              value={String((data.bookings.by_status.pending ?? 0) + (data.bookings.by_status.availability_checked ?? 0))}
              hint={`${data.bookings.by_status.payment_pending ?? 0} en attente de paiement`}
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <DailyBarChart title="Réservations par jour d’arrivée" points={data.daily.map((d) => ({ date: d.date, value: d.bookings }))} format={(n) => String(n)} />
            <DailyBarChart title="Chiffre d’affaires encaissé par jour" points={data.daily.map((d) => ({ date: d.date, value: d.revenue }))} format={formatFCFA} />
          </div>

          <div>
            <Button variant="ghost" onClick={() => setShowTable((s) => !s)} aria-expanded={showTable}>
              {showTable ? 'Masquer le tableau' : 'Voir les données en tableau'}
            </Button>
            {showTable ? (
              <div className="mt-2 max-h-80 overflow-auto rounded border border-line bg-surface">
                <table className="w-full text-left text-sm">
                  <thead className="sticky top-0 bg-linen text-xs text-ink-secondary">
                    <tr>
                      <th className="px-3 py-2">Jour</th>
                      <th className="px-3 py-2 text-right">Réservations</th>
                      <th className="px-3 py-2 text-right">Encaissé</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.daily.map((d) => (
                      <tr key={d.date} className="border-t border-line">
                        <td className="px-3 py-1.5 text-ink">{dayLabel(d.date)}</td>
                        <td className="px-3 py-1.5 text-right text-ink">{d.bookings}</td>
                        <td className="px-3 py-1.5 text-right text-ink">{formatFCFA(d.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}
