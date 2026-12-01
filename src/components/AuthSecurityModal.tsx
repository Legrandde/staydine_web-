import { XCircle } from 'lucide-react';
import { useState } from 'react';
import { loginApi, registerApi, verifyEmailOtpApi } from '../api/client';
import { useAsyncAction } from '../hooks/useAppData';
import type { AuthUser } from '../types';
import { Alert, Badge, Button, Field, Input, Modal } from './ui';
import { SecurityPanel } from './SecurityPanel';

const MIN_PASSWORD = 8;

interface Props {
  user: AuthUser | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onUserUpdate: (user: AuthUser) => void;
  onClose: () => void;
}

export function AuthSecurityModal({ user, onAuthSuccess, onUserUpdate, onClose }: Props) {
  const { loading, error, setError, run } = useAsyncAction();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'form' | 'totp' | 'otp'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState<string | undefined>();

  const finishLogin = (data: { token?: string; user?: AuthUser }) => {
    if (!data.token || !data.user) throw new Error('Réponse de connexion invalide.');
    onAuthSuccess(data.token, data.user);
    onClose();
  };

  const handleCredentials = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'register' && password.length < MIN_PASSWORD) {
      setError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`);
      return;
    }
    run(async () => {
      if (mode === 'login') {
        const res = await loginApi(email.trim(), password);
        if (res.status === 202 || res.data.requires_totp) setStep('totp');
        else finishLogin(res.data);
        return;
      }
      const data = await registerApi(name.trim(), email.trim(), password);
      onAuthSuccess(data.token, data.user);
      setDevOtp(data.dev_otp);
      if (data.requires_email_verification) setStep('otp');
      else onClose();
    }, 'Erreur d’authentification.');
  };

  const title =
    user && step === 'form'
      ? 'Sécurité, Email OTP & 2FA'
      : step === 'totp'
        ? 'Vérification 2FA (TOTP)'
        : step === 'otp'
          ? 'Vérifiez votre email'
          : mode === 'login'
            ? 'Connexion Staydine'
            : 'Créer un compte';

  const codeField = (label: string) => (
    <Field label={label}>
      <Input
        placeholder="000 000"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        maxLength={6}
        inputMode="numeric"
        required
      />
    </Field>
  );

  return (
    <Modal
      title={title}
      subtitle={user ? user.email : 'Votre espace personnel Staydine'}
      onClose={onClose}
      className="max-w-[480px]"
    >
      {user && step === 'form' ? (
        <SecurityPanel user={user} initialDevOtp={devOtp} onUserUpdate={onUserUpdate} />
      ) : (
        <>
          {error ? (
            <Alert tone="danger" className="mb-3.5">
              <XCircle size={15} className="shrink-0" /> {error}
            </Alert>
          ) : null}

          {step === 'totp' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(
                  async () => finishLogin((await loginApi(email.trim(), password, code.trim())).data),
                  'Code TOTP invalide.'
                );
              }}
            >
              {codeField('Code Authenticator (6 chiffres)')}
              <Button type="submit" block disabled={loading}>
                Valider la connexion 2FA
              </Button>
            </form>
          ) : step === 'otp' ? (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                run(async () => {
                  onUserUpdate(await verifyEmailOtpApi(code.trim()));
                  onClose();
                }, 'Code OTP invalide.');
              }}
            >
              {devOtp ? (
                <div className="mb-3">
                  <Badge>Code de test (dev) : {devOtp}</Badge>
                </div>
              ) : null}
              {codeField('Code de vérification email')}
              <div className="flex gap-2.5">
                <Button variant="linen" className="flex-1" onClick={onClose}>
                  Plus tard
                </Button>
                <Button type="submit" className="flex-1" disabled={loading}>
                  Vérifier
                </Button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleCredentials}>
              {mode === 'register' ? (
                <Field label="Nom complet">
                  <Input placeholder="Ex. Aminata Diop" value={name} onChange={(e) => setName(e.target.value)} required />
                </Field>
              ) : null}
              <Field label="Adresse email">
                <Input
                  type="email"
                  placeholder="nom@exemple.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  autoComplete="email"
                  required
                />
              </Field>
              <Field label={mode === 'register' ? 'Mot de passe (8 caractères minimum)' : 'Mot de passe'}>
                <Input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  minLength={mode === 'register' ? MIN_PASSWORD : undefined}
                  autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                  required
                />
              </Field>
              <Button type="submit" block className="mt-1.5" disabled={loading}>
                {loading ? 'Chargement...' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
              </Button>
              <button
                type="button"
                onClick={() => {
                  setMode(mode === 'login' ? 'register' : 'login');
                  setError('');
                }}
                className="mt-3 w-full text-[13px] font-bold text-ink"
              >
                {mode === 'login' ? 'Pas encore de compte ? Créer un compte' : 'J’ai déjà un compte · Se connecter'}
              </button>
            </form>
          )}
        </>
      )}
    </Modal>
  );
}
