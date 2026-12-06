import { useState } from 'react';
import { extractError, loginApi, registerApi, sendEmailOtpApi, setAuthToken, verifyEmailOtpApi } from '../api/client';
import type { AuthUser } from '../types';

export type AuthMode = 'login' | 'register';
type Step = 'form' | 'totp' | 'otp';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MIN_PASSWORD = 8;

/** 0 = empty, 1 = weak, 2 = medium, 3 = strong (length + character variety). */
export function passwordStrength(password: string): 0 | 1 | 2 | 3 {
  if (!password) return 0;
  const variety = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((re) => re.test(password)).length;
  if (password.length < MIN_PASSWORD) return 1;
  if (password.length >= 12 && variety >= 3) return 3;
  return variety >= 2 ? 2 : 1;
}

/**
 * Login / registration state machine of the auth modal:
 * form → (totp: 2FA code | otp: email code after registration) → done.
 */
export function useAuthModalForm({
  initialMode,
  onAuthenticated,
  onUserUpdate,
  onDone,
}: {
  initialMode: AuthMode;
  onAuthenticated: (token: string, user: AuthUser) => void;
  onUserUpdate: (user: AuthUser) => void;
  onDone: () => void;
}) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [step, setStep] = useState<Step>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const run = async (fallback: string, task: () => Promise<void>) => {
    setError('');
    setBusy(true);
    try {
      await task();
    } catch (err) {
      setError(extractError(err, fallback));
    } finally {
      setBusy(false);
    }
  };

  const validate = (): string => {
    if (mode === 'register' && !name.trim()) return 'Veuillez renseigner votre nom complet.';
    if (!EMAIL.test(email.trim())) return 'Adresse email invalide.';
    if (!password) return 'Veuillez renseigner votre mot de passe.';
    if (mode === 'register' && password.length < MIN_PASSWORD) return `Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`;
    return '';
  };

  const open = (token: string, user: AuthUser) => {
    setAuthToken(token);
    onAuthenticated(token, user);
  };

  const submit = () => {
    const invalid = validate();
    if (invalid) return setError(invalid);
    return run('Erreur d’authentification.', async () => {
      if (mode === 'login') {
        const res = await loginApi(email.trim(), password);
        if (res.status === 202 || res.data.requires_totp) return setStep('totp');
        if (res.data.token && res.data.user) open(res.data.token, res.data.user);
        return onDone();
      }
      const data = await registerApi(name.trim(), email.trim(), password);
      open(data.token, data.user);
      if (!data.requires_email_verification) return onDone();
      setDevOtp(data.dev_otp);
      setStep('otp');
    });
  };

  const submitCode = () => {
    const clean = code.replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean)) return setError('Saisissez le code à 6 chiffres.');
    return run('Code invalide ou expiré.', async () => {
      if (step === 'totp') {
        const res = await loginApi(email.trim(), password, clean);
        if (res.data.token && res.data.user) open(res.data.token, res.data.user);
      } else {
        onUserUpdate(await verifyEmailOtpApi(clean));
      }
      onDone();
    });
  };

  const resendOtp = () =>
    run('Impossible de renvoyer le code.', async () => {
      const res = await sendEmailOtpApi();
      setDevOtp(res.dev_otp);
    });

  const switchMode = () => {
    setMode((m) => (m === 'login' ? 'register' : 'login'));
    setError('');
  };

  return {
    mode, step, name, email, password, code, devOtp, error, busy,
    setName, setEmail, setPassword, setCode,
    submit, submitCode, resendOtp, switchMode,
  };
}
