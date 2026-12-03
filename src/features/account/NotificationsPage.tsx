import { Bell, BellOff } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { extractError } from '../../api/client';
import { fetchNotifications, markAllNotificationsRead, markNotificationRead } from '../../api/spaces';
import { Alert, Button } from '../../components/ui';
import { cx } from '../../lib/utils';
import type { AppNotification } from '../../shared/apiContract';

function useNotifications() {
  const [items, setItems] = useState<AppNotification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const res = await fetchNotifications();
      setItems(res.data);
      setUnread(res.unread_count);
    } catch (err) {
      setError(extractError(err, 'Impossible de charger vos notifications.'));
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const markRead = async (id: string) => {
    const now = new Date().toISOString();
    setItems((prev) => prev?.map((n) => (n.id === id ? { ...n, read_at: n.read_at ?? now } : n)) ?? prev);
    try {
      setUnread((await markNotificationRead(id)).unread_count);
    } catch {
      void load();
    }
  };

  const markAll = async () => {
    try {
      await markAllNotificationsRead();
      const now = new Date().toISOString();
      setItems((prev) => prev?.map((n) => ({ ...n, read_at: n.read_at ?? now })) ?? prev);
      setUnread(0);
    } catch (err) {
      setError(extractError(err, 'Action impossible.'));
    }
  };

  return { items, unread, error, retry: load, markRead, markAll };
}

function timeAgo(iso: string | null) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** /compte/notifications — booking confirmations, changes and cancellations. */
export function NotificationsPage() {
  const n = useNotifications();

  if (n.error) {
    return (
      <Alert tone="danger" className="justify-between">
        <span>{n.error}</span>
        <Button variant="ghost" size="xs" onClick={() => void n.retry()}>
          Réessayer
        </Button>
      </Alert>
    );
  }
  if (!n.items) return <p className="text-sm text-ink-secondary">Chargement…</p>;
  if (n.items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-line bg-surface p-8 text-center">
        <BellOff className="mx-auto text-ink-muted" size={22} aria-hidden="true" />
        <p className="mt-2 font-semibold text-ink">Aucune notification</p>
        <p className="mt-1 text-sm text-ink-secondary">Vous serez prévenu ici de chaque confirmation, modification ou annulation.</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <p className="text-sm text-ink-secondary">{n.unread > 0 ? `${n.unread} non lue${n.unread > 1 ? 's' : ''}` : 'Tout est lu'}</p>
        {n.unread > 0 ? (
          <Button variant="ghost" size="xs" onClick={() => void n.markAll()}>
            Tout marquer comme lu
          </Button>
        ) : null}
      </div>
      <ul className="flex flex-col gap-2">
        {n.items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => !item.read_at && void n.markRead(item.id)}
              className={cx(
                'flex w-full items-start gap-3 rounded-xl border p-4 text-left',
                item.read_at ? 'border-line bg-surface' : 'border-accent bg-accent-soft/40'
              )}
            >
              <Bell size={17} className="mt-0.5 shrink-0 text-espresso" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-semibold text-ink">{item.title}</span>
                  <span className="text-xs text-ink-muted">{timeAgo(item.created_at)}</span>
                </span>
                <span className="mt-0.5 block text-sm text-ink-secondary">{item.message}</span>
                {item.reason ? <span className="mt-1 block text-xs text-ink-secondary">Motif : {item.reason}</span> : null}
              </span>
              {!item.read_at ? <span className="sr-only">Non lue</span> : null}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
