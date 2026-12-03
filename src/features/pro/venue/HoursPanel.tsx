import { useState, type FormEvent } from 'react';
import { extractError } from '../../../api/client';
import { saveOpenings } from '../../../api/spaces';
import { Alert, Button, Input } from '../../../components/ui';
import { hhmm, OPENING_DAYS, type ApiOpening, type OpeningDayInput } from '../../../shared/apiContract';

function initialDays(openings: ApiOpening[]): OpeningDayInput[] {
  return OPENING_DAYS.map(({ key }) => {
    const o = openings.find((x) => x.day === key);
    return o
      ? { day: key, is_closed: o.is_closed, open_time: hhmm(o.open_time) || '12:00', close_time: hhmm(o.close_time) || '23:00' }
      : { day: key, is_closed: false, open_time: '12:00', close_time: '23:00' };
  });
}

/** Opening hours, the 7 days saved at once (used for table slots). */
export function HoursPanel({ restaurantId, openings, onSaved }: { restaurantId: number; openings: ApiOpening[]; onSaved: (o: ApiOpening[]) => void }) {
  const [days, setDays] = useState(() => initialDays(openings));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  const patch = (i: number, p: Partial<OpeningDayInput>) => {
    setSaved(false);
    setDays((prev) => prev.map((d, idx) => (idx === i ? { ...d, ...p } : d)));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = days.map((d) => (d.is_closed ? { day: d.day, is_closed: true } : d));
      onSaved(await saveOpenings(restaurantId, payload));
      setSaved(true);
    } catch (err) {
      setError(extractError(err, 'Enregistrement impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="rounded-xl border border-line bg-surface p-4">
      <div className="flex flex-col divide-y divide-line">
        {days.map((d, i) => (
          <div key={d.day} className="flex flex-wrap items-center gap-3 py-2.5">
            <span className="w-24 text-sm font-semibold text-ink">{OPENING_DAYS[i].label}</span>
            <label className="flex items-center gap-2 text-sm text-ink-secondary">
              <input type="checkbox" checked={d.is_closed} onChange={(e) => patch(i, { is_closed: e.target.checked })} />
              Fermé
            </label>
            {!d.is_closed ? (
              <span className="flex items-center gap-2">
                <Input type="time" aria-label={`Ouverture ${OPENING_DAYS[i].label}`} value={d.open_time} onChange={(e) => patch(i, { open_time: e.target.value })} className="w-28" required />
                <span className="text-ink-muted">→</span>
                <Input type="time" aria-label={`Fermeture ${OPENING_DAYS[i].label}`} value={d.close_time} onChange={(e) => patch(i, { close_time: e.target.value })} className="w-28" required />
              </span>
            ) : null}
          </div>
        ))}
      </div>
      {error ? <Alert tone="danger" className="mt-3">{error}</Alert> : null}
      <Button type="submit" className="mt-3" disabled={busy}>
        {busy ? 'Enregistrement…' : saved ? 'Horaires enregistrés' : 'Enregistrer les horaires'}
      </Button>
    </form>
  );
}
