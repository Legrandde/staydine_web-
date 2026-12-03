import { ArrowLeft, Phone } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, Route, Routes, useParams } from 'react-router-dom';
import { extractError } from '../../api/client';
import { fetchConversation, fetchConversations, replyToConversation, type ConversationSpace } from '../../api/personal';
import { Alert, Badge, Button } from '../../components/ui';
import { cx } from '../../lib/utils';
import type { ConversationDetail, ConversationSummary } from '../../shared/apiContract';

const when = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '';

function ConversationList({ space, base }: { space: ConversationSpace; base: string }) {
  const [items, setItems] = useState<ConversationSummary[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setItems(await fetchConversations(space));
    } catch (err) {
      setError(extractError(err, 'Messages indisponibles.'));
    }
  }, [space]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (error) return <Alert tone="danger">{error}</Alert>;
  if (!items) return <p className="text-sm text-ink-secondary">Chargement…</p>;
  if (items.length === 0) {
    return (
      <p className="text-sm text-ink-secondary">
        {space === 'guest'
          ? 'Aucun message. Depuis la page d’un hôtel ou d’un restaurant, touchez « Contacter » pour poser une question.'
          : 'Aucun message de client pour l’instant.'}
      </p>
    );
  }
  return (
    <ul className="flex flex-col gap-2">
      {items.map((c) => (
        <li key={c.id}>
          <Link
            to={`${base}/${c.id}`}
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface p-4 hover:bg-linen"
          >
            <span>
              <span className={cx('block text-ink', c.unread ? 'font-extrabold' : 'font-semibold')}>
                {space === 'guest' ? c.venue_name : c.guest_name} · {c.subject}
              </span>
              <span className="block text-xs text-ink-secondary">
                {space === 'host' ? `${c.venue_name} · ` : ''}
                {when(c.last_message_at)}
              </span>
            </span>
            {c.unread ? <Badge tone="warning">Nouveau</Badge> : null}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Thread({ space, base }: { space: ConversationSpace; base: string }) {
  const id = Number(useParams().id);
  const [conversation, setConversation] = useState<ConversationDetail | null>(null);
  const [error, setError] = useState('');
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setConversation(await fetchConversation(space, id));
    } catch (err) {
      setError(extractError(err, 'Conversation introuvable.'));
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
      setConversation(await replyToConversation(space, id, body.trim()));
      setBody('');
    } catch (err) {
      setError(extractError(err, 'Message non envoyé.'));
    } finally {
      setBusy(false);
    }
  };

  const back = (
    <Link to={base} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-secondary hover:text-ink">
      <ArrowLeft size={15} /> Tous les messages
    </Link>
  );
  if (!conversation) {
    return (
      <div className="flex flex-col gap-3">
        {back}
        {error ? <Alert tone="danger">{error}</Alert> : <p className="text-sm text-ink-secondary">Chargement…</p>}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      {back}
      <div className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-line bg-surface p-4">
        <div>
          <p className="font-semibold text-ink">{conversation.subject}</p>
          <p className="text-xs text-ink-secondary">
            {conversation.venue_name}
            {space === 'host' && conversation.guest_name ? ` · ${conversation.guest_name}` : ''}
          </p>
        </div>
        {space === 'guest' && conversation.venue_phone ? (
          <a href={`tel:${conversation.venue_phone.replace(/\s/g, '')}`} className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink hover:underline">
            <Phone size={14} /> {conversation.venue_phone}
          </a>
        ) : null}
      </div>

      <ol className="flex flex-col gap-2" aria-label="Échanges">
        {conversation.messages.map((m) => (
          <li
            key={m.id}
            className={cx(
              'max-w-[85%] rounded-xl border p-3',
              m.author_role === space ? 'self-end border-espresso/20 bg-linen' : 'self-start border-line bg-surface'
            )}
          >
            <p className="text-xs font-semibold text-ink-secondary">
              {m.author_name ?? (m.author_role === 'host' ? 'Établissement' : 'Client')} · {when(m.created_at)}
            </p>
            <p className="mt-1 whitespace-pre-line text-sm text-ink">{m.body}</p>
          </li>
        ))}
      </ol>

      {error ? <Alert tone="danger">{error}</Alert> : null}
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
          <Button type="submit" size="sm" variant="secondary" disabled={busy || body.trim().length < 1}>
            {busy ? 'Envoi…' : 'Envoyer'}
          </Button>
        </div>
      </form>
    </div>
  );
}

/** Messages of one space: list and thread at `:id`. */
export function MessagesPages({ space, base }: { space: ConversationSpace; base: string }) {
  return (
    <Routes>
      <Route index element={<ConversationList space={space} base={base} />} />
      <Route path=":id" element={<Thread space={space} base={base} />} />
    </Routes>
  );
}
