import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { extractError } from '../../api/client';
import { fetchClaim, replyToClaim, type ClaimSpace } from '../../api/spaces';
import { Alert, Badge, Button } from '../../components/ui';
import { cx, formatFCFA } from '../../lib/utils';
import { CLAIM_CATEGORY_LABELS, CLAIM_STATUS_LABELS, type ClaimDetail } from '../../shared/apiContract';
import { CLAIM_TONE } from './claimTone';

const ROLE_LABEL = { guest: 'Client', host: 'Établissement', admin: 'Staydine' } as const;
const when = (iso: string | null) => (iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

/** One claim: header, message thread, reply box; `footer` lets the admin add the decision form. */
export function ClaimThread({
  space,
  id,
  footer,
}: {
  space: ClaimSpace;
  id: number;
  footer?: (claim: ClaimDetail, onChange: (c: ClaimDetail) => void) => ReactNode;
}) {
  const [claim, setClaim] = useState<ClaimDetail | null>(null);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError('');
    try {
      setClaim(await fetchClaim(space, id));
    } catch (err) {
      setError(extractError(err, 'Réclamation introuvable.'));
    }
  }, [space, id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      setClaim(await replyToClaim(space, id, body.trim()));
      setBody('');
    } catch (err) {
      setError(extractError(err, 'Message non envoyé.'));
    } finally {
      setBusy(false);
    }
  };

  if (!claim) return error ? <Alert tone="danger">{error}</Alert> : <p className="text-sm text-ink-secondary">Chargement…</p>;
  const closed = claim.status === 'resolved' || claim.status === 'rejected';
  const mine = space === 'guest' ? 'guest' : space === 'host' ? 'host' : 'admin';

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-xl border border-line bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <p className="font-semibold text-ink">
              #{claim.id} · {claim.subject}
            </p>
            <p className="text-xs text-ink-secondary">
              {CLAIM_CATEGORY_LABELS[claim.category]} · {claim.venue_name} · Réf. {claim.booking_code}
              {space !== 'guest' && claim.guest_name ? ` · ${claim.guest_name}` : ''}
            </p>
          </div>
          <Badge tone={CLAIM_TONE[claim.status]}>{CLAIM_STATUS_LABELS[claim.status]}</Badge>
        </div>
        {claim.resolution ? (
          <p className="mt-3 rounded-lg bg-linen p-3 text-sm text-ink">
            <span className="font-semibold">Décision de Staydine : </span>
            {claim.resolution}
            {claim.refund_amount ? ` Remboursement : ${formatFCFA(claim.refund_amount)}.` : ''}
          </p>
        ) : null}
      </div>

      <ol className="flex flex-col gap-2" aria-label="Échanges">
        {claim.messages.map((m) => (
          <li key={m.id} className={cx('max-w-[85%] rounded-xl border p-3', m.author_role === mine ? 'self-end border-espresso/20 bg-linen' : 'self-start border-line bg-surface')}>
            <p className="text-xs font-semibold text-ink-secondary">
              {m.author_name ?? ROLE_LABEL[m.author_role]} · {ROLE_LABEL[m.author_role]} · {when(m.created_at)}
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-ink">{m.body}</p>
          </li>
        ))}
      </ol>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {closed ? (
        <p className="text-sm text-ink-secondary">Cette réclamation est close.</p>
      ) : (
        <form onSubmit={(e) => void send(e)} className="flex flex-col gap-2">
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            rows={3}
            maxLength={3000}
            aria-label="Votre message"
            placeholder="Votre message…"
            className="w-full rounded-md border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
          />
          <div>
            <Button type="submit" size="sm" variant="secondary" disabled={busy || body.trim().length < 2}>
              {busy ? 'Envoi…' : 'Envoyer'}
            </Button>
          </div>
        </form>
      )}
      {footer && !closed ? footer(claim, setClaim) : null}
    </div>
  );
}
