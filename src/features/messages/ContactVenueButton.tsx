import { MessageCircle, Phone } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { extractError, hasAuthToken, toApiId } from '../../api/client';
import { contactVenue } from '../../api/personal';
import { Alert, Button, Field, Input, Modal } from '../../components/ui';
import type { FavoriteType } from '../../shared/apiContract';

/** "Contacter" on a venue page: message to the venue (signed in), plus its phone number when known. */
export function ContactVenueButton({ type, id, name, phone }: { type: FavoriteType; id: string; name: string; phone?: string }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const venueId = toApiId(id);

  const start = () => {
    if (!hasAuthToken()) {
      navigate('/connexion');
      return;
    }
    setOpen(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (venueId === null) return;
    setBusy(true);
    setError('');
    try {
      const thread = await contactVenue({ venue_type: type, venue_id: venueId, subject: subject.trim(), message: message.trim() });
      navigate(`/compte/messages/${thread.id}`);
    } catch (err) {
      setError(extractError(err, 'Message non envoyé.'));
      setBusy(false);
    }
  };

  return (
    <>
      {venueId !== null ? (
        <Button variant="linen" onClick={start}>
          <MessageCircle size={15} /> Contacter
        </Button>
      ) : null}
      {phone ? (
        <a
          href={`tel:${phone.replace(/\s/g, '')}`}
          className="inline-flex min-h-10 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-ink hover:bg-linen"
          aria-label={`Appeler ${name}`}
        >
          <Phone size={15} /> {phone}
        </a>
      ) : null}
      {open ? (
        <Modal title={`Contacter ${name}`} subtitle="L’établissement vous répond dans votre espace, rubrique Messages." onClose={() => setOpen(false)}>
          <form onSubmit={(e) => void submit(e)}>
            <Field label="Objet">
              <Input value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={120} required minLength={3} placeholder="Question avant réservation" />
            </Field>
            <Field label="Message">
              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={4}
                maxLength={3000}
                required
                className="w-full rounded-md border border-line bg-surface px-[13px] py-2.5 text-sm text-ink outline-none focus:border-accent focus:ring-2 focus:ring-accent-soft"
              />
            </Field>
            {error ? <Alert tone="danger" className="mb-3">{error}</Alert> : null}
            <Button type="submit" disabled={busy || subject.trim().length < 3 || message.trim().length < 2}>
              {busy ? 'Envoi…' : 'Envoyer'}
            </Button>
          </form>
        </Modal>
      ) : null}
    </>
  );
}
