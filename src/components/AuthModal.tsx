import { Building2, Eye, EyeOff, Luggage, QrCode, ShieldCheck, X } from 'lucide-react';
import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { GoogleSignInButton } from '../features/auth/GoogleSignIn';
import { isGoogleSignInConfigured } from '../features/auth/googleIdentity';
import { MIN_PASSWORD, passwordStrength, useAuthModalForm, type AuthMode } from '../hooks/useAuthModalForm';
import { cx } from '../lib/utils';
import type { AuthUser } from '../types';
import { Alert, Button, Input, StaydineLogo } from './ui';

const STRENGTH = [
  { label: '', tone: '' },
  { label: 'Faible', tone: 'text-danger' },
  { label: 'Moyen', tone: 'text-ink-secondary' },
  { label: 'Fort', tone: 'text-success' },
];

function Label({ children }: { children: ReactNode }) {
  return <span className="mb-1.5 block text-[13px] font-semibold text-ink">{children}</span>;
}

/** Left panel (md+): a table set for two at sunset — "your table is waiting". */
function AuthIllustration() {
  return (
    <div className="relative hidden min-h-[600px] md:block">
      <img src="/images/auth-hospitality.jpg" alt="" className="absolute inset-0 size-full object-cover" />
      <div className="absolute inset-0 bg-linear-to-t from-espresso/90 via-espresso/30 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-8 text-white">
        <span className="inline-flex items-center gap-1.5 rounded bg-accent px-2.5 py-1 text-xs font-bold text-ink">
          <QrCode size={13} /> Pass QR instantané
        </span>
        <p className="mt-3 text-2xl font-bold leading-tight tracking-[-0.02em]">Votre table vous attend</p>
        <p className="mt-2 text-sm text-linen/85">
          Connectez-vous pour confirmer votre réservation et retrouver tous vos Pass QR au même endroit.
        </p>
      </div>
    </div>
  );
}

/** "Voyageur" (this form) or "Établissement" (dedicated partner sign-up flow). */
function AccountType({ onPartner }: { onPartner: () => void }) {
  const tile = 'flex flex-1 items-center gap-2 rounded border px-3 py-2.5 text-[13px] font-semibold';
  return (
    <div className="mb-4">
      <Label>Type de compte</Label>
      <div className="flex gap-2.5">
        <span className={cx(tile, 'border-accent bg-accent-soft text-ink')}>
          <Luggage size={15} /> Voyageur
        </span>
        <button type="button" onClick={onPartner} className={cx(tile, 'border-line text-ink-secondary hover:bg-linen hover:text-ink')}>
          <Building2 size={15} /> Établissement
        </button>
      </div>
    </div>
  );
}

/**
 * Sign-in / sign-up modal opened when a guest books without a session (and anywhere
 * App calls `requireLogin`). Rendered in <body> through a portal so it always sits above
 * the sticky header. Google sign-in goes through the app-wide Google handler; App closes
 * the modal as soon as a user exists.
 */
