import { LockKeyhole } from 'lucide-react';
import { useState, type FormEvent, type ReactNode } from 'react';
import { extractError } from '../api/client';
import { Alert, Button, Field, Input, StaydineLogo } from '../components/ui';
import { PUBLIC_SITE_URL } from '../config/urls';
import { adminErrorCode, adminLoginApi, httpStatus, type AdminSession } from './adminApi';

/** French message for each admin login failure (401 stays generic on purpose). */
function loginErrorMessage(error: unknown): ReactNode {
  const status = httpStatus(error);
  const code = adminErrorCode(error);
  if (status === 401) return 'Identifiants ou code de vérification incorrects.';
  if (status === 403 && code === 'admin_totp_required') {
    return (
      <span>
        La double authentification est obligatoire pour l’administration. Activez-la depuis la page Sécurité de votre
        compte Staydine (
        <a href={`${PUBLIC_SITE_URL}/compte/securite`} className="underline underline-offset-2">
          Mon espace › Sécurité
        </a>
        ), puis revenez vous connecter.
      </span>
    );
  }
  if (status === 403 && code === 'admin_ip_denied') {
    return 'Connexion refusée : cette adresse IP n’est pas autorisée à accéder à l’administration.';
  }
  if (status === 403) return 'Ce compte n’a pas accès à l’administration.';
  if (status === 422) return extractError(error, 'Code de vérification invalide.');
  return extractError(error, 'Connexion impossible. Réessayez dans un instant.');
}

/** Admin sign-in: email, password and the 2FA code, always required. */
export function AdminLogin({ notice, onSignedIn }: { notice?: string; onSignedIn: (session: AdminSession) => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<ReactNode>(null);

  const totpCode = code.replace(/\s+/g, '');
  const canSubmit = email.trim() !== '' && password !== '' && /^\d{6}$/.test(totpCode) && !busy;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    try {
      onSignedIn(await adminLoginApi({ email: email.trim(), password, totp_code: totpCode }));
    } catch (err) {
      setError(loginErrorMessage(err));
      setCode('');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas px-5 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex flex-col items-center gap-3 text-center">
          <StaydineLogo size={44} />
          <div>
            <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-ink">Administration Staydine</h1>
            <p className="mt-1 text-sm text-ink-secondary">Accès réservé aux administrateurs de la plateforme.</p>
          </div>
        </div>

        <form onSubmit={(e) => void submit(e)} className="rounded border border-line bg-surface p-6 shadow-sm" noValidate>
          {notice ? <Alert tone="warning" className="mb-4">{notice}</Alert> : null}
          {error ? <Alert tone="danger" className="mb-4 leading-relaxed">{error}</Alert> : null}

          <Field label="Adresse email">
            <Input type="email" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus required />
          </Field>
          <Field label="Mot de passe">
            <Input type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </Field>
          <Field label="Code de double authentification (6 chiffres)">
            <Input
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={7}
              placeholder="123 456"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/[^\d ]/g, ''))}
              required
            />
          </Field>

          <Button type="submit" variant="secondary" block disabled={!canSubmit} className="mt-2">
            <LockKeyhole size={16} aria-hidden="true" />
            {busy ? 'Connexion…' : 'Se connecter'}
          </Button>
        </form>

        <p className="mt-5 text-center text-xs text-ink-muted">
          Session limitée à cet onglet et fermée automatiquement à son expiration.{' '}
          <a href={PUBLIC_SITE_URL} className="font-semibold text-ink-secondary hover:text-ink">
            Retour au site
          </a>
        </p>
      </div>
    </main>
  );
}
