import { CheckCircle2, Lock, Mail, ShieldCheck, X } from 'lucide-react';
import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
import {
  disableTotpApi,
  enableTotpApi,
  extractError,
  loginApi,
  registerApi,
  sendEmailOtpApi,
  setAuthToken,
  setupTotpApi,
  verifyEmailOtpApi,
} from '../api/client';
import type { AuthUser } from '../types';

interface Props {
  user: AuthUser | null;
  onAuthSuccess: (token: string, user: AuthUser) => void;
  onUserUpdate: (user: AuthUser) => void;
  onClose: () => void;
}

export function AuthSecurityModal({ user, onAuthSuccess, onUserUpdate, onClose }: Props) {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [step, setStep] = useState<'form' | 'totp' | 'otp'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [devOtp, setDevOtp] = useState<string | undefined>();
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [loading, setLoading] = useState(false);

  // Security 2FA panel state
  const [totpSetup, setTotpSetup] = useState<{ secret: string; otpauth: string } | null>(null);
  const [totpQrUrl, setTotpQrUrl] = useState('');

  useEffect(() => {
    if (!totpSetup?.otpauth) return;
    QRCode.toDataURL(totpSetup.otpauth, { width: 190, margin: 2 }).then(setTotpQrUrl);
  }, [totpSetup]);

  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (mode === 'login') {
        const res = await loginApi(email.trim(), password);
        if (res.status === 202 || res.data.requires_totp) {
          setStep('totp');
          return;
        }
        if (res.data.token && res.data.user) {
          setAuthToken(res.data.token);
          onAuthSuccess(res.data.token, res.data.user);
          onClose();
        }
      } else {
        const data = await registerApi(name.trim(), email.trim(), password);
        setAuthToken(data.token);
        onAuthSuccess(data.token, data.user);
        setDevOtp(data.dev_otp);
        if (data.requires_email_verification) {
          setStep('otp');
        } else {
          onClose();
        }
      }
    } catch (err) {
      setError(extractError(err, 'Erreur d’authentification.'));
    } finally {
      setLoading(false);
    }
  };

  const handleTotpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await loginApi(email.trim(), password, code.trim());
      if (res.data.token && res.data.user) {
        setAuthToken(res.data.token);
        onAuthSuccess(res.data.token, res.data.user);
        onClose();
      }
    } catch (err) {
      setError(extractError(err, 'Code TOTP invalide.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const updated = await verifyEmailOtpApi(code.trim());
      onUserUpdate(updated);
      setInfo('Adresse email vérifiée avec succès.');
      setCode('');
      if (step === 'otp') onClose();
    } catch (err) {
      setError(extractError(err, 'Code OTP invalide.'));
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await sendEmailOtpApi();
      setDevOtp(res.dev_otp);
      setInfo(res.message);
    } catch (err) {
      setError(extractError(err, 'Envoi impossible.'));
    } finally {
      setLoading(false);
    }
  };

  const handleStartTotp = async () => {
    setError('');
    setLoading(true);
    try {
      const data = await setupTotpApi();
      setTotpSetup(data);
    } catch (err) {
      setError(extractError(err, 'Impossible d’initialiser la 2FA.'));
    } finally {
      setLoading(false);
    }
  };

  const handleEnableTotp = async () => {
    setError('');
    setLoading(true);
    try {
      const updated = await enableTotpApi(code.trim());
      onUserUpdate(updated);
      setTotpSetup(null);
      setCode('');
      setInfo('Double authentification 2FA activée.');
    } catch (err) {
      setError(extractError(err, 'Code TOTP invalide.'));
    } finally {
      setLoading(false);
    }
  };

  const handleDisableTotp = async () => {
    setError('');
    setLoading(true);
    try {
      const updated = await disableTotpApi(code.trim());
      onUserUpdate(updated);
      setCode('');
      setInfo('Double authentification 2FA désactivée.');
    } catch (err) {
      setError(extractError(err, 'Code TOTP invalide.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-panel" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 style={{ fontSize: 20, fontWeight: 700 }}>
              {user && step === 'form'
                ? 'Sécurité, Email OTP & 2FA'
                : step === 'totp'
                  ? 'Vérification 2FA (TOTP)'
                  : step === 'otp'
                    ? 'Vérifiez votre email'
                    : mode === 'login'
                      ? 'Connexion Staydine'
                      : 'Créer un compte'}
            </h2>
            <p style={{ fontSize: 13, color: 'var(--ink-secondary)' }}>
              {user ? user.email : 'Connecté au backend Sanctum GuestHub'}
            </p>
          </div>
          <button className="icon-circle" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        {error ? (
          <div className="badge-danger" style={{ width: '100%', padding: '10px 14px', marginBottom: 14, borderRadius: 'var(--radius-md)' }}>
            {error}
          </div>
        ) : null}

        {info ? (
          <div className="badge-ok" style={{ width: '100%', padding: '10px 14px', marginBottom: 14, borderRadius: 'var(--radius-md)' }}>
            <CheckCircle2 size={15} /> {info}
          </div>
        ) : null}

        {user && step === 'form' ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {/* Email OTP Box */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
                  <Mail size={17} /> Vérification Email (OTP)
                </div>
                <span className={user.email_verified_at ? 'badge-ok' : 'chip'}>
                  {user.email_verified_at ? 'Vérifié' : 'En attente'}
                </span>
              </div>
              {!user.email_verified_at ? (
                <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {devOtp ? (
                    <div className="badge-ok">Code de test (dev) : {devOtp}</div>
                  ) : null}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      className="field-input"
                      placeholder="Code 6 chiffres"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      maxLength={6}
                    />
                    <button type="submit" className="btn-primary" disabled={loading}>
                      Valider
                    </button>
                  </div>
                  <button type="button" className="btn-linen" onClick={handleSendOtp} disabled={loading}>
                    Envoyer un nouveau code OTP
                  </button>
                </form>
              ) : null}
            </div>

            {/* TOTP 2FA Box */}
            <div style={{ border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 15 }}>
                  <ShieldCheck size={17} /> Double authentification (TOTP)
                </div>
                <span className={user.totp_enabled ? 'badge-ok' : 'chip'}>
                  {user.totp_enabled ? 'Activée' : 'Inactive'}
                </span>
              </div>

              {!user.totp_enabled && !totpSetup ? (
                <button className="btn-primary" style={{ width: '100%' }} onClick={handleStartTotp} disabled={loading}>
                  <Lock size={15} /> Configurer la 2FA (QR Code)
                </button>
              ) : null}

              {!user.totp_enabled && totpSetup ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10, alignItems: 'center' }}>
                  <p style={{ fontSize: 12, color: 'var(--ink-secondary)', textAlign: 'center' }}>
                    Scannez ce QR code avec Google Authenticator ou Authy :
                  </p>
                  {totpQrUrl ? <img src={totpQrUrl} alt="TOTP QR" width={180} height={180} /> : null}
                  <code style={{ fontSize: 12, background: 'var(--linen)', padding: '6px 10px', borderRadius: 6 }}>
                    {totpSetup.secret}
                  </code>
                  <div style={{ display: 'flex', gap: 8, width: '100%' }}>
                    <input
                      className="field-input"
                      placeholder="Code 6 chiffres"
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                      maxLength={6}
                    />
                    <button className="btn-primary" onClick={handleEnableTotp} disabled={loading}>
                      Activer
                    </button>
                  </div>
                </div>
              ) : null}

              {user.totp_enabled ? (
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    className="field-input"
                    placeholder="Code TOTP actuel"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    maxLength={6}
                  />
                  <button className="btn-danger" onClick={handleDisableTotp} disabled={loading}>
                    Désactiver
                  </button>
                </div>
              ) : null}
            </div>
          </div>
        ) : step === 'totp' ? (
          <form onSubmit={handleTotpLogin}>
            <div className="field-group">
              <label className="field-label">Code Authenticator (6 chiffres)</label>
              <input
                className="field-input"
                placeholder="000 000"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={6}
                required
              />
            </div>
            <button type="submit" className="btn-primary" style={{ width: '100%' }} disabled={loading}>
              Valider la connexion 2FA
            </button>
          </form>
        ) : step === 'otp' ? (
          <form onSubmit={handleVerifyOtp}>
            {devOtp ? (
              <div className="badge-ok" style={{ marginBottom: 12 }}>
                Code de test (dev) : {devOtp}
              </div>
            ) : null}
            <div className="field-group">
              <label className="field-label">Code de vérification email</label>
              <input
                className="field-input"
                placeholder="000 000"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                maxLength={6}
                required
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn-linen" style={{ flex: 1 }} onClick={onClose}>
                Plus tard
              </button>
              <button type="submit" className="btn-primary" style={{ flex: 1 }} disabled={loading}>
                Vérifier
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCredentials}>
            {mode === 'register' ? (
              <div className="field-group">
                <label className="field-label">Nom complet</label>
                <input
                  className="field-input"
                  placeholder="Ex. Aminata Diop"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  required
                />
              </div>
            ) : null}
            <div className="field-group">
              <label className="field-label">Adresse email</label>
              <input
                className="field-input"
                type="email"
                placeholder="nom@exemple.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="field-group">
              <label className="field-label">Mot de passe</label>
              <input
                className="field-input"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={6}
                required
              />
            </div>
            <button type="submit" className="btn-primary" style={{ width: '100%', marginTop: 6 }} disabled={loading}>
              {loading ? 'Chargement...' : mode === 'login' ? 'Se connecter' : 'Créer mon compte'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode(mode === 'login' ? 'register' : 'login');
                setError('');
              }}
              style={{ width: '100%', marginTop: 12, fontSize: 13, fontWeight: 700, color: 'var(--ink)' }}
            >
              {mode === 'login' ? 'Pas encore de compte ? Créer un compte' : 'J’ai déjà un compte · Se connecter'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
