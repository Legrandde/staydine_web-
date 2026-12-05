import { useState, type FormEvent } from 'react';
import { extractError } from '../../api/client';
import { adminRefund } from '../../api/spaces';
import { Alert, Button, Field, Input, Modal } from '../../components/ui';
import { formatFCFA } from '../../lib/utils';
import type { AdminPayment } from '../../shared/apiContract';

/** Admin › refund part or all of a payment; Staydine's commission is reversed pro rata. */
export function RefundButton({ payment, onDone }: { payment: AdminPayment; onDone: () => void }) {
  const left = Math.max(0, payment.amount - payment.refunded);
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState(String(left));
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (!['completed', 'refunded'].includes(payment.status) || left <= 0) return null;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await adminRefund(payment.id, Number(amount), reason.trim());
      setOpen(false);
      onDone();
    } catch (err) {
      setError(extractError(err, 'Remboursement impossible.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button size="xs" variant="ghost" onClick={() => setOpen(true)}>
        Rembourser
      </Button>
      {open ? (
        <Modal title="Rembourser le client" subtitle={`${payment.booking_code} · reste remboursable ${formatFCFA(left)}`} onClose={() => setOpen(false)}>
          <form onSubmit={(e) => void submit(e)}>
            <Field label="Montant (FCFA)">
              <Input type="number" min={1} max={left} value={amount} onChange={(e) => setAmount(e.target.value)} required />
            </Field>
            <Field label="Motif (communiqué au client)">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} required minLength={3} />
            </Field>
            {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
            <Button type="submit" variant="danger" block disabled={busy || !Number(amount) || Number(amount) > left || reason.trim().length < 3}>
              {busy ? 'Remboursement…' : `Rembourser ${formatFCFA(Number(amount) || 0)}`}
            </Button>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