export function AuthModal({
  initialMode,
  onAuthenticated,
  onUserUpdate,
  onPartner,
  onRegisterPage,
  onClose,
}: {
  initialMode: AuthMode;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onUserUpdate: (user: AuthUser) => void;
  onPartner: () => void;
  /** "Pas encore de compte ?" opens the full registration page. */
  onRegisterPage: () => void;
  onClose: () => void;
}) {
  const f = useAuthModalForm({ initialMode, onAuthenticated, onUserUpdate, onDone: onClose });
  const [showPassword, setShowPassword] = useState(false);
  const isLogin = f.mode === 'login';
  const strength = STRENGTH[passwordStrength(f.password)];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [onClose]);

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (f.step === 'form') f.submit();
    else f.submitCode();
  };

  const title = f.step === 'totp' ? 'Double authentification' : f.step === 'otp' ? 'Vérifiez votre email' : isLogin ? 'Bon retour sur Staydine' : 'Bienvenue sur Staydine';
  const subtitle =
    f.step === 'totp'
      ? 'Saisissez le code à 6 chiffres de votre application d’authentification.'
      : f.step === 'otp'
        ? `Nous avons envoyé un code à 6 chiffres à ${f.email.trim()}.`
        : isLogin
          ? 'Connectez-vous pour réserver et retrouver vos Pass QR.'
          : 'Créez votre compte pour réserver hôtels et restaurants au Sénégal.';

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center overflow-y-auto bg-ink/55 p-4 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative my-auto grid w-full max-w-[920px] overflow-hidden rounded bg-surface shadow-modal motion-safe:animate-fade-up md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        <AuthIllustration />
        <div className="relative px-6 py-8 sm:px-10">
        <button type="button" onClick={onClose} aria-label="Fermer" className="absolute top-3.5 right-3.5 grid size-9 place-items-center rounded text-ink-muted hover:bg-linen hover:text-ink">
          <X size={18} />
        </button>

        <div className="flex flex-col items-center text-center">
          <StaydineLogo size={44} />
          <h2 id="auth-modal-title" className="mt-4 text-[22px] font-bold tracking-[-0.02em] text-ink">{title}</h2>
          <p className="mt-1.5 max-w-[380px] text-sm text-ink-secondary">{subtitle}</p>
        </div>

        <form onSubmit={onSubmit} className="mt-6" noValidate>
          {f.error ? <Alert tone="danger" className="mb-4">{f.error}</Alert> : null}

          {f.step === 'form' ? (
            <>
              {!isLogin ? (
                <label className="mb-4 block">
                  <Label>Nom complet</Label>
                  <Input value={f.name} onChange={(e) => f.setName(e.target.value)} autoComplete="name" placeholder="Awa Diop" />
                </label>
              ) : null}
              <label className="mb-4 block">
                <Label>Email</Label>
                <Input type="email" value={f.email} onChange={(e) => f.setEmail(e.target.value)} autoComplete="email" placeholder="vous@exemple.sn" autoFocus />
              </label>
              <label className="mb-4 block">
                <Label>Mot de passe</Label>
                <div className="relative">
                  <Input
                    type={showPassword ? 'text' : 'password'}
                    value={f.password}
                    onChange={(e) => f.setPassword(e.target.value)}
                    autoComplete={isLogin ? 'current-password' : 'new-password'}
                    className="pr-11"
                  />
                  <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'} className="absolute top-1/2 right-2 grid size-8 -translate-y-1/2 place-items-center rounded text-ink-muted hover:text-ink">
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {!isLogin ? (
                  <span className="mt-1.5 flex items-center justify-between text-xs text-ink-muted">
                    Au moins {MIN_PASSWORD} caractères
                    {strength.label ? (
                      <span className={cx('inline-flex items-center gap-1 font-semibold', strength.tone)}>
                        <ShieldCheck size={13} /> {strength.label}
                      </span>
                    ) : null}
                  </span>
                ) : null}
              </label>
              {!isLogin ? <AccountType onPartner={onPartner} /> : null}
            </>
          ) : (
            <label className="mb-4 block">
              <Label>Code à 6 chiffres</Label>
              <Input value={f.code} onChange={(e) => f.setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={7} className="text-center text-lg tracking-[0.4em]" autoFocus />
              {f.devOtp ? <span className="mt-1.5 block text-xs text-ink-muted">Code de test : {f.devOtp}</span> : null}
            </label>
          )}

          <Button type="submit" block disabled={f.busy}>
            {f.busy ? 'Un instant…' : f.step !== 'form' ? 'Valider' : isLogin ? 'Se connecter' : 'Créer mon compte'}
          </Button>
          {f.step === 'otp' ? (
            <Button variant="ghost" block className="mt-2" onClick={f.resendOtp} disabled={f.busy}>
              Renvoyer le code
            </Button>
          ) : null}
        </form>

        {f.step === 'form' && isGoogleSignInConfigured ? (
          <>
            <div className="my-5 flex items-center gap-3 text-xs text-ink-muted">
              <span className="h-px flex-1 bg-line" /> Ou continuer avec <span className="h-px flex-1 bg-line" />
            </div>
            <GoogleSignInButton />
          </>
        ) : null}

        {f.step === 'form' ? (
          <p className="mt-6 text-center text-[13px] text-ink-secondary">
            {isLogin ? 'Pas encore de compte ?' : 'Déjà un compte ?'}{' '}
            <button type="button" onClick={isLogin ? onRegisterPage : f.switchMode} className="font-bold text-ink hover:underline">
              {isLogin ? 'Créer un compte' : 'Se connecter'}
            </button>
          </p>
        ) : null}
        </div>
      </div>
    </div>,
    document.body
  );
}
