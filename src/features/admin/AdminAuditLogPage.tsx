import { useCallback, useEffect, useState } from 'react';
import { fetchAdminAuditLogs, type AdminAuditLogsResponse } from '../../admin/adminApi';
import { extractError } from '../../api/client';
import { Alert, Badge, Button, Field, Input, Select } from '../../components/ui';

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

const formatDate = (iso: string) => {
  const date = new Date(iso);
  return Number.isNaN(date.getTime())
    ? iso
    : date.toLocaleString('fr-FR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
};

/** Admin › Journal d’audit: every request made from the back office (who, what, from where, when). */
export function AdminAuditLogPage() {
  const [q, setQ] = useState('');
  const [method, setMethod] = useState('');
  const [page, setPage] = useState(1);
  const [res, setRes] = useState<AdminAuditLogsResponse | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setRes(await fetchAdminAuditLogs({ page, q: q.trim() || undefined, method: method || undefined }));
    } catch (err) {
      setError(extractError(err, 'Journal d’audit indisponible.'));
    }
  }, [q, method, page]);

  useEffect(() => {
    const t = setTimeout(() => void load(), 250);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
        <Field label="Rechercher (chemin, email ou IP)">
          <Input value={q} onChange={(e) => (setQ(e.target.value), setPage(1))} placeholder="admin/users…" />
        </Field>
        <Field label="Méthode">
          <Select value={method} onChange={(e) => (setMethod(e.target.value), setPage(1))}>
            <option value="">Toutes</option>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      {error ? <Alert tone="danger">{error}</Alert> : null}
      {!res ? (
        <p className="text-sm text-ink-secondary">Chargement…</p>
      ) : res.data.length === 0 ? (
        <p className="rounded border border-line bg-surface p-6 text-center text-sm text-ink-secondary">Aucune entrée pour ces critères.</p>
      ) : (
        <>
          <p className="text-sm text-ink-secondary">{res.meta.total} entrée(s)</p>
          <div className="overflow-x-auto rounded border border-line bg-surface">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="border-b border-line bg-linen text-xs font-semibold text-ink-secondary">
                <tr>
                  <th scope="col" className="px-4 py-2.5">Utilisateur</th>
                  <th scope="col" className="px-4 py-2.5">Méthode</th>
                  <th scope="col" className="px-4 py-2.5">Chemin</th>
                  <th scope="col" className="px-4 py-2.5">IP</th>
                  <th scope="col" className="px-4 py-2.5">Date</th>
                </tr>
              </thead>
              <tbody>
                {res.data.map((log) => (
                  <tr key={log.id} className="border-b border-line last:border-b-0">
                    <td className="px-4 py-2.5">
                      {log.user ? (
                        <>
                          <p className="font-semibold text-ink">{log.user.name}</p>
                          <p className="text-xs text-ink-secondary">{log.user.email}</p>
                        </>
                      ) : (
                        <span className="text-ink-muted">—</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5">
                      <Badge tone={log.method === 'GET' ? 'outline' : log.method === 'DELETE' ? 'danger' : 'subtle'}>{log.method}</Badge>
                    </td>
                    <td className="max-w-[320px] truncate px-4 py-2.5 font-mono text-xs text-ink" title={log.path}>
                      {log.path}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs text-ink-secondary">{log.ip ?? '—'}</td>
                    <td className="px-4 py-2.5 whitespace-nowrap text-xs text-ink-secondary">{formatDate(log.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {res.meta.last_page > 1 ? (
            <div className="flex items-center gap-2">
              <Button variant="ghost" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Précédent
              </Button>
              <span className="text-sm text-ink-secondary">
                Page {res.meta.page} / {res.meta.last_page}
              </span>
              <Button variant="ghost" disabled={page >= res.meta.last_page} onClick={() => setPage((p) => p + 1)}>
                Suivant
              </Button>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}
