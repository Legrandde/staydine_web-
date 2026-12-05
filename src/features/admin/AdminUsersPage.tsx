import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { extractError } from '../../api/client';
import { adminReactivate, adminSetRole, adminSuspend, fetchAdminUsers } from '../../api/spaces';
import { Alert, Badge, Button, Field, Input, Modal, Select } from '../../components/ui';
import type { AdminUser, AdminUsersResponse, UserRole } from '../../shared/apiContract';

const ROLE_LABELS: Record<UserRole, string> = { guest: 'Client', host: 'Professionnel', admin: 'Admin' };

/** Admin › users and professionals: search, role, suspension. */
export function AdminUsersPage({ currentUserId }: { currentUserId: number }) {
  const [q, setQ] = useState('');
  const [role, setRole] = useState<UserRole | ''>('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<AdminUsersResponse | null>(null);
  const [error, setError] = useState('');
  const [suspending, setSuspending] = useState<AdminUser | null>(null);
  const [reason, setReason] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError('');
    try {
      setRes(await fetchAdminUsers({ q: q.trim() || undefined, role: role || undefined, page }));
    } catch (err) {
      setError(extractError(err, 'Liste indisponible.'));
    }
  }, [q, role, page]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  const replace = (u: AdminUser) => setRes((r) => (r ? { ...r, data: r.data.map((x) => (x.id === u.id ? u : x)) } : r));

  const run = async (id: number, action: () => Promise<AdminUser>) => {
    setBusyId(id);
    setError('');
    try {
      replace(await action());
      return true;
    } catch (err) {
      setError(extractError(err, 'Action impossible.'));
      return false;
    } finally {
      setBusyId(null);
    }
  };

  const submitSuspend = async (e: FormEvent) => {
    e.preventDefault();
    if (suspending && (await run(suspending.id, () => adminSuspend(suspending.id, reason.trim())))) {
      setSuspending(null);
      setReason('');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field label="Rechercher (nom ou email)">
          <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="awa@…" />
        </Field>
        <Field label="Rôle">
          <Select value={role} onChange={(e) => (setRole(e.target.value as UserRole | ''), setPage(1))}>
            <option value="">Tous</option>
            <option value="guest">Clients</option>
            <option value="host">Professionnels</option>
            <option value="admin">Admins</option>
          </Select>
        </Field>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {!res ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : (
        <>
          <p className="text-sm text-ink-secondary">{res.meta.total} compte(s)</p>
          <div className="flex flex-col gap-2">
            {res.data.map((u) => {
              const self = u.id === currentUserId;
              return (
                <article key={u.id} className="rounded-xl border border-line bg-surface p-4">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-ink">{u.name}</p>
                      <p className="text-xs text-ink-secondary">
                        {u.email}
                        {u.phone ? ` · ${u.phone}` : ''}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <Badge tone="outline">{ROLE_LABELS[u.role]}</Badge>
                      {!u.email_verified ? <Badge tone="warning">Email non vérifié</Badge> : null}
                      {u.suspended_at ? <Badge tone="danger">Suspendu</Badge> : null}
                    </div>
                  </div>
                  <p className="mt-1 text-xs text-ink-muted">
                    {u.counts.hotels ?? 0} hôtel(s) · {u.counts.restaurants ?? 0} restaurant(s) · {u.counts.stays ?? 0} séjour(s) · {u.counts.tables ?? 0} table(s)
                  </p>
                  {u.suspension_reason ? <p className="mt-1 text-xs text-ink-secondary">Motif : {u.suspension_reason}</p> : null}
                  {self ? null : (
                    <div className="mt-3 flex flex-wrap items-center gap-2">
                      <Select
                        aria-label={`Rôle de ${u.name}`}
                        value={u.role}
                        disabled={busyId === u.id}
                        onChange={(e) => void run(u.id, () => adminSetRole(u.id, e.target.value as UserRole))}
                        className="w-44"
                      >
                        {(Object.keys(ROLE_LABELS) as UserRole[]).map((r) => (
                          <option key={r} value={r}>
                            {ROLE_LABELS[r]}
                          </option>
                        ))}
                      </Select>
                      {u.suspended_at ? (
                        <Button size="sm" variant="outline" disabled={busyId === u.id} onClick={() => void run(u.id, () => adminReactivate(u.id))}>
                          Réactiver
                        </Button>
                      ) : (
                        <Button size="sm" variant="danger" disabled={busyId === u.id} onClick={() => setSuspending(u)}>
                          Suspendre
                        </Button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
          {res.meta.last_page > 1 ? (
            <div className="flex items-center gap-2">
              <Button size="sm" variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Précédent
              </Button>
              <span className="text-sm text-ink-secondary">
                Page {res.meta.page} / {res.meta.last_page}
              </span>
              <Button size="sm" variant="ghost" disabled={page >= res.meta.last_page} onClick={() => setPage((p) => p + 1)}>
                Suivant
              </Button>
            </div>
          ) : null}
        </>
      )}

      {suspending ? (
        <Modal title="Suspendre le compte" subtitle={`${suspending.name} · ses sessions seront fermées.`} onClose={() => setSuspending(null)}>
          <form onSubmit={(e) => void submitSuspend(e)}>
            <Field label="Motif">
              <Input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} autoFocus />
            </Field>
            <Button type="submit" variant="danger" block disabled={reason.trim().length < 3}>
              Suspendre
            </Button>
          </form>
        </Modal>
      ) : null}
    </div>
  );
}
