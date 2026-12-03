import { CalendarDays, ShieldCheck, UserRound } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Alert, Badge, Button, Field, Input } from '../../components/ui';
import type { AuthUser, Reservation } from '../../types';
import { useDeleteAccount, useProfileForm } from './hooks';

function Panel({ title, children, className }: { title: string; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-line bg-surface p-5 ${className ?? ''}`}>
      <h2 className="mb-4 text-base font-bold text-ink">{title}</h2>
      {children}
    </div>
  );
}

function Shortcut({ to, icon, label, hint }: { to: string; icon: ReactNode; label: string; hint: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-lg border border-line bg-surface p-4 hover:bg-linen">
      <span className="grid size-9 place-items-center rounded-full bg-linen text-espresso">{icon}</span>
      <span>
        <span className="block text-sm font-semibold text-ink">{label}</span>
        <span className="block text-xs text-ink-secondary">{hint}</span>
      </span>
    </Link>
  );
}

/** /compte — next booking, account status and shortcuts. */
export function AccountOverview({ user, reservations, notice }: { user: AuthUser; reservations: Reservation[]; notice?: string }) {
  const next = reservations.find((r) => r.status === 'upcoming');
  const verified = Boolean(user.email_verified_at);
  return (
    <div className="flex flex-col gap-5">
      {notice ? <Alert tone="warning">{notice}</Alert> : null}
      {!verified ? (
        <Alert tone="warning" className="justify-between">
          <span>Vérifiez votre adresse email pour pouvoir réserver et payer.</span>
          <Link to="/compte/securite" className="text-sm font-semibold underline">Vérifier</Link>
        </Alert>
      ) : null}

      <Panel title={`Bonjour ${user.name.split(' ')[0]}`}>
        <div className="flex flex-wrap items-center gap-2 text-sm text-ink-secondary">
          <span>{user.email}</span>
          <Badge tone={verified ? 'ok' : 'warning'}>{verified ? 'Email vérifié' : 'Email non vérifié'}</Badge>
          <Badge tone={user.totp_enabled ? 'ok' : 'subtle'}>{user.totp_enabled ? '2FA active' : '2FA inactive'}</Badge>
        </div>
      </Panel>

      <Panel title="Prochaine réservation">
        {next ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-ink">{next.venueName}</p>
              <p className="text-sm text-ink-secondary">
                {next.dateLabel} · {next.timeOrNights} · Réf. {next.code}
              </p>
            </div>
            <Link to="/compte/reservations" className="text-sm font-semibold text-espresso underline">
              Voir mes réservations
            </Link>
          </div>
        ) : (
          <p className="text-sm text-ink-secondary">
            Aucune réservation à venir. <Link to="/hotels" className="font-semibold text-espresso underline">Explorer les hôtels</Link>
          </p>
        )}
      </Panel>

      <div className="grid gap-3 sm:grid-cols-3">
        <Shortcut to="/compte/reservations" icon={<CalendarDays size={17} />} label="Réservations" hint="Pass, paiements, annulation" />
        <Shortcut to="/compte/profil" icon={<UserRound size={17} />} label="Profil" hint="Nom et téléphone" />
        <Shortcut to="/compte/securite" icon={<ShieldCheck size={17} />} label="Sécurité" hint="Email OTP et 2FA" />
      </div>
    </div>
  );
}

function ProfileForm({ user, onUserUpdate }: { user: AuthUser; onUserUpdate: (user: AuthUser) => void }) {
  const form = useProfileForm(user, onUserUpdate);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void form.save();
  };
  return (
    <form onSubmit={onSubmit}>
      <Field label="Nom complet">
        <Input value={form.name} onChange={(e) => form.setName(e.target.value)} autoComplete="name" required minLength={2} />
      </Field>
      <Field label="Téléphone">
        <Input
          type="tel"
          value={form.phone}
          onChange={(e) => form.setPhone(e.target.value)}
          autoComplete="tel"
          placeholder="+221 77 000 00 00"
        />
      </Field>
      <Field label="Adresse email">
        <Input value={user.email} readOnly disabled />
      </Field>
      {form.error ? <Alert tone="danger" className="mb-3">{form.error}</Alert> : null}
      <Button type="submit" disabled={!form.canSave}>
        {form.saving ? 'Enregistrement…' : form.saved ? 'Enregistré' : 'Enregistrer'}
      </Button>
    </form>
  );
}

function DeleteAccountForm({ onDeleted }: { onDeleted: () => Promise<void> | void }) {
  const del = useDeleteAccount(onDeleted);
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void del.submit();
  };
  return (
    <form onSubmit={onSubmit}>
      <ul className="mb-4 list-disc pl-5 text-sm text-ink-secondary">
        <li>Vos réservations à venir sont annulées.</li>
        <li>Votre nom, email, téléphone et vos réglages de sécurité sont effacés.</li>
        <li>Vos paiements passés sont conservés de façon anonyme (obligations comptables).</li>
      </ul>
      <Field label="Mot de passe actuel">
        <Input
          type="password"
          value={del.password}
          onChange={(e) => del.setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </Field>
      <label className="mb-4 flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={del.confirmed} onChange={(e) => del.setConfirmed(e.target.checked)} />
        Je comprends que la suppression est définitive.
      </label>
      {del.error ? <Alert tone="danger" className="mb-3">{del.error}</Alert> : null}
      <Button type="submit" variant="danger" disabled={!del.canSubmit}>
        {del.busy ? 'Suppression…' : 'Supprimer définitivement mon compte'}
      </Button>
    </form>
  );
}

/** /compte/profil — personal information and account erasure. */
export function AccountProfilePage({
  user,
  onUserUpdate,
  onAccountDeleted,
}: {
  user: AuthUser;
  onUserUpdate: (user: AuthUser) => void;
  onAccountDeleted: () => Promise<void> | void;
}) {
  return (
    <div className="flex flex-col gap-5">
      <Panel title="Informations personnelles">
        <ProfileForm user={user} onUserUpdate={onUserUpdate} />
      </Panel>
      <Panel title="Supprimer mon compte" className="border-danger/30">
        <DeleteAccountForm onDeleted={onAccountDeleted} />
      </Panel>
    </div>
  );
}
