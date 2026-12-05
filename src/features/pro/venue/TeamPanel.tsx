import { Trash2, UserPlus } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { extractError, isNotFound } from '../../../api/client';
import { addStaff, changeStaffRole, fetchStaff, removeStaff } from '../../../api/staff';
import { Alert, Badge, Button, ConfirmModal, Field, Input, Select } from '../../../components/ui';
import { VENUE_ACCESS_HINTS, VENUE_ACCESS_LABELS, type StaffMember, type StaffRole } from '../../../shared/apiContract';

const ROLES: StaffRole[] = ['reception', 'manager'];

/** Employees of the venue and their access (only the owner manages the team). */
export function TeamPanel({ type, venueId }: { type: 'hotels' | 'restaurants'; venueId: number }) {
  const [members, setMembers] = useState<StaffMember[] | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<StaffRole>('reception');
  const [busy, setBusy] = useState(false);
  const [memberToRemove, setMemberToRemove] = useState<StaffMember | null>(null);

  const load = useCallback(async () => {
    try {
      setMembers(await fetchStaff(type, venueId));
    } catch (err) {
      if (isNotFound(err)) setForbidden(true);
      else setError(extractError(err, 'Équipe indisponible.'));
    }
  }, [type, venueId]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const run = async (action: () => Promise<unknown>, fallback: string) => {
    setBusy(true);
    setError('');
    try {
      await action();
      await load();
      return true;
    } catch (err) {
      setError(extractError(err, fallback));
      return false;
    } finally {
      setBusy(false);
    }
  };

  const add = async (e: FormEvent) => {
    e.preventDefault();
    if (await run(() => addStaff(type, venueId, { email: email.trim(), role }), 'Ajout impossible.')) setEmail('');
  };

  if (forbidden) return <p className="text-sm text-ink-secondary">Seul le propriétaire de l’établissement gère son équipe.</p>;
  if (!members) return error ? <Alert tone="danger">{error}</Alert> : <p className="text-sm text-ink-secondary">Chargement…</p>;

  return (
    <div className="flex flex-col gap-4">
      <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
        {members.map((m) => (
          <li key={m.id ?? `owner-${m.user_id}`} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold text-ink">{m.name}</p>
              <p className="truncate text-xs text-ink-secondary">{m.email}</p>
            </div>
            {m.id === null ? (
              <Badge tone="outline">{VENUE_ACCESS_LABELS.owner}</Badge>
            ) : (
              <>
                <Select
                  aria-label={`Accès de ${m.name ?? m.email}`}
                  value={m.role}
                  disabled={busy}
                  onChange={(e) => void run(() => changeStaffRole(m.id as number, e.target.value as StaffRole), 'Modification impossible.')}
                  className="w-auto"
                >
                  {ROLES.map((r) => (
                    <option key={r} value={r}>{VENUE_ACCESS_LABELS[r]}</option>
                  ))}
                </Select>
                <Button
                  variant="ghost"
                  size="xs"
                  disabled={busy}
                  aria-label={`Retirer ${m.name ?? m.email}`}
                  onClick={() => setMemberToRemove(m)}
                >
                  <Trash2 size={15} />
                </Button>
              </>
            )}
          </li>
        ))}
      </ul>

      {error ? <Alert tone="danger">{error}</Alert> : null}

      <form onSubmit={(e) => void add(e)} className="rounded-xl border border-line bg-surface p-4">
        <p className="mb-1 font-semibold text-ink">Ajouter un employé</p>
        <p className="mb-3 text-xs text-ink-secondary">La personne doit d’abord créer son compte Staydine avec cet e-mail. Elle est prévenue de son accès.</p>
        <div className="grid gap-x-3 sm:grid-cols-[1.4fr_1fr]">
          <Field label="E-mail du compte">
            <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required maxLength={255} />
          </Field>
          <Field label="Accès">
            <Select value={role} onChange={(e) => setRole(e.target.value as StaffRole)}>
              {ROLES.map((r) => (
                <option key={r} value={r}>{VENUE_ACCESS_LABELS[r]}</option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="mb-3 text-xs text-ink-secondary">{VENUE_ACCESS_LABELS[role]} : {VENUE_ACCESS_HINTS[role]}.</p>
        <Button type="submit" disabled={busy || !email.trim()}>
          <UserPlus size={15} /> Ajouter
        </Button>
      </form>

      {memberToRemove ? (
        <ConfirmModal
          title="Retirer l’accès"
          message={`Retirer l’accès de ${memberToRemove.name ?? memberToRemove.email} ?`}
          confirmLabel="Retirer"
          busy={busy}
          onConfirm={() => {
            const id = memberToRemove.id as number;
            setMemberToRemove(null);
            void run(() => removeStaff(id), 'Retrait impossible.');
          }}
          onCancel={() => setMemberToRemove(null)}
        />
      ) : null}
    </div>
  );
}
